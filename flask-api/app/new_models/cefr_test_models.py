import enum
from sqlalchemy.dialects.postgresql import ENUM, CITEXT
from sqlalchemy import func
from app.extensions import db
from datetime import datetime
 
from math import floor

class LevelEnum(enum.Enum):
    A1 = "A1"
    A2 = "A2"
    B1 = "B1"
    B1_PLUS = "B1+"
    B2 = "B2"
    C1 = "C1"
    C2 = "C2"
    

class QuestionTypeEnum(enum.Enum):
    mcq = "mcq"
    true_false = "true_false"
    fill_blank = "fill_blank"
    

level_type = ENUM(
    LevelEnum, 
    name="level_type",
    create_type=False,
)

question_type_enum = ENUM(
    QuestionTypeEnum,
    name="question_type_enum",
    create_type=False,
)

DEFAULT_TYPE_WEIGHTS = {
    QuestionTypeEnum.mcq: 0.5,
    QuestionTypeEnum.true_false: 0.3,
    QuestionTypeEnum.fill_blank: 0.2,
}

# Placeholder for future per-level weighting (see docs/cefr-test.md §6).
# Not used yet — start_test() falls back to DEFAULT_TYPE_WEIGHTS until this
# is filled in with real values.
LEVEL_TYPE_WEIGHTS = {}


class CefrTestQuestion(db.Model):
    """
    Single table holding every CEFR level's question bank.
    No FK to any 'attempt' — questions are looked up directly by id at
    grading time, so nothing needs to be written to the DB when a test
    is started or submitted.
    """
    __tablename__ = "cefr_test_questions"

    id = db.Column(db.Integer, primary_key=True)

    level = db.Column(level_type, nullable=False, index=True)
    question_type = db.Column(question_type_enum, nullable=False, index=True)

    # Plain string, not a separate table — one less table to maintain.
    # Used only for the "topics to improve" summary after grading.
    category = db.Column(db.String(50), nullable=True, index=True)

    question_text = db.Column(db.Text, nullable=False)
    options = db.Column(db.JSON, nullable=True)   # only for question_type == 'mcq'
    correct_answer = db.Column(db.Text, nullable=False)
    explanation = db.Column(db.Text, nullable=True)

    is_active = db.Column(
        db.Boolean, nullable=False, default=True, server_default=db.true(), index=True,
    )

    created_at = db.Column(db.DateTime, server_default=func.now(), nullable=False)
    updated_at = db.Column(
        db.DateTime, server_default=func.now(), onupdate=func.now(), nullable=False,
    )

    # ---- serializers -------------------------------------------------------

    def to_public_dict(self):
        """Sent to the frontend when a test starts — no correct_answer."""
        data = {
            "id": self.id,
            "level": self.level.value if self.level else None,
            "category": self.category,
            "question_type": self.question_type.value if self.question_type else None,
            "question_text": self.question_text,
        }
        if self.question_type == QuestionTypeEnum.mcq and self.options:
            data["options"] = self.options
        return data

    def to_admin_dict(self):
        """Full record for the admin CRUD screens."""
        data = self.to_public_dict()
        data.update({
            "options": self.options,
            "correct_answer": self.correct_answer,
            "explanation": self.explanation,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        })
        return data

    # ---- selection helper ---------------------------------------------------

    @classmethod
    def get_random_set(cls, level, limit=20, type_weights=None):
        """
        Pick `limit` random active questions for a level, respecting a
        target mix of question types (largest-remainder rounding so counts
        always sum exactly to `limit`).
        """
        weights = type_weights or LEVEL_TYPE_WEIGHTS.get(level) or DEFAULT_TYPE_WEIGHTS

        base = cls.query.filter(cls.level == level, cls.is_active.is_(True))

        raw = {qtype: limit * w for qtype, w in weights.items()}
        counts = {qtype: floor(v) for qtype, v in raw.items()}
        remainder = limit - sum(counts.values())
        for qtype in sorted(raw, key=lambda k: raw[k] - counts[k], reverse=True)[:remainder]:
            counts[qtype] += 1

        picked = []
        for qtype, take in counts.items():
            if take <= 0:
                continue
            picked += (
                base.filter(cls.question_type == qtype)
                .order_by(func.random())
                .limit(take)
                .all()
            )

        if len(picked) < limit:
            have_ids = [q.id for q in picked]
            filler = base.filter(~cls.id.in_(have_ids)) if have_ids else base
            picked += filler.order_by(func.random()).limit(limit - len(picked)).all()

        return picked