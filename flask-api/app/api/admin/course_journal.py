import re
import unicodedata
from datetime import date, datetime
from pathlib import Path

from flask import Blueprint, Response, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy import extract, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from ...extensions import db
from ...models import CourseJournalEntry, Vocab
from app.utils.course_journal_markdown import (
    calculate_content_hash,
    create_excerpt,
    create_markdown_document,
    detect_practice_categories,
    parse_markdown_document,
    render_markdown,
)


course_journal_bp = Blueprint(
    "course_journal",
    __name__,
)


MAX_MARKDOWN_BYTES = 1024 * 1024
MAX_EXCERPT_LENGTH = 500
MAX_SOURCE_FILENAME_LENGTH = 255
SUPPORTED_FORMAT_VERSION = 1

ALLOWED_PRACTICE_CATEGORIES = {
    "grammar",
    "speaking",
    "reading",
    "listening",
    "writing",
    "homework",
    "vocabulary",
}

EDITABLE_FIELDS = {
    "lesson_date",
    "title",
    "slug",
    "course_week",
    "markdown_content",
    "excerpt",
    "practice_categories",
    "source_filename",
    "admin_notes",
    "is_published",
    "vocab_ids",
}


# -------------------------------------------------------------------
# General helpers
# -------------------------------------------------------------------


def parse_positive_integer(value, default, maximum=None):
    try:
        parsed_value = int(value)
    except (TypeError, ValueError):
        return default

    if parsed_value < 1:
        return default

    if maximum is not None:
        parsed_value = min(parsed_value, maximum)

    return parsed_value


def normalize_optional_text(value):
    if value is None:
        return None

    if not isinstance(value, str):
        return value

    value = value.strip()

    return value or None


def normalize_markdown_content(value):
    value = value.lstrip("\ufeff")
    value = value.replace("\r\n", "\n").replace("\r", "\n")

    if not value.strip():
        return ""

    return value.strip() + "\n"


def slugify(value):
    replacements = {
        "ä": "ae",
        "ö": "oe",
        "ü": "ue",
        "Ä": "Ae",
        "Ö": "Oe",
        "Ü": "Ue",
        "ß": "ss",
    }

    for original, replacement in replacements.items():
        value = value.replace(original, replacement)

    value = unicodedata.normalize("NFKD", value)
    value = value.encode("ascii", "ignore").decode("ascii")
    value = value.lower()
    value = re.sub(r"[^a-z0-9]+", "-", value)

    return value.strip("-")


def generate_unique_slug(title, lesson_date):
    base_slug = slugify(
        f"{title}-{lesson_date.isoformat()}"
    )

    if not base_slug:
        base_slug = (
            f"course-lesson-{lesson_date.isoformat()}"
        )

    slug = base_slug
    counter = 2

    while CourseJournalEntry.query.filter_by(
        slug=slug,
    ).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    return slug


def extract_first_heading(markdown_content):
    match = re.search(
        r"^#\s+(.+?)\s*$",
        markdown_content or "",
        re.MULTILINE,
    )

    if not match:
        return None

    return match.group(1).strip() or None


def extract_date_from_filename(filename):
    match = re.match(
        r"^(\d{4}-\d{2}-\d{2})(?:--|[-_])",
        filename,
    )

    if not match:
        return None

    try:
        return date.fromisoformat(match.group(1))
    except ValueError:
        return None


def parse_date_value(value):
    if isinstance(value, datetime):
        return value.date()

    if isinstance(value, date):
        return value

    if isinstance(value, str):
        try:
            return date.fromisoformat(value.strip())
        except ValueError:
            return None

    return None


def validate_practice_categories(raw_categories):
    if raw_categories is None:
        return None, None

    if not isinstance(raw_categories, list):
        return None, (
            "practice_categories must be a list or null."
        )

    normalized = []
    invalid = []

    for raw_category in raw_categories:
        if not isinstance(raw_category, str):
            invalid.append(str(raw_category))
            continue

        category = raw_category.strip().lower()

        if category not in ALLOWED_PRACTICE_CATEGORIES:
            invalid.append(raw_category)
            continue

        if category not in normalized:
            normalized.append(category)

    if invalid:
        return None, (
            "Unsupported practice categories: "
            + ", ".join(invalid)
        )

    return normalized, None


