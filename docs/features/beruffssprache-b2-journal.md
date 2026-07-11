# Berufssprache B2 Markdown Course Journal

## Overview

The **Berufssprache B2 Course Journal** is a Markdown-first lesson publishing feature for the German–English learning application.

Authenticated administrators can create, edit, preview, upload, download, publish, unpublish, and delete daily course lessons.

Lesson content is stored as Markdown, while searchable metadata and vocabulary relationships remain structured in the database.

Public users can browse published lessons and view only the sanitized rendered lesson content. Raw Markdown, private notes, upload controls, and administrative metadata are never exposed through public endpoints.

---

## Feature Goals

* Record daily Berufssprache B2 course content.
* Use Markdown as the primary lesson-content format.
* Allow AI-generated Markdown to be pasted or uploaded.
* Allow lesson content to be written manually in a Markdown editor.
* Provide a rendered preview before publication.
* Export lessons as reusable Markdown files.
* Re-import previously exported Markdown files.
* Support GitHub repositories as an external lesson backup.
* Preserve search, filtering, sorting, and pagination.
* Reuse the existing German–English vocabulary database.
* Allow vocabulary items to be linked to multiple stories and journal entries.
* Keep drafts and private lessons available only to authenticated administrators.
* Render only published and sanitized lesson content for public users.
* Preserve the existing vocabulary and story functionality.

---

# Architecture

## Markdown-First Content Model

Markdown is the canonical lesson-content format.

The database continues to store structured metadata required for:

* Filtering
* Searching
* Pagination
* Publication control
* Stable public URLs
* Vocabulary relationships
* Administrative management
* Import and export tracking

Markdown files are used as a portable import, export, and backup format.

The application does not depend on Markdown files being stored directly on the server filesystem. The active application copy remains in the database.

This avoids:

* Filesystem permission issues
* Deployment synchronization problems
* Multi-server inconsistencies
* Missing files after container replacement
* Manual file-path management
* Direct dependence on GitHub availability

---

# Backend Updates

## Course Journal Model

The `CourseJournalEntry` model supports the following primary fields:

* Lesson ID
* Lesson date
* Lesson title
* URL-safe slug
* Course week
* Markdown lesson content
* Generated or custom excerpt
* Practice categories
* Original source filename
* Content hash
* Private administrator notes
* Published/private status
* Publication timestamp
* Created timestamp
* Updated timestamp
* Linked vocabulary items

### Markdown-related fields

```python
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
```

### Field purposes

#### `markdown_content`

Contains the complete lesson body in Markdown format.

#### `excerpt`

Contains a short plain-text summary used on journal list pages.

The excerpt can be:

* Entered manually by the administrator
* Supplied through Markdown front matter
* Generated automatically from the Markdown body

#### `practice_categories`

Contains normalized lesson categories such as:

```text
grammar
speaking
reading
listening
writing
homework
vocabulary
```

These values are used to display category badges without requiring the frontend to parse Markdown.

#### `source_filename`

Stores the original uploaded Markdown filename when applicable.

Only the sanitized basename is retained. Local file paths are never stored.

#### `content_hash`

Stores a SHA-256 hash of the normalized Markdown content.

The hash can be used to:

* Detect duplicate imports
* Detect unchanged content
* Compare database content with backups
* Support future synchronization functionality

The content hash is available only through protected administrator responses.

---

## Legacy Content Fields

The previous implementation stored separate lesson sections in columns such as:

```text
topics
grammar
speaking_practice
reading_practice
listening_practice
writing_practice
homework
reflection
improvement_notes
vocabulary_notes
resources
```

These fields may remain temporarily in the database during the transition.

The new API does not use them as the primary content source.

Because only sample journal data existed before the Markdown update, a full production-data migration is not required. Sample records can be recreated or converted manually.

After the Markdown implementation has been verified, the legacy content columns can be removed in a later Alembic migration.

---

## Markdown Metadata Refresh

The model provides a helper method that updates generated Markdown metadata:

```python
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
```

This allows the backend to distinguish between:

* Automatically generated metadata
* Explicit administrator-provided metadata
* Deliberately empty category lists

When Markdown changes and no custom excerpt or categories are supplied, the backend regenerates them.

---

# Markdown Processing

## Markdown Utility Module

Markdown processing is centralized in:

```text
app/utils/course_journal_markdown.py
```

