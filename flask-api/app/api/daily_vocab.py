import hashlib
from flask import Blueprint, request, jsonify
from sqlalchemy import func, cast, BigInteger
from datetime import date
from ..models import Vocab

daily_vocab_bp = Blueprint("daily_vocab", __name__, url_prefix="/vocab")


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
        "synonyms": getattr(v, "synonyms", None) or [],
        "notes": getattr(v, "notes", None) or "",
        "created_at": v.created_at.isoformat() if v.created_at else None,
    }

def daily_sort_key(vocab_id, selected_date):
    """
    Return a stable pseudo-random ordering key for a vocabulary record.

    The same date and ID always produce the same key, including after an
    application restart. Changing the date changes the ordering.
    """
    value = f"{selected_date.isoformat()}:{vocab_id}".encode("utf-8")
    return hashlib.sha256(value).digest()

def select_daily_vocab(selected_date, n, pos=None):
    q = Vocab.query

    if pos:
        q = q.filter(Vocab.parts_of_speech == pos)

    # Use ID as a secondary key only for the extremely unlikely case of
    # identical SHA-256 values.
    items = q.all()
    items.sort(key=lambda vocab: (daily_sort_key(vocab.id, selected_date), vocab.id))

    return items[:n]


@daily_vocab_bp.get("")
def list_random():
    pos = request.args.get("pos")

    try:
        limit = int(request.args.get("limit", 50))
    except ValueError:
        return jsonify({"error": "limit must be an integer"}), 400

    limit = max(1, min(limit, 200))

    q = Vocab.query

    if pos:
        q = q.filter(Vocab.parts_of_speech == pos)

    items = q.order_by(Vocab.id).all()

    # Random endpoint can remain non-deterministic.
    import random
    random.shuffle(items)

    return jsonify([to_dict(v) for v in items[:limit]])


@daily_vocab_bp.get("/daily")
def daily():
    try:
        n = int(request.args.get("n", 10))
    except ValueError:
        return jsonify({"error": "n must be an integer"}), 400

    n = max(1, min(n, 50))
    pos = request.args.get("pos")
    selected_date = date.today()

    items = select_daily_vocab(
        selected_date=selected_date,
        n=n,
        pos=pos,
    )

    return jsonify({
        "date": selected_date.isoformat(),
        "count": len(items),
        "items": [to_dict(v) for v in items],
    })