def resolve_vocab_ids(raw_vocab_ids):
    """
    Convert vocabulary IDs into Vocab model objects.

    An empty list intentionally removes every relationship. None means
    vocab_ids was not supplied and existing relationships stay unchanged.
    """
    if raw_vocab_ids is None:
        return None, None

    if not isinstance(raw_vocab_ids, list):
        return None, {
            "vocab_ids": "vocab_ids must be a list."
        }

    normalized_ids = []

    for raw_id in raw_vocab_ids:
        if isinstance(raw_id, bool):
            return None, {
                "vocab_ids": (
                    "Every vocabulary ID must be a positive integer."
                )
            }

        try:
            vocab_id = int(raw_id)
        except (TypeError, ValueError):
            return None, {
                "vocab_ids": (
                    "Every vocabulary ID must be a positive integer."
                )
            }

        if vocab_id < 1:
            return None, {
                "vocab_ids": (
                    "Every vocabulary ID must be a positive integer."
                )
            }

        if vocab_id not in normalized_ids:
            normalized_ids.append(vocab_id)

    if not normalized_ids:
        return [], None

    vocab_items = (
        Vocab.query
        .filter(Vocab.id.in_(normalized_ids))
        .all()
    )

    vocab_by_id = {
        vocab.id: vocab
        for vocab in vocab_items
    }

    missing_ids = [
        vocab_id
        for vocab_id in normalized_ids
        if vocab_id not in vocab_by_id
    ]

    if missing_ids:
        return None, {
            "vocab_ids": (
                "Vocabulary entries not found: "
                + ", ".join(
                    str(vocab_id)
                    for vocab_id in missing_ids
                )
            )
        }

    ordered_items = [
        vocab_by_id[vocab_id]
        for vocab_id in normalized_ids
    ]

    return ordered_items, None


def resolve_imported_vocab_ids(raw_vocabulary):
    """Resolve valid IDs from exported YAML without failing the import."""
    if raw_vocabulary is None:
        return [], []

    if not isinstance(raw_vocabulary, list):
        return [], [
            {
                "type": "invalid_vocabulary",
                "message": (
                    "The vocabulary front-matter value must be a list."
                ),
            }
        ]

    candidate_ids = []
    warnings = []

    for item in raw_vocabulary:
        raw_id = item.get("id") if isinstance(item, dict) else item

        if isinstance(raw_id, bool):
            raw_id = None

        try:
            vocab_id = int(raw_id)
        except (TypeError, ValueError):
            warnings.append({
                "type": "invalid_vocabulary_reference",
                "value": item,
                "message": (
                    "A vocabulary reference did not contain a valid ID."
                ),
            })
            continue

        if vocab_id > 0 and vocab_id not in candidate_ids:
            candidate_ids.append(vocab_id)

    if not candidate_ids:
        return [], warnings

    existing_ids = {
        vocab_id
        for (vocab_id,) in (
            db.session.query(Vocab.id)
            .filter(Vocab.id.in_(candidate_ids))
            .all()
        )
    }

    valid_ids = [
        vocab_id
        for vocab_id in candidate_ids
        if vocab_id in existing_ids
    ]

    missing_ids = [
        vocab_id
        for vocab_id in candidate_ids
        if vocab_id not in existing_ids
    ]

    if missing_ids:
        warnings.append({
            "type": "unresolved_vocabulary",
            "ids": missing_ids,
            "message": (
                "Some vocabulary IDs do not exist in this database."
            ),
        })

    return valid_ids, warnings