The utility module handles:

* Markdown-to-HTML rendering
* HTML sanitization
* Plain-text extraction
* Excerpt generation
* Practice-category detection
* SHA-256 content hashing
* YAML front-matter parsing
* Markdown document generation

The same rendering function is used for:

* Administrator preview
* Public lesson rendering
* Imported-file previews

This ensures the administrator preview matches the public page.

---

## Supported Markdown

The lesson renderer supports normal Markdown features such as:

* Headings
* Paragraphs
* Bold text
* Italic text
* Ordered lists
* Unordered lists
* Blockquotes
* Links
* Horizontal rules
* Inline code
* Code blocks
* Tables
* Strikethrough

Raw HTML is disabled or removed.

---

## HTML Sanitization

Rendered Markdown is sanitized before being returned to the frontend.

Approved tags can include:

```text
h1
h2
h3
h4
h5
h6
p
br
hr
ul
ol
li
strong
em
blockquote
code
pre
a
table
thead
tbody
tr
th
td
```

Approved link protocols include:

```text
http
https
mailto
```

The sanitizer removes or blocks:

* `<script>` elements
* Inline JavaScript
* Event-handler attributes
* `javascript:` URLs
* Forms
* Iframes
* Embedded executable content
* Unsupported HTML attributes
* Unsafe raw HTML

The frontend may render the returned `rendered_html` using `dangerouslySetInnerHTML` only because the backend sanitizes it first.

---

# Markdown File Format

## Recommended Filename

Exported files use the following filename format:

```text
YYYY-MM-DD--lesson-slug.md
```

Example:

```text
2026-07-10--telefonieren-mit-kunden.md
```

The importer also accepts:

```text
.md
.markdown
```

---

## YAML Front Matter

Exported Markdown files contain YAML front matter followed by the lesson body.

Example:

```markdown
---
format_version: 1
title: "Telefonieren mit Kunden"
slug: "telefonieren-mit-kunden"
lesson_date: "2026-07-10"
course_week: 12
status: "published"
excerpt: "We practised professional telephone conversations and polite customer-service expressions."
practice_categories:
  - grammar
  - speaking
  - listening
  - homework
vocabulary:
  - id: 42
    german_word: "die Rückmeldung"
    english_word: "feedback"
    article: "die"
    parts_of_speech: "noun"
---

# Telefonieren mit Kunden

## Topics

We discussed professional telephone conversations and customer communication.

## Grammar

We reviewed polite requests with the Konjunktiv II.

- Könnten Sie das bitte wiederholen?
- Würden Sie mich bitte verbinden?
- Dürfte ich Ihren Namen erfahren?

## Speaking Practice

We completed customer-call role-play exercises.

## Homework

Write a professional telephone dialogue containing at least ten lines.
```

---

## Required Import Metadata

When YAML front matter is present, the recommended required values are:

```yaml
format_version: 1
title: "Lesson title"
lesson_date: "YYYY-MM-DD"
```

The importer can also accept plain AI-generated Markdown without front matter.

For plain Markdown, the backend can attempt to derive:

* Title from the first level-one heading
* Lesson date from the filename
* Excerpt from the lesson body
* Categories from section headings
* Slug from the title and date

Missing metadata is returned to the administrator as validation errors or warnings.

---

## Import Publication Safety

Imported Markdown does not become public automatically.

Even when the file contains:

```yaml
status: "published"
```

the imported form is loaded as private by default.

The administrator must explicitly save and publish the lesson through the protected interface.

This prevents an uploaded backup or AI-generated file from becoming publicly visible without review.

---

# Practice Categories

## Supported Categories

```text
grammar
speaking
reading
listening
writing
homework
vocabulary
```

## Automatic Detection

When categories are not provided explicitly, the backend detects them from Markdown headings.

Example mappings:

```text
## Grammar             → grammar
## Speaking Practice   → speaking
## Reading Practice    → reading
## Listening Practice  → listening
## Writing Practice    → writing
## Homework            → homework
## Vocabulary Notes    → vocabulary
```

The administrator can:

* Use detected categories
* Add or remove categories manually
* Save an empty category list intentionally

Public list pages use the stored normalized category values.

---

# Excerpt Generation

The lesson excerpt is selected in the following order:

1. Explicit administrator value
2. Front-matter `excerpt`
3. Automatically generated plain-text excerpt

