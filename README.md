# German–English Learning Platform

A full-stack German–English learning application for vocabulary practice, German story exercises, and documenting a Berufssprache B2 course journey.

## Technology Stack

* **Backend:** Flask, SQLAlchemy, Flask-JWT-Extended
* **Frontend:** React, Vite, TailwindCSS
* **Database:** PostgreSQL
* **Migrations:** Alembic / Flask-Migrate
* **Production server:** Gunicorn
* **Static frontend:** Nginx
* **Deployment:** Docker and Docker Compose

---

## Features

### Vocabulary Learning

* German–English vocabulary management
* Articles: `der`, `die`, `das`
* Plural forms
* Parts of speech
* Example phrases
* Synonyms and notes
* German-to-English and English-to-German search
* Alphabetical vocabulary browsing
* Random vocabulary practice
* Deterministic daily vocabulary selection
* Filtering by part of speech

### Story Practice

* Public German story list
* Individual story reading page
* Ten-minute typing practice
* Typing accuracy calculation
* Story difficulty levels
* Important learning points
* Vocabulary linked to each story
* Admin create, edit, and delete operations

### Berufssprache B2 Course Journal

* Daily course lesson records
* Lesson date and course week
* Topics covered
* Grammar notes
* Vocabulary notes
* Speaking practice
* Reading practice
* Listening practice
* Writing practice
* Homework
* Personal reflection
* Areas to improve
* Resources and useful links
* Private administrator notes
* Draft/private and published states
* Public journal timeline
* Public lesson detail pages
* Search, filtering, sorting, and pagination
* Admin preview, editing, publishing, and deletion

### Shared Vocabulary Relationships

The central vocabulary table is reused across the application.

A vocabulary item can be linked to:

* Multiple stories
* Multiple course journal lessons
* The main vocabulary-learning system

The application uses separate many-to-many relationship tables:

```text
stories ← story_vocab → gerengvocab

course_journal_entries
        ← course_journal_vocab →
gerengvocab
```

Removing a vocabulary link from a story or journal does not delete the vocabulary entry from the main vocabulary database.

### Administrator Features

* JWT-based administrator authentication
* Access-token refresh flow
* Protected administrator routes
* Vocabulary CRUD operations
* Story CRUD operations
* Course journal CRUD operations
* Publish and unpublish journal lessons
* Search and attach existing vocabulary
* Dashboard statistics

---

## Project Structure

```text
project-root/
├── flask-api/
│   ├── app/
│   │   ├── api/
│   │   ├── config.py
│   │   ├── extensions.py
│   │   └── models.py
│   ├── migrations/
│   ├── run.py
│   ├── Dockerfile
│   ├── requirements.txt
│   └── README.md
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── pages/
│   │   ├── api.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── nginx.conf
│   ├── Dockerfile
│   └── README.md
├── docs/
│   └── features/
├── docker-compose.yml
├── .env.example
└── README.md
```

---

## Main Application Routes

### Public Pages

| Page                  | Route                   |
| --------------------- | ----------------------- |
| Homepage              | `/`                     |
| Vocabulary            | `/vocabulary`           |
| Vocabulary practice   | `/learn`                |
| Stories               | `/stories`              |
| Course journal        | `/course-journal`       |
| Course journal lesson | `/course-journal/:slug` |
| Administrator login   | `/login`                |

### Protected Administrator Pages

| Page                      | Route                   |
| ------------------------- | ----------------------- |
| Administrator dashboard   | `/admin`                |
| Story management          | `/admin/stories`        |
| Course journal management | `/admin/course-journal` |

---

## Environment Configuration

Create a root `.env` file from a sanitized example:

```bash
cp .env.example .env
```

Example:

```env
BACKEND_PORT=5050
FRONTEND_PORT=5185

POSTGRES_DB_URL=postgresql+psycopg://user:password@database-host:5432/gereng_vocab

JWT_SECRET_KEY=replace-with-a-secure-random-secret
ADMIN_USER=admin
ADMIN_PASS=replace-with-a-strong-password
```

Do not commit real credentials or production secrets.

### Frontend development

