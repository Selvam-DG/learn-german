from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from ...extensions import db
from ...models import Vocab, Story
from sqlalchemy.exc import IntegrityError
from sqlalchemy import or_, cast, String

bp = Blueprint("admin", __name__, url_prefix="/admin")

ALLOWED_POS = {'noun','verb','adj','adv','prep','pron','conj','det','interj'}
ALLOWED_ART = {'der','die','das'}

def enum_to_value(x):
    return x.value if hasattr(x, "value") else x

def to_dict(v):
    return {
        "id": v.id,
        "german_word": v.german_word,
        "english_word": v.english_word,
        "parts_of_speech": enum_to_value(v.parts_of_speech),
        "article": enum_to_value(v.article),
        "plural": v.plural,
        "phrases": v.phrases,
        "synonyms": v.synonyms or [],
        "notes": v.notes or "",
        "created_at": v.created_at.isoformat() if v.created_at else None,
    }

def validate_payload(data, partial=False):
    if not partial:
        for f in ["german_word", "english_word", "parts_of_speech"]:
            if not (data.get(f) or "").strip():
                return f"Missing field: {f}"

    if "parts_of_speech" in data:
        pos = (data.get("parts_of_speech") or "").strip()
        if pos and pos not in ALLOWED_POS:
            return "Invalid parts_of_speech"

    if "article" in data:
        art = data.get("article")
        if art is not None:
            art = art.strip()
            if art != "" and art not in ALLOWED_ART:
                return "Invalid article"

    return None

@bp.get("/vocab")
@jwt_required()
def list_vocab():
    pos = request.args.get("pos")
    limit = request.args.get("limit", default=500, type=int)
    offset = request.args.get("offset", default=0, type=int)

    query = Vocab.query

    if pos:
        query = query.filter(Vocab.parts_of_speech == pos)

    items = (
        query
        .order_by(Vocab.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )

    return jsonify([to_dict(v) for v in items])

@bp.post("/vocab")
@jwt_required()
def create_vocab():
    data = request.get_json(force=True)
    err = validate_payload(data)
    if err:
        return {"error": err}, 400
    synonyms = data.get("synonyms") or []

    if not isinstance(synonyms, list):
        return {"error": "synonyms must be a list"}, 400

    synonyms = [
        str(item).strip()
        for item in synonyms
        if str(item).strip()
    ]


    v = Vocab(
        german_word=data["german_word"].strip(),
        english_word=data["english_word"].strip(),
        parts_of_speech=data["parts_of_speech"].strip(),
        article=(data.get("article").strip() if data.get("article") else None),
        plural=(data.get("plural") or None),
        phrases=(data.get("phrases") or None),
        synonyms=synonyms,
        notes=(data.get("notes") or "").strip() or None,
    )

    try:
        db.session.add(v)
        db.session.commit()
        return to_dict(v), 201
    
    except IntegrityError as e:

        db.session.rollback()
        pgcode = getattr(getattr(e, "orig", None), "pgcode", None)

        # 23505 = unique violation
        if pgcode == "23505":
            return {"error": "Word already available (duplicate German + English)."}, 409

        # 23514 = check constraint violation
        if pgcode == "23514":
            return {"error": "Invalid parts_of_speech or article."}, 400

        return {"error": "Database error."}, 400

@bp.patch("/vocab/<int:vid>")
@jwt_required()
def update_vocab(vid):
    v = Vocab.query.get_or_404(vid)
    data = request.get_json(force=True)

    err = validate_payload(data, partial=True)

    if err:
        return {"error": err}, 400

    text_fields = [
        "german_word",
        "english_word",
        "parts_of_speech",
        "article",
        "plural",
        "phrases",
        "notes",
    ]

    for field in text_fields:
        if field not in data:
            continue

        value = data[field]

        if isinstance(value, str):
            value = value.strip()

        if field in {"article", "plural", "phrases", "notes"}:
            value = value or None

        setattr(v, field, value)

    if "synonyms" in data:
        synonyms = data.get("synonyms") or []

        if not isinstance(synonyms, list):
            return {"error": "synonyms must be a list"}, 400

        v.synonyms = [
            str(item).strip()
            for item in synonyms
            if str(item).strip()
        ]

    try:
        db.session.commit()

    except IntegrityError:
        db.session.rollback()
        return {"error": "Update failed because of a duplicate."}, 409

    return to_dict(v)

@bp.delete("/vocab/<int:vid>")
@jwt_required()
def delete_vocab(vid):
    v = Vocab.query.get_or_404(vid)
    db.session.delete(v)
    db.session.commit()
    return {"deleted": True}

@bp.get("/stats")
@jwt_required()
def admin_stats():
    vocab_count = Vocab.query.count()
    stories_count = Story.query.count()

    return jsonify({
        "vocab_count": vocab_count,
        "stories_count": stories_count,
    }), 200
    
@bp.get("/vocab/search")
@jwt_required()
def admin_search_vocab():
    q = (request.args.get("q") or "").strip()
    limit = request.args.get("limit", default=20, type=int)

    if len(q) < 2:
        return jsonify([]), 200

    like = f"%{q}%"

    items = (
        Vocab.query
        .filter(
            or_(
                Vocab.german_word.ilike(like),
                Vocab.english_word.ilike(like),
                Vocab.plural.ilike(like),
                Vocab.phrases.ilike(like),
                cast(Vocab.parts_of_speech, String).ilike(like),
                cast(Vocab.article, String).ilike(like),
            )
        )
        .order_by(Vocab.german_word.asc())
        .limit(limit)
        .all()
    )

    return jsonify([to_dict(v) for v in items]), 200