Generated excerpts:

* Remove Markdown syntax
* Remove HTML
* Collapse repeated whitespace
* Use sanitized rendered content
* Are limited to approximately 220 characters
* End with an ellipsis when truncated

The public journal list uses the stored excerpt directly.

The frontend does not generate excerpts from Markdown.

---

# Vocabulary Relationship

The existing many-to-many association table remains:

```text
course_journal_vocab
```

The relationship connects:

```text
course_journal_entries.id
```

to:

```text
gerengvocab.id
```

This design allows:

* One vocabulary item to be linked to multiple stories
* One vocabulary item to be linked to multiple journal entries
* One journal entry to contain multiple vocabulary items
* Vocabulary relationships to be removed without deleting vocabulary
* Journal entries to be deleted without deleting vocabulary

The existing `gerengvocab` table remains the central vocabulary source.

---

## Vocabulary in Markdown Exports

Exported Markdown front matter can include vocabulary references:

```yaml
vocabulary:
  - id: 42
    german_word: "die Rückmeldung"
    english_word: "feedback"
    article: "die"
    parts_of_speech: "noun"
```

During import, vocabulary references can be resolved primarily by database ID.

Missing or invalid vocabulary references are returned as warnings.

The importer does not automatically delete or replace vocabulary records.

The database relationship remains authoritative while the application is running.

---

# Database Migration

## Markdown Schema Migration

The Markdown migration adds:

```text
markdown_content
excerpt
practice_categories
source_filename
content_hash
```

It also adds an index for:

```text
content_hash
```

Run from the Flask API directory:

```bash
export FLASK_APP=run.py
flask db migrate -m "add markdown course journal fields"
flask db upgrade
```

Inspect migration state with:

```bash
flask db current
flask db heads
```

---

## Later Cleanup Migration

After the Markdown editor, import, export, and public pages have been verified, the old section columns can be removed.

Recommended cleanup steps:

1. Back up the database.
2. Confirm every required journal record has `markdown_content`.
3. Remove legacy section fields from the model.
4. Generate a cleanup migration.
5. Make `markdown_content` non-nullable.
6. Apply the migration.
7. Retest public and administrator pages.

Example:

```bash
flask db migrate -m "remove legacy course journal fields"
flask db upgrade
```

---

# Public API

## List Published Lessons

```text
GET /course-journal
```

Supported query parameters:

```text
page
per_page
search
course_week
year
month
```

Public list behavior:

* Returns only published entries
* Supports pagination
* Supports text search
* Supports course-week filtering
* Supports year filtering
* Supports month filtering
* Sorts by lesson date
* Returns linked vocabulary previews
* Returns excerpts
* Returns normalized practice categories
* Does not return raw Markdown
* Does not render full lesson HTML for list results

Search checks:

```text
title
excerpt
markdown_content
```

Example response:

```json
{
  "items": [
    {
      "id": 15,
      "lesson_date": "2026-07-10",
      "title": "Telefonieren mit Kunden",
      "slug": "telefonieren-mit-kunden",
      "course_week": 12,
      "excerpt": "We practised professional telephone conversations.",
      "practice_categories": [
        "grammar",
        "speaking",
        "listening"
      ],
      "published_at": "2026-07-10T18:30:00",
      "updated_at": "2026-07-10T18:30:00",
      "vocab_items": []
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 10,
    "total_items": 1,
    "total_pages": 1,
    "has_next": false,
    "has_previous": false
  }
}
```

---

## Read a Published Lesson

```text
GET /course-journal/<slug>
```

Public detail behavior:

* Returns only published entries
* Returns sanitized rendered HTML
* Returns linked vocabulary
* Returns `404` for private entries
* Returns the same `404` response for nonexistent entries
* Does not expose raw Markdown

Example response:

```json
{
  "id": 15,
  "lesson_date": "2026-07-10",
  "title": "Telefonieren mit Kunden",
  "slug": "telefonieren-mit-kunden",
  "course_week": 12,
  "excerpt": "We practised professional telephone conversations.",
  "practice_categories": [
    "grammar",
    "speaking"
  ],
  "rendered_html": "<h1>Telefonieren mit Kunden</h1>...",
  "vocab_items": [],
  "published_at": "2026-07-10T18:30:00",
  "updated_at": "2026-07-10T18:30:00"
}
```

