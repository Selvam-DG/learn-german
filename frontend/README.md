# German–English Learning Frontend

A React and TailwindCSS frontend for vocabulary learning, German story typing practice, and the Berufssprache B2 course journal.

## Features

### Public Features

* Homepage
* German–English vocabulary search
* Alphabetical vocabulary browsing
* Random vocabulary practice
* Daily vocabulary practice
* German story reading
* Ten-minute story typing practice
* Typing accuracy display
* Public Berufssprache B2 journal
* Journal search and filters
* Public journal lesson details
* Linked vocabulary displays

### Administrator Features

* JWT login
* Automatic access-token refresh
* Protected routes
* Vocabulary management
* Story management
* Story vocabulary linking
* Journal management
* Journal vocabulary linking
* Private and published journal states
* Journal preview
* Journal search, filters, sorting, and pagination
* Administrator dashboard counts

---

## Technology Stack

| Layer                 | Technology   |
| --------------------- | ------------ |
| UI framework          | React        |
| Build tool            | Vite         |
| Routing               | React Router |
| Styling               | TailwindCSS  |
| HTTP client           | Fetch API    |
| Production web server | Nginx        |
| Deployment            | Docker       |

---

## Project Structure

```text
frontend/
├── src/
│   ├── api/
│   │   ├── auth.js
│   │   ├── client.js
│   │   ├── course-journal.js
│   │   ├── stories.js
│   │   └── vocab.js
│   ├── pages/
│   │   ├── Admin.jsx
│   │   ├── AdminCourseJournal.jsx
│   │   ├── AdminStories.jsx
│   │   ├── CourseJournal.jsx
│   │   ├── CourseJournalDetail.jsx
│   │   ├── Home.jsx
│   │   ├── Learn.jsx
│   │   ├── Login.jsx
│   │   ├── Stories.jsx
│   │   └── Vocabulary.jsx
│   ├── api.js
│   ├── App.jsx
│   └── main.jsx
├── public/
├── nginx.conf
├── Dockerfile
├── package.json
└── README.md
```

---

## API Organization

The frontend API implementation is separated by feature:

```text
src/api/client.js
src/api/auth.js
src/api/vocab.js
src/api/stories.js
src/api/course-journal.js
```

`src/api.js` is a central export file:

```javascript
export * from "./api/client";
export * from "./api/auth";
export * from "./api/vocab";
export * from "./api/stories";
export * from "./api/course-journal";
```

Existing components can continue importing from:

```javascript
import {
  adminListStories,
  listCourseJournal,
  isLoggedIn,
} from "../api";
```

---

## Application Routes

### Public routes

```text
/
 /vocabulary
 /learn
 /stories
 /course-journal
 /course-journal/:slug
 /login
```

### Protected administrator routes

```text
/admin
/admin/stories
/admin/course-journal
```

Protected routes use the existing `RequireAuth` component.

---

## Authentication

1. Administrator submits credentials to `/admin/login`.
2. Access and refresh tokens are saved in browser storage.
3. Protected requests send:

```http
Authorization: Bearer <access-token>
```

4. A `401` response triggers a refresh request through `/admin/refresh`.
5. If refresh fails, stored tokens are cleared and the user is redirected to `/login`.

Tokens must never be printed in logs or included in URLs.

---

## Main Pages

### Homepage

* Vocabulary search
* Navigation to vocabulary learning
* Navigation to stories
* Navigation to the B2 course journal
* Featured German words

### Vocabulary

* German-to-English search
* English-to-German search
* A–Z browsing
* Vocabulary details

### Learn

* Random vocabulary
* Daily vocabulary
* Part-of-speech filters
* Adjustable learning set size

### Stories

* Story list
* Story details
* Linked vocabulary
* Important learning points
* Ten-minute typing exercise
* Accuracy calculation

### Administrator dashboard

* Vocabulary statistics
* Story statistics
* Journal statistics
* Navigation to each management area

### Administrator stories

* Create, edit, and delete stories
* Search existing vocabulary
* Attach or remove vocabulary links
* Add vocabulary while editing a story

### Public course journal

* Published lessons only
* Timeline layout
* Search
* Year and month filters
* Course-week filter
* Pagination
* Practice-category labels
* Vocabulary previews

### Administrator course journal

* Create and edit lessons
* Save as private
* Save and publish
* Publish and unpublish
* Preview entries
* Delete entries
* Attach existing vocabulary
* Search, filter, sort, and paginate lessons

---

## Environment Variables

### Development

Create `frontend/.env.development`:

```env
VITE_API_URL=http://127.0.0.1:5000
```

### Production

When requests are proxied through Nginx:

```env
VITE_API_URL=/api
```

Restart Vite after changing environment files:

```bash
npm run dev
```

All `VITE_*` values are included in the public browser bundle. Do not use them for secrets.

Commit sanitized examples:

```text
.env.development.example
.env.production.example
```

Do not commit deployment credentials.

---

## API Proxy

In production, the frontend calls:

```text
/api/*
```

Nginx forwards those requests to the Flask backend.

This provides:

* No hardcoded server IP in the frontend bundle
* Same-origin production requests
* Reduced CORS configuration
* A stable API path

---

## React Router Support

Nginx must return `index.html` for frontend routes:

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

Without this fallback, directly opening routes such as:

```text
/course-journal/example-lesson
/admin/course-journal
```

may return an Nginx `404`.

---

## Local Development

Install dependencies:

```bash
npm install
```

Start Vite:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

---

## Production Deployment

The Dockerfile uses a multi-stage build:

1. Node builds the React application.
2. Nginx serves the generated `dist/` files.
3. Nginx proxies API requests to Flask.

The frontend production port is configured through Docker Compose.

---

## Design Decisions

* React Router for client-side navigation
* TailwindCSS for responsive styling
* Native Fetch API instead of an additional HTTP dependency
* Central API client with automatic token refresh
* Feature-specific API modules
* Simple React state without Redux
* Shared vocabulary records for stories and journals
* Private journal content never loaded from public endpoints

---

## Verification

Before committing frontend changes:

```bash
npm run build
```

Manually verify:

* Public navigation
* Vocabulary search and learning pages
* Story list and typing practice
* Administrator login
* Protected-route redirects
* Story administration
* Journal administration
* Private journal visibility
* Published journal list and details
* Mobile layouts
* Browser refresh on nested production routes

---

## Future Improvements

* React Testing Library tests
* Playwright end-to-end tests
* Accessible custom confirmation dialogs
* Unsaved-form navigation warnings
* Markdown journal export
* Weekly learning statistics
* Audio pronunciation
* Learner accounts
* Progress dashboard
* Improved mobile navigation

---

## License

MIT License