def validate_journal_payload(data, partial=False):
    values = {}
    errors = {}

    if not isinstance(data, dict):
        return {}, None, {
            "body": "A JSON object is required."
        }

    unknown_fields = set(data.keys()) - EDITABLE_FIELDS

    if unknown_fields:
        errors["unknown_fields"] = (
            "Unknown fields: "
            + ", ".join(sorted(unknown_fields))
        )

    if not partial or "title" in data:
        title = data.get("title")

        if not isinstance(title, str) or not title.strip():
            errors["title"] = "Title is required."
        elif len(title.strip()) > 200:
            errors["title"] = (
                "Title must not exceed 200 characters."
            )
        else:
            values["title"] = title.strip()

    if "slug" in data:
        raw_slug = data.get("slug")

        if raw_slug in (None, ""):
            values["slug"] = None
        elif not isinstance(raw_slug, str):
            errors["slug"] = "Slug must be a string or null."
        else:
            normalized_slug = slugify(raw_slug)

            if not normalized_slug:
                errors["slug"] = "Slug is invalid."
            elif len(normalized_slug) > 255:
                errors["slug"] = (
                    "Slug must not exceed 255 characters."
                )
            else:
                values["slug"] = normalized_slug

    if not partial or "lesson_date" in data:
        raw_lesson_date = data.get("lesson_date")

        if not isinstance(raw_lesson_date, str):
            errors["lesson_date"] = (
                "Lesson date is required in YYYY-MM-DD format."
            )
        else:
            parsed_lesson_date = parse_date_value(
                raw_lesson_date
            )

            if parsed_lesson_date is None:
                errors["lesson_date"] = (
                    "Lesson date must use YYYY-MM-DD format."
                )
            else:
                values["lesson_date"] = parsed_lesson_date

    if "course_week" in data:
        raw_course_week = data.get("course_week")

        if raw_course_week in (None, ""):
            values["course_week"] = None
        elif isinstance(raw_course_week, bool):
            errors["course_week"] = (
                "Course week must be a positive integer."
            )
        else:
            try:
                course_week = int(raw_course_week)

                if course_week < 1:
                    raise ValueError

                values["course_week"] = course_week
            except (TypeError, ValueError):
                errors["course_week"] = (
                    "Course week must be a positive integer."
                )

    if "is_published" in data:
        if not isinstance(data["is_published"], bool):
            errors["is_published"] = (
                "is_published must be true or false."
            )
        else:
            values["is_published"] = data["is_published"]
    elif not partial:
        values["is_published"] = False

    if "markdown_content" in data:
        markdown_content = data.get("markdown_content")

        if not isinstance(markdown_content, str):
            errors["markdown_content"] = (
                "markdown_content must be a string."
            )
        elif len(markdown_content.encode("utf-8")) > MAX_MARKDOWN_BYTES:
            errors["markdown_content"] = (
                "Markdown content must not exceed 1 MB."
            )
        else:
            values["markdown_content"] = (
                normalize_markdown_content(markdown_content)
            )
    elif not partial:
        values["markdown_content"] = ""

    if "excerpt" in data:
        excerpt = data.get("excerpt")

        if excerpt is not None and not isinstance(excerpt, str):
            errors["excerpt"] = (
                "excerpt must be a string or null."
            )
        else:
            normalized_excerpt = normalize_optional_text(excerpt)

            if (
                normalized_excerpt is not None
                and len(normalized_excerpt) > MAX_EXCERPT_LENGTH
            ):
                errors["excerpt"] = (
                    f"Excerpt must not exceed {MAX_EXCERPT_LENGTH} characters."
                )
            else:
                values["excerpt"] = normalized_excerpt

    if "practice_categories" in data:
        categories, category_error = (
            validate_practice_categories(
                data.get("practice_categories")
            )
        )

        if category_error:
            errors["practice_categories"] = category_error
        else:
            values["practice_categories"] = categories

    if "source_filename" in data:
        source_filename = data.get("source_filename")

        if source_filename in (None, ""):
            values["source_filename"] = None
        elif not isinstance(source_filename, str):
            errors["source_filename"] = (
                "source_filename must be a string or null."
            )
        else:
            safe_filename = Path(source_filename).name

            if len(safe_filename) > MAX_SOURCE_FILENAME_LENGTH:
                errors["source_filename"] = (
                    "source_filename is too long."
                )
            elif Path(safe_filename).suffix.lower() not in {
                ".md",
                ".markdown",
            }:
                errors["source_filename"] = (
                    "source_filename must use .md or .markdown."
                )
            else:
                values["source_filename"] = safe_filename

    if "admin_notes" in data:
        admin_notes = data.get("admin_notes")

        if admin_notes is not None and not isinstance(
            admin_notes,
            str,
        ):
            errors["admin_notes"] = (
                "admin_notes must be a string or null."
            )
        else:
            values["admin_notes"] = normalize_optional_text(
                admin_notes
            )

    vocab_items = None

    if "vocab_ids" in data:
        vocab_items, vocab_errors = resolve_vocab_ids(
            data.get("vocab_ids")
        )

        if vocab_errors:
            errors.update(vocab_errors)

    return values, vocab_items, errors


