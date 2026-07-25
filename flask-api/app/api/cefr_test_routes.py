"""
Fully stateless CEFR test endpoints. No attempt/answer tables — questions
are selected and served, then graded purely by re-looking-up the submitted
question ids. Nothing is written to the DB at any point.
"""
import random
from datetime import datetime
from flask import Blueprint, jsonify, request

from app.extensions import db
from app.new_models.cefr_test_models import LevelEnum, CefrTestQuestion

cefr_tests_bp = Blueprint("tests", __name__, url_prefix="/cefr_tests")

QUESTIONS_PER_TEST = 20

def _normalize(text):
    if text is None:
        return ""
    return " ".join(str(text).strip().lower().split())

def _shuffle_options(question_dict):
    if question_dict.get("options"):
        options = list(question_dict["options"])
        random.shuffle(options)
        question_dict["options"] = options
    return question_dict

@cefr_tests_bp.get("/levels")
def list_levels():
    counts = (
        db.session.query(CefrTestQuestion.level, db.func.count(CefrTestQuestion.id))
        .filter(CefrTestQuestion.is_active.is_(True))
        .group_by(CefrTestQuestion.level)
        .all()
    )
    count_by_levels = {level.value: count for level, count in counts}
    return jsonify([
        {"level":level.value, "available_question":count_by_levels.get(level.value, 0)}
        for level in LevelEnum
    ])
    

@cefr_tests_bp.post("/start")
def start_test():
    body = request.get_json(silent=True) or{}
    try:
        level = LevelEnum(body.get("level"))
    except ValueError:
        return jsonify({"error": f"Unknown level '{body.get('level')}'"}), 400
    
    questions = CefrTestQuestion.get_random_set(level, limit=QUESTIONS_PER_TEST)
    if len(questions) < QUESTIONS_PER_TEST:
        return jsonify({
            "error": f"Not enough active {level.value} questions "
                    f"({len(questions)} available, {QUESTIONS_PER_TEST} needed)."
        }), 409
        
    random.shuffle(questions)
    payload = [_shuffle_options(q.to_public_dict()) for q in questions]
    
    return jsonify({
        "level": level.value,
        "total_questions": len(payload),
        "questions": payload,
    }), 200
    

@cefr_tests_bp.post("/submit")
def submit_test():
    """
    Body: { "answers": [{ "question_id": 7, "answer": "bin" }, ...] }
    Grades directly against the question bank — nothing to look up in a
    'this attempt's questions' table because there isn't one.
    """
    body = request.get_json(silent=True) or {}
    print(body)
    submitted = body.get("answers", [])
    if not submitted:
        return jsonify({"error": "No answers submitted."}), 400
 
    question_ids = [a.get("question_id") for a in submitted]
    questions_by_id = {
        q.id: q for q in CefrTestQuestion.query.filter(CefrTestQuestion.id.in_(question_ids))
    }
 
    review = []
    correct_count = 0
    for a in submitted:
        question = questions_by_id.get(a.get("question_id"))
        if not question:
            continue  # stale/unknown id — skip rather than error the whole request
 
        is_correct = _normalize(a.get("answer")) == _normalize(question.correct_answer)
        if is_correct:
            correct_count += 1
 
        review.append({
            "question_id": question.id,
            "question_text": question.question_text,
            "your_answer": a.get("answer"),
            "correct_answer": question.correct_answer,
            "is_correct": is_correct,
            "explanation": question.explanation,
            "category": question.category,
        })
 
    total = len(review)
    score_percent = round((correct_count / total) * 100, 2) if total else 0
    weak_topics = sorted({r["category"] for r in review if not r["is_correct"] and r["category"]})
 
    return jsonify({
        "score_percent": score_percent,
        "correct_count": correct_count,
        "total_questions": total,
        "passed": score_percent >= 60,
        "topics_to_improve": weak_topics,
        "review": review,
    })