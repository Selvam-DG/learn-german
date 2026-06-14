# German–English Learning API

A Flask REST API for vocabulary learning, German story practice, and the Berufssprache B2 course journal.

## Backend Features

* JWT administrator authentication
* Access and refresh tokens
* Vocabulary CRUD operations
* Vocabulary search and browsing
* Random and deterministic daily vocabulary
* Story CRUD operations
* Story-to-vocabulary relationships
* Course journal CRUD operations
* Journal-to-vocabulary relationships
* Published/private journal visibility
* Search, filtering, sorting, and pagination
* PostgreSQL integration
* Alembic database migrations
* Gunicorn production deployment

---

## Architecture

```text
flask-api/
├── app/
│   ├── api/
│   │   ├── admin/
│   │   │   ├── auth.py
│   │   │   ├── routes.py
│   │   │   └── course_journal.py
│   │   ├── daily_vocab.py
│   │   ├── health.py
│   │   └── vocab.py
│   ├── __init__.py
│   ├── config.py
│   ├── extensions.py
│   └── models.py
├── migrations/
│   └── versions/
├── run.py
├── Dockerfile
├── requirements.txt
└── README.md
```

The application follows the Flask application-factory and blueprint patterns.

---

## Technology Stack

| Component         | Technology              |
| ----------------- | ----------------------- |
| Framework         | Flask                   |
| ORM               | SQLAlchemy              |
| Authentication    | Flask-JWT-Extended      |
| Database          | PostgreSQL              |
| Migrations        | Alembic / Flask-Migrate |
| Production server | Gunicorn                |
| Containerization  | Docker                  |

---

## Authentication

### Login

```http
POST /admin/login
Content-Type: application/json
```

```json
{
  "username": "admin",
  "password": "password"
}
```

The response contains access and refresh tokens.

### Refresh access token

```http
POST /admin/refresh
Authorization: Bearer <refresh-token>
```

### Protected requests

```http
Authorization: Bearer <access-token>
```

---

## Database Models

### Vocabulary

Database table:

```text
gerengvocab
```

| Column            | Type                | Description        |
| ----------------- | ------------------- | ------------------ |
| `id`              | Integer             | Primary key        |
| `german_word`     | CITEXT              | Required           |
| `english_word`    | CITEXT              | Required           |
| `parts_of_speech` | `pos_type` ENUM     | Required           |
| `article`         | `article_type` ENUM | Optional           |
| `plural`          | String              | Optional           |
| `phrases`         | String              | Optional           |
| `synonyms`        | JSON                | Optional           |
| `notes`           | Text                | Optional           |
| `created_at`      | Timestamp           | Database-generated |

Unique constraint:

```text
(german_word, english_word, parts_of_speech)
```

### Stories

Database table:

```text
stories
```

Stories contain:

* Story number
* Title
* Story date
* Content
* Difficulty
* Important points
* Created and updated timestamps

Stories are linked to vocabulary through:

```text
story_vocab
```

### Course journal

Database table:

```text
course_journal_entries
```

Journal entries contain:

* Lesson date
* Title
* Slug
* Course week
* Topics
* Grammar
* Vocabulary notes
* Speaking practice
* Reading practice
* Listening practice
* Writing practice
* Homework
* Reflection
* Improvement notes
* Resources
* Private administrator notes
* Publication status
* Publication timestamp
* Created and updated timestamps

Journal entries are linked to vocabulary through:

```text
course_journal_vocab
```

---

## API Endpoints

The paths below are direct Flask routes. Production Nginx may expose them under the `/api` prefix.

### Health

```http
GET /health
```

### Public vocabulary

```http
GET /vocab
GET /vocab/daily
GET /vocab/search
GET /vocab/browse
GET /vocab/<id>
```

Examples:

```http
GET /vocab?pos=verb&limit=10
GET /vocab/daily?n=10&pos=noun
GET /vocab/search?q=Bewerbung&direction=de-en
GET /vocab/browse?letter=B
```