def apply_publication_status(entry, is_published):
    """Preserve the original first-publication timestamp."""
    if is_published and not entry.is_published:
        if entry.published_at is None:
            entry.published_at = datetime.utcnow()

    entry.is_published = is_published


def build_pagination_response(pagination):
    return {
        "page": pagination.page,
        "per_page": pagination.per_page,
        "total_items": pagination.total,
        "total_pages": pagination.pages,
        "has_next": pagination.has_next,
        "has_previous": pagination.has_prev,
    }


def serialize_admin_summary(entry):
    data = entry.to_public_dict(
        include_content=False,
        include_vocab=True,
    )

    data.update({
        "is_published": entry.is_published,
        "source_filename": entry.source_filename,
        "created_at": (
            entry.created_at.isoformat()
            if entry.created_at
            else None
        ),
    })

    return data


def validate_positive_filter(name):
    raw_value = request.args.get(name)

    if raw_value in (None, ""):
        return None, None

    try:
        parsed_value = int(raw_value)
    except (TypeError, ValueError):
        return None, f"{name} must be a positive integer."

    if parsed_value < 1:
        return None, f"{name} must be a positive integer."

    return parsed_value, None


# -------------------------------------------------------------------
# Public endpoints
# -------------------------------------------------------------------


@course_journal_bp.route(
    "/course-journal",
    methods=["GET"],
)
def get_public_course_journal():
    page = parse_positive_integer(
        request.args.get("page"),
        default=1,
    )

    per_page = parse_positive_integer(
        request.args.get("per_page"),
        default=10,
        maximum=50,
    )

    query = CourseJournalEntry.query.filter(
        CourseJournalEntry.is_published.is_(True)
    )

    search = request.args.get("search", "").strip()

    if search:
        search_pattern = f"%{search}%"

        query = query.filter(
            or_(
                CourseJournalEntry.title.ilike(search_pattern),
                CourseJournalEntry.excerpt.ilike(search_pattern),
                CourseJournalEntry.markdown_content.ilike(
                    search_pattern
                ),
            )
        )

    year = request.args.get("year", type=int)

    if year:
        query = query.filter(
            extract(
                "year",
                CourseJournalEntry.lesson_date,
            ) == year
        )

    month = request.args.get("month", type=int)

    if month:
        if month < 1 or month > 12:
            return jsonify({
                "error": "Month must be between 1 and 12."
            }), 400

        query = query.filter(
            extract(
                "month",
                CourseJournalEntry.lesson_date,
            ) == month
        )

    course_week, course_week_error = (
        validate_positive_filter("course_week")
    )

    if course_week_error:
        return jsonify({
            "error": course_week_error,
        }), 400

    if course_week is not None:
        query = query.filter(
            CourseJournalEntry.course_week == course_week
        )

    query = query.order_by(
        CourseJournalEntry.lesson_date.desc(),
        CourseJournalEntry.id.desc(),
    )

    pagination = query.paginate(
        page=page,
        per_page=per_page,
        error_out=False,
    )

    return jsonify({
        "items": [
            entry.to_public_dict(
                include_content=False,
                include_vocab=True,
            )
            for entry in pagination.items
        ],
        "pagination": build_pagination_response(
            pagination
        ),
    }), 200


@course_journal_bp.route(
    "/course-journal/<string:slug>",
    methods=["GET"],
)
def get_public_course_journal_entry(slug):
    entry = CourseJournalEntry.query.filter_by(
        slug=slug,
        is_published=True,
    ).first()

    if entry is None:
        return jsonify({
            "error": "Journal entry not found."
        }), 404

    return jsonify(
        entry.to_public_dict(
            include_content=True,
            include_vocab=True,
        )
    ), 200


# -------------------------------------------------------------------
# Protected admin read endpoints
# -------------------------------------------------------------------


