import re
import unicodedata
from datetime import date, datetime

from flask import Blueprint, jsonify, request
from flask_jwt_extended import jwt_required
from sqlalchemy import extract, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from ...extensions import db
from ...models import CourseJournalEntry, Vocab


course_journal_bp = Blueprint( "course_journal",  __name__,)


TEXT_FIELDS = {
    "topics",
    "grammar",
    "speaking_practice",
    "reading_practice",
    "listening_practice",
    "writing_practice",
    "homework",
    "reflection",
    "improvement_notes",
    "vocabulary_notes",
    "resources",
    "admin_notes",
}

EDITABLE_FIELDS = {
    "lesson_date",
    "title",
    "course_week",
    "topics",
    "grammar",
    "speaking_practice",
    "reading_practice",
    "listening_practice",
    "writing_practice",
    "homework",
    "reflection",
    "improvement_notes",
    "vocabulary_notes",
    "resources",
    "admin_notes",
    "is_published",
    "vocab_ids",
}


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
        base_slug = f"course-lesson-{lesson_date.isoformat()}"

    slug = base_slug
    counter = 2

    while CourseJournalEntry.query.filter_by(slug=slug).first():
        slug = f"{base_slug}-{counter}"
        counter += 1

    return slug


def resolve_vocab_ids(raw_vocab_ids):
    """
    Convert vocab IDs into Vocab model objects.

    Returning an empty list intentionally removes all vocabulary
    relationships.

    Returning None means vocab_ids was not supplied and existing
    relationships should remain unchanged.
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

    # Preserve the order submitted by the frontend as far as possible.
    ordered_items = [
        vocab_by_id[vocab_id]
        for vocab_id in normalized_ids
    ]

    return ordered_items, None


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

    if not partial or "lesson_date" in data:
        raw_lesson_date = data.get("lesson_date")

        if not isinstance(raw_lesson_date, str):
            errors["lesson_date"] = (
                "Lesson date is required in YYYY-MM-DD format."
            )
        else:
            try:
                values["lesson_date"] = date.fromisoformat(
                    raw_lesson_date
                )
            except ValueError:
                errors["lesson_date"] = (
                    "Lesson date must use YYYY-MM-DD format."
                )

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

    for field in TEXT_FIELDS:
        if field not in data:
            continue

        field_value = data[field]

        if field_value is not None and not isinstance(
            field_value,
            str,
        ):
            errors[field] = (
                f"{field} must be a string or null."
            )
        else:
            values[field] = normalize_optional_text(
                field_value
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
    """
    Set the original publication date the first time an entry is made
    public.

    Making an entry private does not delete published_at. That preserves
    the original publication history.
    """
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


# -------------------------------------------------------------------
# Public endpoints
# -------------------------------------------------------------------


@course_journal_bp.route("/course-journal", methods=["GET"],)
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
                CourseJournalEntry.topics.ilike(search_pattern),
                CourseJournalEntry.grammar.ilike(search_pattern),
                CourseJournalEntry.vocabulary_notes.ilike(
                    search_pattern
                ),
                CourseJournalEntry.speaking_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.reading_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.listening_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.writing_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.homework.ilike(search_pattern),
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

    course_week = request.args.get(
        "course_week",
        type=int,
    )

    if course_week:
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
            entry.to_dict(
                include_vocab=True,
                admin=False,
            )
            for entry in pagination.items
        ],
        "pagination": build_pagination_response(
            pagination
        ),
    }), 200


@course_journal_bp.route("/course-journal/<string:slug>", methods=["GET"],)
def get_public_course_journal_entry(slug):
    entry = CourseJournalEntry.query.filter_by(
        slug=slug,
        is_published=True,
    ).first()

    # Private and nonexistent entries return the same response.
    if entry is None:
        return jsonify({
            "error": "Journal entry not found."
        }), 404

    return jsonify(
        entry.to_dict(
            include_vocab=True,
            admin=False,
        )
    ), 200


# -------------------------------------------------------------------
# Protected admin endpoints
# -------------------------------------------------------------------


@course_journal_bp.route("/admin/course-journal",methods=["GET"],)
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
                CourseJournalEntry.topics.ilike(search_pattern),
                CourseJournalEntry.grammar.ilike(search_pattern),
                CourseJournalEntry.vocabulary_notes.ilike(
                    search_pattern
                ),
                CourseJournalEntry.speaking_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.reading_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.listening_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.writing_practice.ilike(
                    search_pattern
                ),
                CourseJournalEntry.homework.ilike(search_pattern),
                CourseJournalEntry.admin_notes.ilike(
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

    course_week = request.args.get(
        "course_week",
        type=int,
    )

    if course_week:
        query = query.filter(
            CourseJournalEntry.course_week == course_week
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
            entry.to_dict(
                include_vocab=True,
                admin=True,
            )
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


@course_journal_bp.route("/admin/course-journal/<int:entry_id>", methods=["GET"],)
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

    return jsonify(
        entry.to_dict(
            include_vocab=True,
            admin=True,
        )
    ), 200


@course_journal_bp.route("/admin/course-journal", methods=["POST"],)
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

    entry = CourseJournalEntry(
        lesson_date=values["lesson_date"],
        title=values["title"],
        slug=generate_unique_slug(
            values["title"],
            values["lesson_date"],
        ),
    )

    for field, value in values.items():
        if field in {
            "lesson_date",
            "title",
            "is_published",
        }:
            continue

        setattr(entry, field, value)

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

    return jsonify(
        entry.to_dict(
            include_vocab=True,
            admin=True,
        )
    ), 201


@course_journal_bp.route( "/admin/course-journal/<int:entry_id>",  methods=["PUT", "PATCH"],)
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

    for field, value in values.items():
        if field == "is_published":
            apply_publication_status(entry, value)
        else:
            setattr(entry, field, value)

    if "vocab_ids" in data:
        entry.vocab_items = vocab_items

    # The slug intentionally remains unchanged when the title or date
    # changes. This prevents already-published links from breaking.

    try:
        db.session.commit()

    except IntegrityError:
        db.session.rollback()

        return jsonify({
            "error": (
                "The update conflicts with an existing entry."
            )
        }), 409

    except SQLAlchemyError:
        db.session.rollback()

        return jsonify({
            "error": "The journal entry could not be updated."
        }), 500

    return jsonify(
        entry.to_dict(
            include_vocab=True,
            admin=True,
        )
    ), 200


@course_journal_bp.route( "/admin/course-journal/<int:entry_id>", methods=["DELETE"],)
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

