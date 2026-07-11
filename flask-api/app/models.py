import enum
from sqlalchemy.dialects.postgresql import ENUM, CITEXT
from sqlalchemy import func
from .extensions import db
from datetime import datetime
from app.utils.course_journal_markdown import (
    calculate_content_hash,
    create_excerpt,
    create_markdown_document,
    detect_practice_categories,
    parse_markdown_document,
    render_markdown,
)

class PosEnum(enum.Enum):
    noun = "noun"
    verb = "verb"
    adj = "adj"
    adv = "adv"
    prep = "prep"
    pron = "pron"
    conj = "conj"
    det = "det"
    interj = "interj"

class ArticleEnum(enum.Enum):
    der = "der"
    die = "die"
    das = "das"

pos_type = ENUM(
    PosEnum,
    name="pos_type",
    create_type=False,   
)

article_type = ENUM(
    ArticleEnum,
    name="article_type",
    create_type=False,
)

class Vocab(db.Model):
    __tablename__ = "gerengvocab"

    id = db.Column(db.Integer, primary_key=True)
    german_word = db.Column(CITEXT(), nullable=False)
    english_word = db.Column(CITEXT(), nullable=False)

    parts_of_speech = db.Column(pos_type, nullable=False)
    article = db.Column(article_type, nullable=True)

    plural = db.Column(db.String(50))
    phrases = db.Column(db.String(255))

    created_at = db.Column(db.DateTime, server_default=func.now(), nullable=True)
    synonyms = db.Column(db.JSON, nullable=True)
    notes = db.Column(db.Text, nullable=True)
    
    __table_args__ = (
        db.UniqueConstraint("german_word", "english_word", "parts_of_speech"),
    )
     
    def to_dict(self):
        return {
            "id":              self.id,
            "german_word":     self.german_word,
            "english_word":    self.english_word,
            "parts_of_speech": self.parts_of_speech.value if self.parts_of_speech else None,
            "article":         self.article.value if self.article else None,
            "plural":          self.plural,
            "phrases":         self.phrases,
            "created_at":      self.created_at.isoformat() if self.created_at else None,
            "synonyms": self.synonyms or [],
            "notes": self.notes or "",
        }