@course_journal_bp.route(
    "/admin/course-journal",
    methods=["GET"],
)
@jwt_required()
def get_admin_course_journal():
    page = parse_positive_integer(
        request.args.get("page"),
        default=1,
    )

    per_page = parse_positive_integer(
        request.args.get("per_page"),
        default=20,
        maximum=100,
    )

    query = CourseJournalEntry.query

    search = request.args.get("search", "").strip()

    if search:
        search_pattern = f"%{search}%"

        query = query.filter(
            or_(
                CourseJournalEntry.title.ilike(search_pattern),
                CourseJournalEntry.excerpt.ilike(search_pattern),
                CourseJournalEntry.markdown_content.ilike(
                    search_pattern
                ),
                CourseJournalEntry.admin_notes.ilike(
                    search_pattern
                ),
                CourseJournalEntry.source_filename.ilike(
                    search_pattern
                ),
            )
        )

    status = request.args.get(
        "status",
        "all",
    ).strip().lower()

    if status == "published":
        query = query.filter(
            CourseJournalEntry.is_published.is_(True)
        )
    elif status in {"private", "draft"}:
        query = query.filter(
            CourseJournalEntry.is_published.is_(False)
        )
    elif status != "all":
        return jsonify({
            "error": (
                "Status must be all, published, or private."
            )
        }), 400

    course_week, course_week_error = (
        validate_positive_filter("course_week")
    )

    if course_week_error:
        return jsonify({
            "error": course_week_error,
        }), 400

    if course_week is not None:
        query = query.filter(
            CourseJournalEntry.course_week == course_week
        )

    year = request.args.get("year", type=int)

    if year:
        query = query.filter(
            extract(
                "year",
                CourseJournalEntry.lesson_date,
            ) == year
        )

    month = request.args.get("month", type=int)

    if month:
        if month < 1 or month > 12:
            return jsonify({
                "error": "Month must be between 1 and 12."
            }), 400

        query = query.filter(
            extract(
                "month",
                CourseJournalEntry.lesson_date,
            ) == month
        )

    sort = request.args.get(
        "sort",
        "lesson_date_desc",
    ).strip().lower()

    sort_options = {
        "lesson_date_desc": (
            CourseJournalEntry.lesson_date.desc(),
            CourseJournalEntry.id.desc(),
        ),
        "lesson_date_asc": (
            CourseJournalEntry.lesson_date.asc(),
            CourseJournalEntry.id.asc(),
        ),
        "created_desc": (
            CourseJournalEntry.created_at.desc(),
        ),
        "updated_desc": (
            CourseJournalEntry.updated_at.desc(),
        ),
    }

    if sort not in sort_options:
        return jsonify({
            "error": "Invalid sort option.",
            "allowed_values": sorted(sort_options.keys()),
        }), 400

    query = query.order_by(*sort_options[sort])

    pagination = query.paginate(
        page=page,
        per_page=per_page,
        error_out=False,
    )

    published_count = CourseJournalEntry.query.filter(
        CourseJournalEntry.is_published.is_(True)
    ).count()

    private_count = CourseJournalEntry.query.filter(
        CourseJournalEntry.is_published.is_(False)
    ).count()

    return jsonify({
        "items": [
            serialize_admin_summary(entry)
            for entry in pagination.items
        ],
        "counts": {
            "total": published_count + private_count,
            "published": published_count,
            "private": private_count,
        },
        "pagination": build_pagination_response(
            pagination
        ),
    }), 200


@course_journal_bp.route(
    "/admin/course-journal/<int:entry_id>",
    methods=["GET"],
)
@jwt_required()
def get_admin_course_journal_entry(entry_id):
    entry = db.session.get(
        CourseJournalEntry,
        entry_id,
    )

    if entry is None:
        return jsonify({
            "error": "Journal entry not found."
        }), 404

    return jsonify(entry.to_admin_dict()), 200


# -------------------------------------------------------------------
# Markdown preview, import, and export
# -------------------------------------------------------------------


