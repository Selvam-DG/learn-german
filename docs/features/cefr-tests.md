# CEFR Level Test

**Branch:** `cefr-language-test`
**Status:** In development — models + core API implemented, content seeding in progress
**Owner:** —

## 1. What this feature is

A self-assessment test that lets any visitor (no login required) check their German
level against the CEFR scale (A1, A2, B1, B1+, B2, C1, C2). The user picks a level,
answers 20 questions pulled at random from that level's question bank, and gets an
instant score, pass/fail, and a list of grammar topics to review.

This is deliberately built as a **simple Postgres-backed feature first**. A future
phase (see [§6 Future work](#6-future-work)) will add a separate Neo4j + RAG service
for full exam-paper simulation; that is out of scope here and should not block this
feature from shipping.

### Why no user table

The test is meant for anyone evaluating their own knowledge — there's no need to
force account creation to use it. `TestAttempt` has no `user_id`; each attempt is
anonymous and self-contained. If we add accounts to the app later, this can be
extended with an optional `user_id` FK without breaking the anonymous path.

## 2. Data model

Four new tables, all anonymous/level-scoped (no dependency on a users table).

| Table                 | Purpose                                                              |
|------------------------|-----------------------------------------------------------------------|
| `practice_categories` | Topic tags for questions (e.g. `verbs`, `articles`, `prepositions`) |
| `test_questions`      | The question bank: level, type, text, options, correct answer       |
| `test_attempts`       | One row per test taken (level, score, pass/fail, timestamps)        |
| `test_answers`        | One row per question within an attempt (locks the question set, stores the user's answer + correctness) |

### Enums

```python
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
```

Both are wrapped as native Postgres `ENUM` types (`level_type`,
`question_type_enum`), following the same `create_type=False` pattern already used
for `pos_type` / `article_type` on `Vocab`. The Alembic migration creates the
Postgres enum types before the tables that reference them.

### Key design decisions

- **`is_active` soft-disable on `TestQuestion`** instead of hard delete, so a
  retired/corrected question doesn't break historical `TestAnswer` rows.
- **`TestAnswer` stub rows are created at test *start*, not at submit.** This locks
  in exactly which 20 questions belong to an attempt, so the submit endpoint can't
  be tricked into grading a different question set than what was actually served.
- **`to_public_dict()` vs `to_admin_dict()`** on `TestQuestion` — the public
  serializer used while a test is in progress never includes `correct_answer`;
  the admin serializer (CRUD screens, post-submit review) does.
- **Grading is a normalized text match** (trim + lowercase + collapse whitespace),
  not exact string equality, so `"Der"` / `"der "` / `"DER"` all count as correct
  for `fill_blank` answers.

## 3. Random question selection

`TestQuestion.get_random_set(level, limit=20, exclude_ids=None, type_weights=None)`

Rather than pure `ORDER BY RANDOM()`, selection is **stratified by question type**
using a weighted target mix, computed with the largest-remainder method so the
counts always sum exactly to `limit` (no silently-short tests on odd totals).

**Current (initial) weighting — flat across all levels:**

| Type       | Weight |
|------------|--------|
| mcq        | 50%    |
| true_false | 30%    |
| fill_blank | 20%    |

If a level's bank doesn't have enough questions of a given type to fill its quota,
the selector tops up with random questions of any type from that level rather than
returning a short test.

> This flat weighting is the **v1 implementation**. Per-level weighting (see
> [§6](#6-future-work)) is planned but intentionally deferred until the core
> flow is working end-to-end with real content.

## 4. API

All endpoints are anonymous — no auth required.

| Method | Path                        | Purpose                                                        |
|--------|-----------------------------|------------------------------------------------------------------|
| GET    | `/api/tests/levels`         | List levels with count of active questions per level             |
| POST   | `/api/tests/start`          | Body: `{ level }` → creates attempt, returns 20 shuffled questions (no answers) |
| POST   | `/api/tests/<id>/submit`    | Body: `{ answers: [{question_id, answer}] }` → score, pass/fail, per-question review, weak topics |
| DELETE | `/api/tests/<id>`           | Abandon an in-progress attempt (best-effort cleanup, called via `sendBeacon` on page leave) |

### Example: start a test

```http
POST /api/tests/start
{ "level": "A1" }
```

```json
{
  "attempt_id": 42,
  "level": "A1",
  "total_questions": 20,
  "questions": [
    {
      "id": 7,
      "level": "A1",
      "category": "verbs",
      "question_type": "mcq",
      "question_text": "Wähle die richtige Form: Ich ___ Student.",
      "options": ["ist", "bin", "sind", "bist"]
    }
  ]
}
```

### Example: submit a test

```json
{
  "attempt_id": 42,
  "level": "A1",
  "score_percent": 75.0,
  "correct_count": 15,
  "total_questions": 20,
  "passed": true,
  "topics_to_improve": ["prepositions", "negation"],
  "review": [ /* per-question correct answer + explanation */ ]
}
```

## 5. Frontend: discard-on-leave behavior

Implemented in `LevelTest.jsx`:

- **Tab close / refresh / URL bar navigation** → native `beforeunload` confirm
  dialog. Browsers do not allow custom wording here (Chrome/Firefox/Safari all
  ignore custom messages for security reasons) — this is a hard platform
  limitation, not a bug.
- **In-app navigation** (clicking to another route while a test is active) → the
  `useConfirmLeaveTest(isActive).guard()` hook shows a custom confirm message
  ("You have a test in progress... Leave anyway?"). Wire `guard()` into route
  links/nav while `LevelTest` is mounted with an active attempt.
- Confirming discard does **not** save partial progress — the abandoned attempt
  row is deleted server-side via `sendBeacon`, and restarting always calls
  `/start` fresh, producing a newly shuffled question set. Nothing is resumed.

## 6. Future work

Roughly in priority order:

1. **Per-level type weighting.** A1 should skew more MCQ-heavy (recognition
   tasks); higher levels should skew toward `fill_blank` (production tasks),
   matching how CEFR difficulty actually progresses. Implementation is a
   `LEVEL_TYPE_WEIGHTS` lookup table passed into the existing
   `type_weights` parameter on `get_random_set` — no schema or route
   restructuring needed, since the parameter already exists.

   Rough starting point to tune once we have usage data:

   | Level | mcq | true_false | fill_blank |
   |-------|-----|------------|------------|
   | A1    | 65% | 25%        | 10%        |
   | A2    | 55% | 25%        | 20%        |
   | B1    | 45% | 20%        | 35%        |
   | B1+   | 40% | 15%        | 45%        |
   | B2    | 35% | 15%        | 50%        |
   | C1    | 30% | 10%        | 60%        |
   | C2    | 25% | 10%        | 65%        |

2. **Admin CRUD screens** for `TestQuestion` / `PracticeCategory`, matching the
   existing `Vocab`/`Story`/`CourseJournalEntry` admin patterns.

3. **A2 → C2 content.** A1 seed set (149 questions) exists; remaining levels
   need to be authored/reviewed before their weighting can be meaningfully
   different (a skewed weight is meaningless if the bank for that level is
   thin — see the top-up fallback caveat in §3).

4. **Basic anti-abuse.** `TestAttempt.client_ref` (IP) already exists but is
   unused; add simple rate limiting (e.g. max N attempts per level per IP per
   day) before this is publicly linked from the main site.

5. **Stale attempt cleanup.** Scheduled job to delete `TestAttempt` rows where
   `is_completed = false` and `started_at` is older than ~2 hours (abandoned
   tests that never hit the `DELETE` endpoint, e.g. browser crash).

6. **Neo4j + RAG exam-paper feature (separate, larger effort).** A distinct
   service: store real exam papers + solutions per level in Neo4j, model topic
   dependencies as a graph (`(:Topic)-[:PREREQUISITE_OF]->(:Topic)`,
   `(:Question)-[:TESTS]->(:Topic)`), use `pgvector` (not Neo4j) for the RAG
   retrieval step, and an LLM to generate/evaluate free-form questions with
   topic-level error feedback. This is intentionally **not** part of this
   branch — it's a separate API to be merged into the frontend later, once this
   simpler feature has shipped and its usage data can inform the graph schema.

## 7. Setup (local dev)

```bash
# 1. Apply the migration (creates level_type / question_type_enum + the 4 tables)
flask db upgrade

# 2. Seed the A1 question bank
psql -U <user> -d <db> -f seeds/a1_german_test.sql

# 3. Register the blueprint (if not already wired in app factory)
#    app/__init__.py: app.register_blueprint(tests_bp)

# 4. Smoke test
curl -X POST http://localhost:5000/api/tests/start -H "Content-Type: application/json" -d '{"level":"A1"}'
```

## 8. Open questions

- Pass threshold is currently hardcoded at 60% in `submit_test()` — confirm this
  is the right bar per level, or whether it should vary (e.g. C1/C2 pass bar
  higher).
- Should `topics_to_improve` map to a specific recommendation (e.g. "review this
  vocab list" or "read this journal entry") once the vocab/journal tables can be
  cross-referenced by category? Not implemented yet — currently just returns
  category codes.