story_vocab = db.Table(
    "story_vocab",
    db.Column(
        "story_id",
        db.Integer,
        db.ForeignKey("stories.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    db.Column(
        "vocab_id",
        db.Integer,
        db.ForeignKey("gerengvocab.id", ondelete="CASCADE"),
        primary_key=True,
    ),
    db.Column("created_at", db.DateTime, server_default=func.now(), nullable=False),
    
)


class Story(db.Model):
    __tablename__ = "stories"

    id = db.Column(db.Integer, primary_key=True)

    story_number = db.Column(db.Integer, nullable=False, unique=True)
    title = db.Column(db.String(255), nullable=False)
    story_date = db.Column(db.Date, nullable=False)
    content = db.Column(db.Text, nullable=False)

    important_points = db.Column(db.JSON, nullable=True)

    start_date = db.Column(db.DateTime, server_default=func.now(), nullable=False)
    last_edit_date = db.Column(
        db.DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    created_at = db.Column(db.DateTime, server_default=func.now(), nullable=False)

    vocab_items = db.relationship(
        "Vocab",
        secondary=story_vocab,
        backref=db.backref("stories", lazy="dynamic"),
        lazy="selectin",
    )
    difficulty = db.Column(db.String(20), nullable=True)

    def to_dict(self, include_vocab=True):
        data = {
            "id": self.id,
            "story_number": self.story_number,
            "title": self.title,
            "story_date": self.story_date.isoformat() if self.story_date else None,
            "content": self.content,
            "important_points": self.important_points or [],
            "start_date": self.start_date.isoformat() if self.start_date else None,
            "last_edit_date": self.last_edit_date.isoformat() if self.last_edit_date else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "difficulty":self.difficulty or "easy"
        }

        if include_vocab:
            data["vocab_items"] = [vocab.to_dict() for vocab in self.vocab_items]

        return data
    

course_journal_vocab = db.Table(
    "course_journal_vocab",
    db.Column("journal_entry_id", db.Integer, db.ForeignKey("course_journal_entries.id", ondelete="CASCADE",),primary_key=True,),
    db.Column("vocab_id", db.Integer, db.ForeignKey( "gerengvocab.id",ondelete="CASCADE",), primary_key=True,),
    db.Column( "created_at",  db.DateTime, server_default=func.now(), nullable=False, ),
    db.Index(
        "ix_course_journal_vocab_vocab_id",
        "vocab_id",
    ),
)
class CourseJournalEntry(db.Model):
    __tablename__ = "course_journal_entries"

    id = db.Column(db.Integer, primary_key=True)

    lesson_date = db.Column(
        db.Date,
        nullable=False,
        index=True,
    )

    title = db.Column(
        db.String(200),
        nullable=False,
    )

    slug = db.Column(
        db.String(255),
        nullable=False,
        unique=True,
    )

    course_week = db.Column(
        db.Integer,
        nullable=True,
        index=True,
    )

    # New Markdown fields
    markdown_content = db.Column(
        db.Text,
        nullable=True,
    )

    excerpt = db.Column(
        db.Text,
        nullable=True,
    )

    practice_categories = db.Column(
        db.JSON,
        nullable=True,
        default=list,
    )

    source_filename = db.Column(
        db.String(255),
        nullable=True,
    )

    content_hash = db.Column(
        db.String(64),
        nullable=True,
        index=True,
    )

    # Keep existing fields temporarily
    topics = db.Column(db.Text, nullable=True)
    grammar = db.Column(db.Text, nullable=True)
    speaking_practice = db.Column(db.Text, nullable=True)
    reading_practice = db.Column(db.Text, nullable=True)
    listening_practice = db.Column(db.Text, nullable=True)
    writing_practice = db.Column(db.Text, nullable=True)
    homework = db.Column(db.Text, nullable=True)
    reflection = db.Column(db.Text, nullable=True)
    improvement_notes = db.Column(db.Text, nullable=True)
    vocabulary_notes = db.Column(db.Text, nullable=True)
    resources = db.Column(db.Text, nullable=True)

    admin_notes = db.Column(db.Text, nullable=True)

    is_published = db.Column(
        db.Boolean,
        nullable=False,
        default=False,
        server_default=db.false(),
        index=True,
    )

    published_at = db.Column(
        db.DateTime,
        nullable=True,
    )

    created_at = db.Column(
        db.DateTime,
        server_default=func.now(),
        nullable=False,
    )

    updated_at = db.Column(
        db.DateTime,
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    vocab_items = db.relationship(
        "Vocab",
        secondary=course_journal_vocab,
        backref=db.backref(
            "journal_entries",
            lazy="dynamic",
        ),
        lazy="selectin",
    )
    
    def refresh_markdown_metadata(
        self,
        regenerate_excerpt=False,
        regenerate_categories=False,
    ):
        content = self.markdown_content or ""

        if regenerate_excerpt or self.excerpt is None:
            self.excerpt = create_excerpt(content)

        if (
            regenerate_categories
            or self.practice_categories is None
        ):
            self.practice_categories = (
                detect_practice_categories(content)
            )

        self.content_hash = calculate_content_hash(content)


    def to_public_dict(
        self,
        include_content=False,
        include_vocab=True,
    ):
        data = {
            "id": self.id,
            "lesson_date": (
                self.lesson_date.isoformat()
                if self.lesson_date
                else None
            ),
            "title": self.title,
            "slug": self.slug,
            "course_week": self.course_week,
            "excerpt": self.excerpt,
            "practice_categories": (
                self.practice_categories or []
            ),
            "published_at": (
                self.published_at.isoformat()
                if self.published_at
                else None
            ),
            "updated_at": (
                self.updated_at.isoformat()
                if self.updated_at
                else None
            ),
        }

        if include_vocab:
            data["vocab_items"] = [
                vocab.to_dict()
                for vocab in self.vocab_items
            ]

        if include_content:
            data["rendered_html"] = render_markdown(
                self.markdown_content
            )

        return data


    def to_admin_dict(self):
        return {
            **self.to_public_dict(
                include_content=True,
                include_vocab=True,
            ),
            "markdown_content": self.markdown_content or "",
            "source_filename": self.source_filename,
            "content_hash": self.content_hash,
            "is_published": self.is_published,
            "admin_notes": self.admin_notes,
            "created_at": (
                self.created_at.isoformat()
                if self.created_at
                else None
            ),
        }