@course_journal_bp.route(
    "/admin/course-journal/preview",
    methods=["POST"],
)
@jwt_required()
def preview_course_journal_markdown():
    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "A JSON request body is required."
        }), 400

    markdown_content = data.get("markdown_content", "")

    if not isinstance(markdown_content, str):
        return jsonify({
            "error": (
                "markdown_content must be a string."
            )
        }), 422

    if len(markdown_content.encode("utf-8")) > MAX_MARKDOWN_BYTES:
        return jsonify({
            "error": "Markdown content must not exceed 1 MB."
        }), 413

    markdown_content = normalize_markdown_content(
        markdown_content
    )

    return jsonify({
        "rendered_html": render_markdown(
            markdown_content
        ),
        "excerpt": create_excerpt(
            markdown_content
        ),
        "detected_categories": (
            detect_practice_categories(
                markdown_content
            )
        ),
        "content_hash": calculate_content_hash(
            markdown_content
        ),
        "warnings": [],
    }), 200


@course_journal_bp.route(
    "/admin/course-journal/import",
    methods=["POST"],
)
@jwt_required()
def import_course_journal_markdown():
    uploaded_file = request.files.get("file")

    if uploaded_file is None:
        return jsonify({
            "error": "A Markdown file is required."
        }), 400

    filename = Path(
        uploaded_file.filename or ""
    ).name

    suffix = Path(filename).suffix.lower()

    if suffix not in {".md", ".markdown"}:
        return jsonify({
            "error": (
                "Only .md and .markdown files are supported."
            )
        }), 400

    raw_content = uploaded_file.read()

    if len(raw_content) > MAX_MARKDOWN_BYTES:
        return jsonify({
            "error": "The Markdown file must not exceed 1 MB."
        }), 413

    try:
        file_content = raw_content.decode("utf-8-sig")
    except UnicodeDecodeError:
        return jsonify({
            "error": "The file must use UTF-8 encoding."
        }), 400

    try:
        parsed = parse_markdown_document(file_content)
    except Exception:
        return jsonify({
            "error": (
                "The Markdown file or YAML front matter is invalid."
            )
        }), 422

    metadata = parsed.get("metadata") or {}
    markdown_content = normalize_markdown_content(
        parsed.get("markdown_content") or ""
    )
    warnings = []

    raw_format_version = metadata.get("format_version")

    if raw_format_version is None:
        warnings.append({
            "type": "missing_format_version",
            "message": (
                "No format_version was provided. The file was parsed "
                "as version 1."
            ),
        })
    else:
        try:
            format_version = int(raw_format_version)
        except (TypeError, ValueError):
            return jsonify({
                "error": "format_version must be an integer."
            }), 422

        if format_version != SUPPORTED_FORMAT_VERSION:
            return jsonify({
                "error": (
                    "Unsupported Markdown format version."
                ),
                "supported_format_version": (
                    SUPPORTED_FORMAT_VERSION
                ),
            }), 422

    title = metadata.get("title")

    if not isinstance(title, str) or not title.strip():
        title = extract_first_heading(markdown_content)

    if not title:
        title = Path(filename).stem.replace("--", " ").replace(
            "-",
            " ",
        ).strip()

    if not title:
        title = "Untitled lesson"

    title = title[:200].strip()

    lesson_date = parse_date_value(
        metadata.get("lesson_date")
    )

    if lesson_date is None:
        lesson_date = extract_date_from_filename(filename)

    if lesson_date is None:
        warnings.append({
            "type": "missing_lesson_date",
            "message": (
                "No valid lesson_date was found. Select a date "
                "before saving."
            ),
        })

    raw_course_week = metadata.get("course_week")
    course_week = None

    if raw_course_week not in (None, ""):
        try:
            course_week = int(raw_course_week)

            if course_week < 1:
                raise ValueError
        except (TypeError, ValueError):
            warnings.append({
                "type": "invalid_course_week",
                "message": (
                    "The imported course_week was ignored because "
                    "it was not a positive integer."
                ),
            })
            course_week = None

    raw_categories = metadata.get(
        "practice_categories"
    )
    categories, category_error = (
        validate_practice_categories(raw_categories)
    )

    if category_error:
        warnings.append({
            "type": "invalid_practice_categories",
            "message": category_error,
        })
        categories = None

    if categories is None:
        categories = detect_practice_categories(
            markdown_content
        )

    excerpt = metadata.get("excerpt")

    if not isinstance(excerpt, str) or not excerpt.strip():
        excerpt = create_excerpt(markdown_content)
    else:
        excerpt = excerpt.strip()[:MAX_EXCERPT_LENGTH]

    raw_slug = metadata.get("slug")
    imported_slug = (
        slugify(raw_slug)
        if isinstance(raw_slug, str)
        else ""
    )

    if not imported_slug:
        slug_source = title

        if lesson_date:
            slug_source = (
                f"{title}-{lesson_date.isoformat()}"
            )

        imported_slug = slugify(slug_source)

    vocab_ids, vocab_warnings = (
        resolve_imported_vocab_ids(
            metadata.get("vocabulary")
        )
    )
    warnings.extend(vocab_warnings)

    imported_status = str(
        metadata.get("status") or ""
    ).strip().lower()

    if imported_status == "published":
        warnings.append({
            "type": "publication_reset",
            "message": (
                "Imported lessons are loaded as private and must be "
                "published explicitly."
            ),
        })

    return jsonify({
        "parsed": {
            "title": title,
            "slug": imported_slug,
            "lesson_date": (
                lesson_date.isoformat()
                if lesson_date
                else None
            ),
            "course_week": course_week,
            "excerpt": excerpt,
            "practice_categories": categories,
            "markdown_content": markdown_content,
            "rendered_html": render_markdown(
                markdown_content
            ),
            "source_filename": filename,
            "vocab_ids": vocab_ids,
            "is_published": False,
        },
        "warnings": warnings,
    }), 200