Public responses do not contain:

```text
markdown_content
admin_notes
source_filename
content_hash
is_published
```

---

# Administrator API

All administrator endpoints require JWT authentication.

## List Administrator Lessons

```text
GET /admin/course-journal
```

Supported query parameters include:

```text
page
per_page
search
status
course_week
sort
```

Supported status values:

```text
all
published
private
draft
```

Supported sort options:

```text
lesson_date_desc
lesson_date_asc
created_desc
updated_desc
```

The administrator list returns:

* Published and private records
* Count summaries
* Pagination data
* Excerpts
* Practice categories
* Publication status
* Linked vocabulary summaries

The administrator list does not need to return full Markdown or rendered HTML for every row.

The frontend requests the detail endpoint before editing or previewing a lesson.

---

## Read Administrator Lesson Detail

```text
GET /admin/course-journal/<id>
```

The protected detail response includes:

```text
markdown_content
rendered_html
source_filename
content_hash
is_published
admin_notes
created_at
updated_at
vocab_items
```

Example:

```json
{
  "id": 15,
  "title": "Telefonieren mit Kunden",
  "slug": "telefonieren-mit-kunden",
  "lesson_date": "2026-07-10",
  "course_week": 12,
  "excerpt": "We practised professional telephone conversations.",
  "practice_categories": [
    "grammar",
    "speaking"
  ],
  "markdown_content": "# Telefonieren mit Kunden\n\n## Topics\n...",
  "rendered_html": "<h1>Telefonieren mit Kunden</h1>...",
  "source_filename": "2026-07-10--telefonieren-mit-kunden.md",
  "content_hash": "...",
  "is_published": false,
  "admin_notes": null,
  "vocab_items": [],
  "created_at": "2026-07-10T17:00:00",
  "updated_at": "2026-07-10T18:00:00"
}
```

---

## Create a Lesson

```text
POST /admin/course-journal
```

Example request:

```json
{
  "lesson_date": "2026-07-10",
  "title": "Telefonieren mit Kunden",
  "slug": "telefonieren-mit-kunden",
  "course_week": 12,
  "markdown_content": "# Telefonieren mit Kunden\n\n## Topics\n\nProfessional telephone conversations.",
  "excerpt": null,
  "practice_categories": null,
  "source_filename": null,
  "admin_notes": null,
  "is_published": false,
  "vocab_ids": [
    42,
    87
  ]
}
```

When `excerpt` is `null`, it is generated automatically.

When `practice_categories` is `null`, they are detected automatically.

Published entries must contain non-empty Markdown content.

---

## Update a Lesson

```text
PATCH /admin/course-journal/<id>
PUT /admin/course-journal/<id>
```

The update endpoint supports partial changes.

Example Markdown-only update:

```json
{
  "markdown_content": "# Updated lesson\n\n## Speaking Practice\n\nNew content."
}
```

When Markdown is changed and no excerpt or category values are supplied, generated metadata is refreshed.

Example explicit category override:

```json
{
  "practice_categories": [
    "speaking",
    "writing"
  ]
}
```

Example intentional empty categories:

```json
{
  "practice_categories": []
}
```

---

## Delete a Lesson

```text
DELETE /admin/course-journal/<id>
```

Deleting a journal entry:

* Deletes the journal record
* Deletes association-table relationships through cascading behavior
* Does not delete vocabulary records
* Does not affect story records

---

## Publish and Unpublish

Publication uses the normal update endpoint:

```json
{
  "is_published": true
}
```

or:

```json
{
  "is_published": false
}
```

When an entry is published for the first time, the backend records `published_at`.

The publication timestamp is managed by the backend and is not accepted directly from the frontend.

Depending on the configured publication-history behavior, unpublishing may preserve the original publication timestamp.

---

# Markdown Preview API

## Preview Unsaved Markdown

```text
POST /admin/course-journal/preview
```

Example request:

```json
{
  "markdown_content": "# Lesson\n\n## Grammar\n\nExample content."
}
```

Example response:

```json
{
  "rendered_html": "<h1>Lesson</h1><h2>Grammar</h2><p>Example content.</p>",
  "excerpt": "Lesson Grammar Example content.",
  "detected_categories": [
    "grammar"
  ],
  "content_hash": "...",
  "warnings": []
}
```

The preview endpoint:

* Requires administrator authentication
* Does not save data
* Uses the same renderer as the public detail endpoint
* Returns sanitized HTML
* Returns generated metadata
* Supports debounced frontend previews

---

# Markdown Import API

## Parse an Uploaded Markdown File

```text
POST /admin/course-journal/import
```

Request type:

```text
multipart/form-data
```

Required form field:

```text
file
```

Supported extensions:

```text
.md
.markdown
```

Recommended maximum file size:

```text
1 MB
```

The import endpoint:

* Requires administrator authentication
* Validates the uploaded filename
* Uses only the filename basename
* Validates file size
* Requires UTF-8 text
* Parses safe YAML front matter
* Accepts Markdown without front matter
* Generates missing metadata where possible
* Returns a rendered preview
* Returns warnings
* Does not immediately save the lesson
* Loads imported content as private

Example response:

```json
{
  "parsed": {
    "title": "Telefonieren mit Kunden",
    "slug": "telefonieren-mit-kunden",
    "lesson_date": "2026-07-10",
    "course_week": 12,
    "excerpt": "Professional telephone conversations.",
    "practice_categories": [
      "grammar",
      "speaking"
    ],
    "markdown_content": "# Telefonieren mit Kunden\n...",
    "rendered_html": "<h1>Telefonieren mit Kunden</h1>...",
    "source_filename": "2026-07-10--telefonieren-mit-kunden.md",
    "vocab_ids": [
      42
    ],
    "is_published": false
  },
  "warnings": []
}
```

After upload, the administrator reviews the content and explicitly saves or publishes it.

---

# Markdown Export API

## Download a Saved Lesson

```text
GET /admin/course-journal/<id>/export
```

The endpoint returns:

```text
Content-Type: text/markdown; charset=utf-8
```

and:

```text
Content-Disposition: attachment; filename="YYYY-MM-DD--slug.md"
```

The exported Markdown contains:

* Format version
* Title
* Slug
* Lesson date
* Course week
* Publication status
* Excerpt
* Practice categories
* Vocabulary references
* Complete Markdown lesson body

The export does not contain:

```text
admin_notes
content_hash
server paths
JWT data
user credentials
environment values
```

The exported file can be re-uploaded through the import endpoint.

---

# Frontend Updates

## API Organization

The frontend API remains organized by feature:

```text
frontend/src/api/
├── client.js
├── auth.js
├── vocab.js
├── stories.js
└── course-journal.js
```

The central API export file continues to expose feature functions so components can use:

```javascript
import {
  listCourseJournal,
  adminPreviewCourseJournal,
  adminImportCourseJournal,
  adminExportCourseJournal,
} from "../api";
```

---

## Course Journal API Functions

The journal API module provides:

```javascript
listCourseJournal(filters)
courseJournalDetail(slug)

adminListCourseJournal(filters)
adminCourseJournalDetail(id)
adminCreateCourseJournal(payload)
adminUpdateCourseJournal(id, payload)
adminDeleteCourseJournal(id)

adminPublishCourseJournal(id)
adminUnpublishCourseJournal(id)

adminPreviewCourseJournal(markdownContent)
adminImportCourseJournal(file)
adminExportCourseJournal(id)
```

---

## API Client File Handling

The shared `apiRequest` helper supports:

* JSON requests
* Authenticated requests
* `FormData` uploads
* Blob downloads

When the body is `FormData`, the client does not manually set:

```text
Content-Type: multipart/form-data
```

The browser generates the correct multipart boundary.

Markdown export requests use:

```javascript
{
  responseType: "blob"
}
```

The API client returns:

```javascript
{
  blob,
  filename,
}
```

The filename can be read from the response `Content-Disposition` header.

---

# Administrator Course Journal Page

The administrator page is located at:

```text
frontend/src/pages/AdminCourseJournal.jsx
```

## Administrator Editor Features

The updated page provides:

* Lesson date
* Lesson title
* Optional custom slug
* Course week
* Optional custom excerpt
* Practice categories
* Automatic category detection
* Markdown editor
* Rendered preview
* Markdown template
* Markdown file upload
* Markdown file download
* Vocabulary search
* Vocabulary attachment
* Vocabulary removal
* Private administrator notes
* Save as private
* Save and publish
* Publish existing lessons
* Unpublish existing lessons
* Delete lessons
* Search
* Status filtering
* Course-week filtering
* Sorting
* Pagination