### Protected vocabulary administration

```http
GET    /admin/vocab
POST   /admin/vocab
PATCH  /admin/vocab/<id>
DELETE /admin/vocab/<id>
GET    /admin/vocab/search
```

### Public stories

```http
GET /stories
GET /stories/<id>
```

### Protected story administration

```http
GET    /admin/stories
POST   /admin/stories
PATCH  /admin/stories/<id>
PUT    /admin/stories/<id>
DELETE /admin/stories/<id>
```

Story create and update requests can contain:

```json
{
  "vocab_ids": [1, 2, 3]
}
```

### Public course journal

```http
GET /course-journal
GET /course-journal/<slug>
```

Public endpoints return published entries only.

Supported list parameters include:

```text
page
per_page
search
year
month
course_week
```

### Protected course journal administration

```http
GET    /admin/course-journal
GET    /admin/course-journal/<id>
POST   /admin/course-journal
PATCH  /admin/course-journal/<id>
PUT    /admin/course-journal/<id>
DELETE /admin/course-journal/<id>
```

Journal requests can contain:

```json
{
  "lesson_date": "2026-06-22",
  "title": "Bewerbung und Berufserfahrung",
  "course_week": 1,
  "topics": "Professional introductions",
  "speaking_practice": "Partner discussion",
  "vocab_ids": [1, 4, 8],
  "is_published": false
}
```

Passing an empty vocabulary list removes all journal vocabulary relationships:

```json
{
  "vocab_ids": []
}
```

It does not delete the vocabulary records.

---

## Publication Rules

* Administrator endpoints can return private and published entries.
* Public endpoints query only published entries.
* Public requests for private entries return `404`.
* `admin_notes` is excluded from public serialization.
* Publishing an entry sets `published_at` on its first publication.

---

## Database Configuration

The backend reads:

```text
POSTGRES_DB_URL
```

Example:

```env
POSTGRES_DB_URL=postgresql+psycopg://user:password@host:5432/gereng_vocab
```

Other required configuration includes:

```env
JWT_SECRET_KEY=replace-with-a-secure-secret
ADMIN_USER=admin
ADMIN_PASS=replace-with-a-strong-password
```

---

## Migrations

Inspect the current migration state:

```bash
export FLASK_APP=run.py

flask db current
flask db heads
```

Apply migrations:

```bash
flask db upgrade
```

Create a migration after a model change:

```bash
flask db migrate -m "describe the schema change"
```

Review the generated migration before applying it.

Do not use `db.create_all()` instead of versioned production migrations.

---

## Local Development

```bash
python -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

export FLASK_APP=run.py
flask db upgrade

python run.py
```

---

## Production

Gunicorn example:

```bash
gunicorn \
  -w 2 \
  -k gthread \
  --threads 4 \
  -b 0.0.0.0:5000 \
  run:app
```

Docker exposes the Flask service on its configured backend port.

---

## Error Responses

The API uses appropriate HTTP status codes:

| Status | Meaning                           |
| ------ | --------------------------------- |
| `400`  | Invalid request                   |
| `401`  | Missing or expired authentication |
| `404`  | Resource not found                |
| `409`  | Database or uniqueness conflict   |
| `422`  | Field validation failure          |
| `500`  | Internal server failure           |

Database stack traces and internal SQL errors should not be exposed to clients.

---

## Verification

```bash
python -m compileall app
flask db current
```

Verify manually:

* Administrator login and token refresh
* Vocabulary CRUD
* Story CRUD
* Story vocabulary relationships
* Journal CRUD
* Journal vocabulary relationships
* Public/private journal behavior
* Search, filters, sorting, and pagination

---

## Future Improvements

* Automated API tests
* Request schemas using Marshmallow or Pydantic
* Rate limiting
* OpenAPI documentation
* Role-based permissions
* Structured logging
* Monitoring
* Markdown journal export
* Learning progress statistics

---

## License

MIT License