Example `frontend/.env.development`:

```env
VITE_API_URL=http://127.0.0.1:5000
```

### Frontend production

When Nginx proxies `/api` to Flask:

```env
VITE_API_URL=/api
```

Variables beginning with `VITE_` are included in the browser build and must not contain secrets.

---

## Database

The application uses an existing PostgreSQL database.

Main tables include:

```text
gerengvocab
stories
story_vocab
course_journal_entries
course_journal_vocab
```

### Vocabulary constraints

Vocabulary uniqueness is enforced using:

```text
(german_word, english_word, parts_of_speech)
```

PostgreSQL types include:

* `CITEXT`
* `pos_type`
* `article_type`

### Run migrations

```bash
cd flask-api
export FLASK_APP=run.py

flask db current
flask db upgrade
```

Create a migration after changing SQLAlchemy models:

```bash
flask db migrate -m "describe the database change"
flask db upgrade
```

Always inspect generated migrations before applying them in production.

---

## Authentication Flow

1. The administrator logs in through `/admin/login`.
2. Flask returns access and refresh tokens.
3. Tokens are stored by the frontend.
4. Protected requests include:

```http
Authorization: Bearer <access-token>
```

5. When the access token expires, the frontend requests a new one through `/admin/refresh`.
6. If refresh fails, tokens are cleared and the administrator is redirected to the login page.

---

## Local Development

### Backend

```bash
cd flask-api

python -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt

export FLASK_APP=run.py
flask db upgrade

python run.py
```

The backend normally runs at:

```text
http://127.0.0.1:5000
```

### Frontend

```bash
cd frontend

npm install
npm run dev
```

The Vite development server normally runs at:

```text
http://localhost:5173
```

---

## Production Deployment

Build and start the containers:

```bash
docker compose up --build -d
```

View logs:

```bash
docker compose logs -f
```

Stop the application:

```bash
docker compose down
```

### Production services

| Service                    | URL                                  |
| -------------------------- | ------------------------------------ |
| Frontend                   | `http://<SERVER-IP>:5185`            |
| Backend health check       | `http://<SERVER-IP>:5050/health`     |
| API through frontend proxy | `http://<SERVER-IP>:5185/api/health` |

---

## Architecture

```text
Browser
   ↓
Nginx frontend container
   ↓
/api reverse proxy
   ↓
Flask API served by Gunicorn
   ↓
PostgreSQL
```

Nginx must support React Router fallback:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

---

## Public and Private Journal Content

Course journal entries have two visibility states:

* **Private:** visible only through authenticated administrator routes
* **Published:** available through public journal routes

Public endpoints query only entries where:

```text
is_published = true
```

A private journal URL returns the same `404` response as a nonexistent entry.

Administrator notes are never included in public responses.

---

## Privacy Guidance

Do not publish:

* Student personal information
* Teacher personal information without permission
* Private BAMF documents
* Internal school links
* Credentials or access tokens
* Classroom photos without permission
* Copyrighted textbook pages
* Confidential course materials

---

## Testing and Verification

Before merging a feature branch:

```bash
cd flask-api
python -m compileall app
flask db current
```

```bash
cd frontend
npm run build
```

Also verify:

* Vocabulary pages still work
* Stories still load and support typing practice
* Private journal lessons do not appear publicly
* Published journal lessons appear publicly
* Vocabulary relationships work for stories and journals
* Protected routes redirect unauthenticated users
* React routes work after a production browser refresh

---

## Future Enhancements

* Spaced repetition system
* Learner accounts
* Progress tracking
* Audio pronunciation
* Weekly journal summaries
* Markdown journal export
* Role-based access control
* Automated backend and frontend tests
* CI/CD pipeline
* HTTPS and SSL automation
* Monitoring and centralized logging
* OpenAPI documentation

---

## Documentation

* Backend documentation: [`flask-api/README.md`](flask-api/README.md)
* Frontend documentation: [`frontend/README.md`](frontend/README.md)
* Course journal feature: [`docs/features/berufssprache-b2-course-journal.md`](docs/features/berufssprache-b2-course-journal.md)

---

## License

MIT License