---

## Markdown Editor

The administrator writes or pastes content into a Markdown textarea.

The editor can be initialized with a standard template:

```markdown
# Lesson Title

## Topics

## Grammar

## Vocabulary Notes

## Speaking Practice

## Reading Practice

## Listening Practice

## Writing Practice

## Homework

## Reflection

## Areas to Improve

## Resources
```

A specialized Markdown editor can be added later, but the initial implementation uses a standard textarea.

---

## Live Preview

The editor sends debounced requests to:

```text
POST /admin/course-journal/preview
```

The rendered preview is displayed beside the editor on larger screens.

The frontend preview shows:

* Sanitized Markdown output
* Headings
* Lists
* Tables
* Links
* Code blocks
* Blockquotes

The preview never renders unsanitized client-generated HTML.

---

## Editing Existing Entries

The administrator list contains summary data only.

When the administrator selects **Edit** or **Preview**, the page requests:

```text
GET /admin/course-journal/<id>
```

This retrieves:

* Complete Markdown
* Rendered HTML
* Administrator notes
* Source filename
* Content hash
* Full vocabulary relationships

This keeps the administrator list response smaller.

---

## Markdown Upload

The upload control accepts:

```html
accept=".md,.markdown,text/markdown,text/plain"
```

Upload behavior:

1. Select a Markdown file.
2. Send the file to the protected import endpoint.
3. Parse metadata and Markdown.
4. Fill the administrator form.
5. Display validation warnings.
6. Display the rendered preview.
7. Keep the imported lesson private.
8. Require explicit save or publication.

Selecting a file does not automatically overwrite an existing lesson.

---

## Markdown Download

Saved lessons can be downloaded through:

```text
GET /admin/course-journal/<id>/export
```

The frontend:

1. Requests the file as a Blob.
2. Reads the filename from the response where available.
3. Creates a temporary object URL.
4. Triggers a browser download.
5. Revokes the temporary URL.

Unsaved lessons must be saved before using the backend export endpoint.

---

# Public Course Journal Page

The public journal list is located at:

```text
frontend/src/pages/CourseJournal.jsx
```

Public list features:

* Published entries only
* Timeline-style display
* Search
* Year filtering
* Month filtering
* Course-week filtering
* Pagination
* Stored excerpts
* Practice-category badges
* Linked vocabulary preview

The public list does not parse Markdown.

It uses:

```javascript
entry.excerpt
```

for summaries and:

```javascript
entry.practice_categories
```

for category badges.

---

# Public Course Journal Detail Page

The public detail page is located at:

```text
frontend/src/pages/CourseJournalDetail.jsx
```

The old individual section rendering has been removed.

The page now displays the backend-generated lesson preview:

```jsx
<article
  className="journal-markdown"
  dangerouslySetInnerHTML={{
    __html: entry.rendered_html || "",
  }}
/>
```

The page also displays linked vocabulary separately.

Public users cannot access:

* Raw Markdown
* Markdown upload
* Markdown download backup controls
* Editor controls
* Administrator notes
* Private status controls
* Content hashes
* Source filenames

---

# Markdown Styling

Rendered lesson content uses a dedicated class:

```text
journal-markdown
```

Styles cover:

* Heading hierarchy
* Paragraph spacing
* Ordered lists
* Unordered lists
* Blockquotes
* Inline code
* Code blocks
* Tables
* Links
* Horizontal rules
* Responsive overflow behavior

The styling matches the existing navy, cream, and gold application theme.

---

# Application Routing

The application routes remain:

```text
/course-journal
/course-journal/:slug
/admin/course-journal
```

The administrator route remains protected by the existing authentication guard.

The public navigation includes a link to the Berufssprache B2 journal.

Filename capitalization must remain consistent in production environments:

```text
CourseJournalDetail.jsx
```

Linux servers treat filenames with different capitalization as different files.

---

# GitHub Backup Workflow

## Exporting a Lesson

1. Open the lesson in the administrator interface.
2. Select **Download Markdown**.
3. Save the generated `.md` file.
4. Add the file to a GitHub repository.
5. Commit and push the lesson backup.

Recommended repository structure:

```text
course-journal-backup/
├── README.md
└── entries/
    ├── 2026-07-08--bewerbungsgespraech.md
    ├── 2026-07-09--arbeitsvertrag.md
    └── 2026-07-10--telefonieren-mit-kunden.md
```

