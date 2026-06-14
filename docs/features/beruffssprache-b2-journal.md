# Berufssprache B2 Course Journal

## Overview

This feature adds a structured **Berufssprache B2 Course Journal** to the German–English learning application.

The journal allows an authenticated administrator to record daily course lessons, link vocabulary from the central vocabulary database, manage publication status, and expose only published lessons to public users.

## Feature Goals

- Record daily Berufssprache B2 course content.
- Maintain a structured history of lessons, homework, and practice activities.
- Reuse the existing German–English vocabulary database.
- Allow one vocabulary item to be linked to multiple stories and journal entries.
- Keep draft or private lessons accessible only to authenticated administrators.
- Provide public pages for published journal entries.
- Preserve the existing vocabulary and story functionality.

## Backend Updates

### Course Journal Model

Added the `CourseJournalEntry` model with support for:

- Lesson date
- Lesson title
- URL-safe slug
- Course week
- Topics covered
- Grammar notes
- Vocabulary notes
- Speaking practice
- Reading practice
- Listening practice
- Writing practice
- Homework
- Reflection
- Improvement notes
- Resources
- Private administrator notes
- Published/private status
- Publication timestamp
- Created and updated timestamps

### Vocabulary Relationship

Added a many-to-many relationship between course journal entries and the existing `Vocab` model.

New association table:

```text
course_journal_vocab
```

This design allows:

- One vocabulary item to be linked to multiple stories.
- One vocabulary item to be linked to multiple journal entries.
- One journal entry to contain multiple vocabulary items.
- Vocabulary links to be removed without deleting the vocabulary record itself.

The existing `gerengvocab` table remains the central source of vocabulary data.

### Database Migration

Added an Alembic migration that creates:

- `course_journal_entries`
- `course_journal_vocab`
- Journal indexes
- Foreign-key constraints
- Slug uniqueness constraint
- Positive course-week check constraint

### Public API

Added public read-only endpoints:

```text
GET /course-journal
GET /course-journal/<slug>
```

Public API behavior:

- Returns only entries where `is_published = true`.
- Supports pagination.
- Supports search and journal filters.
- Returns linked vocabulary.
- Returns `404` for private or nonexistent journal entries.
- Does not expose private administrator notes.

### Admin API

Added JWT-protected administrator endpoints:

```text
GET    /admin/course-journal
GET    /admin/course-journal/<id>
POST   /admin/course-journal
PATCH  /admin/course-journal/<id>
PUT    /admin/course-journal/<id>
DELETE /admin/course-journal/<id>
```

Administrator capabilities:

- View published and private lessons.
- Create journal entries.
- Edit journal entries.
- Attach existing vocabulary.
- Replace or remove vocabulary links.
- Publish journal entries.
- Make published entries private.
- Delete journal entries.
- Search, filter, sort, and paginate journal records.

## Frontend Updates

### API Organization

Refactored the frontend API layer into feature-focused modules:

```text
frontend/src/api/
├── client.js
├── auth.js
├── vocab.js
├── stories.js
└── course-journal.js
```

The existing `frontend/src/api.js` remains the central export file so current component imports continue to work.

### Admin Dashboard

Updated the administrator dashboard with a new **Course Journal** card showing:

- Total journal lessons
- Published lesson count
- Private lesson count
- Navigation to the journal administration page

### Course Journal Admin Page

Added:

```text
frontend/src/pages/AdminCourseJournal.jsx
```

Administrator interface features:

- Create a lesson
- Edit a lesson
- Save as private
- Save and publish
- Publish or unpublish existing lessons
- Preview private and published lessons
- Delete lessons
- Search and filter entries
- Sort entries
- Paginate results
- Search and attach existing vocabulary
- Remove vocabulary relationships without deleting words
- Display publication status and practice categories

### Public Journal Page

Added:

```text
frontend/src/pages/CourseJournal.jsx
```

Public journal features:

- Displays published entries only
- Timeline-style lesson list
- Search
- Filter by year
- Filter by month
- Filter by course week
- Pagination
- Linked vocabulary preview
- Practice-category badges

### Public Journal Detail Page

Added:

```text
frontend/src/pages/CourseJournalDetail.jsx
```

The detail page displays available lesson sections, including:

- Topics
- Grammar
- Vocabulary notes
- Speaking practice
- Reading practice
- Listening practice
- Writing practice
- Homework
- Reflection
- Areas to improve
- Resources
- Linked vocabulary

Empty sections are not displayed.

### Application Routing

Added routes for:

```text
/course-journal
/course-journal/:slug
/admin/course-journal
```

The administrator route is protected by the existing authentication guard.

The public navigation now includes a link to the Berufssprache B2 journal.

## Privacy and Authorization

- Private journal entries are available only through JWT-protected administrator endpoints.
- Public endpoints query published entries only.
- Private entries return the same `404` response as nonexistent entries.
- Private administrator notes are excluded from public API responses.
- Public pages do not display draft entries.
- Removing a vocabulary link does not delete the vocabulary item.
- Deleting a journal entry does not delete linked vocabulary records.

## Environment Configuration

Frontend API configuration is managed through Vite environment files.

Example development value:

```env
VITE_API_URL=http://127.0.0.1:5000
```

Example production value when using the Nginx API proxy:

```env
VITE_API_URL=/api
```

Only example environment files should be committed when environment files contain credentials, private hostnames, or deployment-specific values.

## Database Migration

Run from the Flask API directory:

```bash
export FLASK_APP=run.py
flask db upgrade
```

To inspect migration state:

```bash
flask db current
flask db heads
```

## Local Development

Start the Flask backend using the existing project command.

Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

## Manual Verification Checklist

- [ ] Administrator can log in.
- [ ] Administrator can create a private journal entry.
- [ ] Private entry appears in the administrator list.
- [ ] Private entry does not appear on the public journal page.
- [ ] Administrator can edit the entry.
- [ ] Administrator can attach existing vocabulary.
- [ ] Administrator can remove vocabulary links.
- [ ] Administrator can publish the entry.
- [ ] Published entry appears on the public journal page.
- [ ] Public detail page displays the correct lesson.
- [ ] Administrator can make the entry private again.
- [ ] Unpublished entry disappears from public pages.
- [ ] Administrator can delete the entry.
- [ ] Existing vocabulary pages continue working.
- [ ] Existing story pages continue working.
- [ ] Frontend routes work after browser refresh in production.

## Security Notes

Do not publish:

- Student personal information
- Teacher personal information without permission
- Private BAMF documents
- Internal school links
- Credentials or access tokens
- Copyrighted textbook pages
- Confidential course material

Do not commit real environment files containing secrets. Keep secrets outside Git and commit sanitized `.example` files instead.

## Suggested Future Improvements

- Weekly learning summaries
- Markdown export for journal entries
- Progress statistics
- Audio pronunciation support
- Journal tags and categories
- Spaced repetition using journal-linked vocabulary
- Automated backend and frontend tests
- Public previous/next lesson navigation
- SEO metadata for published lessons