@course_journal_bp.route(
    "/admin/course-journal/<int:entry_id>/export",
    methods=["GET"],
)
@jwt_required()
def export_course_journal_markdown(entry_id):
    entry = db.session.get(
        CourseJournalEntry,
        entry_id,
    )

    if entry is None:
        return jsonify({
            "error": "Journal entry not found."
        }), 404

    metadata = {
        "format_version": SUPPORTED_FORMAT_VERSION,
        "title": entry.title,
        "slug": entry.slug,
        "lesson_date": entry.lesson_date.isoformat(),
        "course_week": entry.course_week,
        "status": (
            "published"
            if entry.is_published
            else "private"
        ),
        "excerpt": entry.excerpt,
        "practice_categories": (
            entry.practice_categories or []
        ),
        "vocabulary": [
            {
                "id": vocab.id,
                "german_word": vocab.german_word,
                "english_word": vocab.english_word,
                "article": (
                    vocab.article.value
                    if vocab.article
                    else None
                ),
                "parts_of_speech": (
                    vocab.parts_of_speech.value
                    if vocab.parts_of_speech
                    else None
                ),
            }
            for vocab in entry.vocab_items
        ],
    }

    metadata = {
        key: value
        for key, value in metadata.items()
        if value is not None
    }

    markdown_file = create_markdown_document(
        metadata,
        entry.markdown_content or "",
    )

    filename = (
        f"{entry.lesson_date.isoformat()}"
        f"--{entry.slug}.md"
    )

    return Response(
        markdown_file,
        status=200,
        content_type="text/markdown; charset=utf-8",
        headers={
            "Content-Disposition": (
                f'attachment; filename="{filename}"'
            ),
        },
    )


# -------------------------------------------------------------------
# Protected admin write endpoints
# -------------------------------------------------------------------