---

## Restoring a Lesson

1. Download the Markdown file from GitHub.
2. Open the administrator journal page.
3. Select **Upload Markdown**.
4. Review parsed metadata.
5. Review vocabulary warnings.
6. Review the rendered preview.
7. Save the lesson as private.
8. Publish it after verification.

---

## GitHub Pages Compatibility

Exported files use standard Markdown and YAML front matter.

They can be stored in:

* GitHub repositories
* GitHub Pages projects
* Jekyll projects
* Other static-site generators

Application publication and GitHub Pages publication remain separate operations.

The application does not currently synchronize directly with GitHub.

No GitHub credentials or access tokens are stored in exported Markdown files.

---

# Privacy and Authorization

* Private journal entries are available only through JWT-protected endpoints.
* Upload, preview, export, create, edit, and delete operations require authentication.
* Public endpoints query published records only.
* Private and nonexistent public entries return the same `404` response.
* Public responses do not include raw Markdown.
* Public responses do not include administrator notes.
* Public responses do not include source filenames.
* Public responses do not include internal content hashes.
* Uploaded lessons remain private until explicitly published.
* Removing vocabulary relationships does not delete vocabulary.
* Deleting journal entries does not delete vocabulary.
* Uploaded filenames are sanitized.
* Server file paths are never returned.
* Markdown HTML is sanitized before frontend rendering.

---

# Import Security

The Markdown importer must:

* Use a safe YAML parser
* Reject arbitrary object deserialization
* Validate the file extension
* Validate the file size
* Require UTF-8 text
* Reject binary files
* Use only the uploaded filename basename
* Reject directory traversal attempts
* Accept only supported front-matter fields
* Ignore unknown administrative configuration fields
* Disable raw HTML
* Sanitize rendered HTML
* Reject dangerous URL protocols
* Require administrator authentication
* Save imported content as private by default

Front matter must never be allowed to modify:

* User roles
* Authentication settings
* JWT configuration
* Database configuration
* Environment variables
* Server file paths
* Administrator identity
* Application permissions

---

# Environment Configuration

Frontend API configuration remains managed through Vite environment files.

Development example:

```env
VITE_API_URL=http://127.0.0.1:5000
```

Production example when using an Nginx API proxy:

```env
VITE_API_URL=/api
```

Only sanitized example environment files should be committed.

Do not commit:

* Access tokens
* JWT secrets
* Database passwords
* Private hostnames
* Production credentials
* GitHub personal access tokens

---

# Local Development

Start the Flask backend using the existing project command.

Start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Create and apply migrations:

```bash
export FLASK_APP=run.py
flask db upgrade
```

Build the frontend:

```bash
npm run build
```

---

# Manual Verification Checklist

## Database and model

* [ ] Markdown columns exist in the database.
* [ ] `content_hash` is generated.
* [ ] Excerpts are generated when omitted.
* [ ] Categories are detected when omitted.
* [ ] Explicit excerpts are preserved.
* [ ] Explicit category lists are preserved.
* [ ] An intentionally empty category list is preserved.
* [ ] Existing vocabulary relationships continue working.

## Markdown preview

* [ ] Administrator can enter Markdown.
* [ ] Preview updates after a short debounce.
* [ ] Preview matches the public rendering.
* [ ] Headings render correctly.
* [ ] Lists render correctly.
* [ ] Tables render correctly.
* [ ] Links render correctly.
* [ ] Code blocks render correctly.
* [ ] Unsafe HTML is removed.
* [ ] Script tags are removed.
* [ ] Dangerous URLs are rejected.

## Lesson creation

* [ ] Administrator can create a private lesson.
* [ ] A lesson requires a title.
* [ ] A lesson requires a valid date.
* [ ] A published lesson requires Markdown content.
* [ ] A slug is generated when omitted.
* [ ] A custom slug can be supplied.
* [ ] Duplicate slugs return a conflict response.
* [ ] Vocabulary can be attached.
* [ ] Administrator notes remain private.

## Lesson editing

* [ ] Edit retrieves the administrator detail endpoint.
* [ ] Markdown is loaded into the editor.
* [ ] Existing vocabulary is loaded.
* [ ] Preview is loaded.
* [ ] Markdown changes regenerate metadata when appropriate.
* [ ] Custom metadata overrides automatic values.
* [ ] Published lessons update publicly after saving.

## Import

* [ ] Administrator can upload a `.md` file.
* [ ] Administrator can upload a `.markdown` file.
* [ ] YAML front matter is parsed.
* [ ] Plain AI-generated Markdown can be parsed.
* [ ] Title can be detected from the first heading.
* [ ] Date can be detected from a supported filename.
* [ ] Uploaded Markdown fills the editor.
* [ ] Uploaded Markdown produces a preview.
* [ ] Imported content remains private.
* [ ] Invalid UTF-8 files are rejected.
* [ ] Oversized files are rejected.
* [ ] Unsupported file extensions are rejected.
* [ ] Missing vocabulary references produce warnings.

## Export

* [ ] Administrator can download a saved lesson.
* [ ] Exported filename follows the standard format.
* [ ] Exported file contains YAML front matter.
* [ ] Exported file contains the full Markdown body.
* [ ] Exported file contains vocabulary references.
* [ ] Exported file excludes administrator notes.
* [ ] Exported file excludes internal hashes.
* [ ] Exported file can be re-imported.

## Publication

* [ ] Private lessons appear in the administrator list.
* [ ] Private lessons do not appear publicly.
* [ ] Administrator can publish a lesson.
* [ ] Published lessons appear in the public journal.
* [ ] Public detail pages display rendered HTML.
* [ ] Public responses do not contain raw Markdown.
* [ ] Administrator can make a lesson private.
* [ ] Unpublished lessons disappear from public pages.
* [ ] Private public URLs return `404`.

## Filtering and navigation

* [ ] Public search works with Markdown content.
* [ ] Administrator search works with Markdown content.
* [ ] Year filtering works.
* [ ] Month filtering works.
* [ ] Course-week filtering works.
* [ ] Status filtering works.
* [ ] Sorting works.
* [ ] Pagination works.
* [ ] Practice-category badges display correctly.
* [ ] Vocabulary previews display correctly.
* [ ] Public routes work after browser refresh.

## Existing functionality

* [ ] Vocabulary pages continue working.
* [ ] Story pages continue working.
* [ ] Removing a journal vocabulary relationship does not delete the word.
* [ ] Deleting a journal entry does not delete linked words.
* [ ] Story vocabulary relationships remain unchanged.

---

# Security Notes

Do not publish:

* Student personal information
* Teacher personal information without permission
* Private BAMF documents
* Internal school links
* Credentials
* Access tokens
* Copyrighted textbook pages
* Confidential course material
* Private classroom communications

Do not commit real environment files containing secrets.

Do not include private data in Markdown files stored in public GitHub repositories.

Review every imported or AI-generated lesson before publication.

---

# Suggested Future Improvements

* Bulk Markdown export as a ZIP archive
* Bulk Markdown import
* Export manifest files
* GitHub API synchronization
* Version history
* Markdown revision comparison
* Automatic draft saving
* Restore previous versions
* Previous and next lesson navigation
* Generated table of contents
* Heading anchor links
* Managed image uploads
* PDF export
* Weekly learning summaries
* Progress statistics
* Audio pronunciation support
* Journal tags
* Spaced repetition using linked vocabulary
* Scheduled publishing
* SEO metadata
* Automated backend tests
* Automated frontend tests
* Import/export round-trip tests

---

# Final Behavior Summary

## Administrator

An authenticated administrator can:

* Create a lesson
* Write Markdown manually
* Paste AI-generated Markdown
* Upload a Markdown file
* Preview sanitized rendered output
* Edit lesson metadata
* Use automatic or manual excerpts
* Use automatic or manual categories
* Link existing vocabulary
* Remove vocabulary relationships
* Save lessons privately
* Publish lessons
* Unpublish lessons
* Download lessons as Markdown
* Store exported files in GitHub
* Re-import exported Markdown files
* Delete lessons

## Public user

A public user can:

* Browse published lessons
* Search published lessons
* Filter lessons
* View excerpts
* View category badges
* View linked vocabulary
* Open a lesson
* Read sanitized rendered content

A public user cannot:

* View raw Markdown
* Upload Markdown files
* Download administrative backup files
* Edit lessons
* View private lessons
* View administrator notes
* View content hashes
* View source filenames
* Change publication status