@course_journal_bp.route(
    "/admin/course-journal",
    methods=["POST"],
)
@jwt_required()
def create_course_journal_entry():
    data = request.get_json(silent=True)

    if data is None:
        return jsonify({
            "error": "A JSON request body is required."
        }), 400

    values, vocab_items, errors = validate_journal_payload(
        data,
        partial=False,
    )

    if errors:
        return jsonify({
            "error": "Validation failed.",
            "fields": errors,
        }), 422

    markdown_content = values.get(
        "markdown_content",
        "",
    )

    if (
        values.get("is_published", False)
        and not markdown_content.strip()
    ):
        return jsonify({
            "error": "Validation failed.",
            "fields": {
                "markdown_content": (
                    "A published lesson must contain Markdown content."
                )
            },
        }), 422

    entry = CourseJournalEntry(
        lesson_date=values["lesson_date"],
        title=values["title"],
        slug=(
            values.get("slug")
            or generate_unique_slug(
                values["title"],
                values["lesson_date"],
            )
        ),
        course_week=values.get("course_week"),
        markdown_content=markdown_content,
        excerpt=values.get("excerpt"),
        practice_categories=values.get(
            "practice_categories"
        ),
        source_filename=values.get(
            "source_filename"
        ),
        admin_notes=values.get("admin_notes"),
    )

    entry.refresh_markdown_metadata(
        regenerate_excerpt=(
            "excerpt" not in values
            or values.get("excerpt") is None
        ),
        regenerate_categories=(
            "practice_categories" not in values
            or values.get("practice_categories") is None
        ),
    )

    apply_publication_status(
        entry,
        values.get("is_published", False),
    )

    if vocab_items is not None:
        entry.vocab_items = vocab_items

    try:
        db.session.add(entry)
        db.session.commit()

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": (
                "A journal entry with this slug already exists."
            )
        }), 409

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "error": "The journal entry could not be created."
        }), 500

    return jsonify(entry.to_admin_dict()), 201


@course_journal_bp.route(
    "/admin/course-journal/<int:entry_id>",
    methods=["PUT", "PATCH"],
)
@jwt_required()
def update_course_journal_entry(entry_id):
    entry = db.session.get(
        CourseJournalEntry,
        entry_id,
    )

    if entry is None:
        return jsonify({
            "error": "Journal entry not found."
        }), 404

    data = request.get_json(silent=True)

    if data is None:
        return jsonify({
            "error": "A JSON request body is required."
        }), 400

    values, vocab_items, errors = validate_journal_payload(
        data,
        partial=True,
    )

    if errors:
        return jsonify({
            "error": "Validation failed.",
            "fields": errors,
        }), 422

    if not values and "vocab_ids" not in data:
        return jsonify({
            "error": "No editable fields were supplied."
        }), 400

    next_markdown_content = values.get(
        "markdown_content",
        entry.markdown_content or "",
    )
    next_is_published = values.get(
        "is_published",
        entry.is_published,
    )

    if next_is_published and not next_markdown_content.strip():
        return jsonify({
            "error": "Validation failed.",
            "fields": {
                "markdown_content": (
                    "A published lesson must contain Markdown content."
                )
            },
        }), 422

    markdown_changed = "markdown_content" in values

    for field in {
        "lesson_date",
        "title",
        "slug",
        "course_week",
        "markdown_content",
        "excerpt",
        "practice_categories",
        "source_filename",
        "admin_notes",
    }:
        if field in values:
            setattr(entry, field, values[field])

    if "is_published" in values:
        apply_publication_status(
            entry,
            values["is_published"],
        )

    if "vocab_ids" in data:
        entry.vocab_items = vocab_items

    if (
        markdown_changed
        or "excerpt" in values
        or "practice_categories" in values
    ):
        entry.refresh_markdown_metadata(
            regenerate_excerpt=(
                (
                    markdown_changed
                    and "excerpt" not in values
                )
                or (
                    "excerpt" in values
                    and values.get("excerpt") is None
                )
            ),
            regenerate_categories=(
                (
                    markdown_changed
                    and "practice_categories" not in values
                )
                or (
                    "practice_categories" in values
                    and values.get(
                        "practice_categories"
                    ) is None
                )
            ),
        )

    try:
        db.session.commit()

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": (
                "The update conflicts with an existing slug or record."
            )
        }), 409

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "error": "The journal entry could not be updated."
        }), 500

    return jsonify(entry.to_admin_dict()), 200


@course_journal_bp.route(
    "/admin/course-journal/<int:entry_id>",
    methods=["DELETE"],
)
@jwt_required()
def delete_course_journal_entry(entry_id):
    entry = db.session.get(
        CourseJournalEntry,
        entry_id,
    )

    if entry is None:
        return jsonify({
            "error": "Journal entry not found."
        }), 404

    try:
        db.session.delete(entry)
        db.session.commit()

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "error": "The journal entry could not be deleted."
        }), 500

    return jsonify({
        "message": "Journal entry deleted successfully."
    }), 200