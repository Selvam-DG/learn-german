import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listCourseJournal } from "../api";

const inputCls = `
  theme-input
  w-full rounded-xl
  border border-gold-border
  bg-input-bg
  px-4 py-3
  font-body text-sm text-cream
  outline-none
  focus:border-gold
  focus:ring-2 focus:ring-gold/15
`;

const selectCls = `
  w-full cursor-pointer rounded-xl
  border border-gold-border
  bg-input-bg
  px-4 py-3
  font-body text-sm text-cream
  outline-none
  focus:border-gold
  focus:ring-2 focus:ring-gold/15
`;

const PRACTICE_LABELS = {
  grammar: "Grammar",
  speaking: "Speaking",
  reading: "Reading",
  listening: "Listening",
  writing: "Writing",
  homework: "Homework",
  vocabulary: "Vocabulary",
};

function getPracticeLabels(entry) {
  return (entry.practice_categories || [])
    .map((category) => PRACTICE_LABELS[category])
    .filter(Boolean);
}

export default function CourseJournal() {
  const [entries, setEntries] = useState([]);

  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total_items: 0,
    total_pages: 0,
    has_next: false,
    has_previous: false,
  });

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [courseWeek, setCourseWeek] = useState("");
  const [year, setYear] = useState("");
  const [month, setMonth] = useState("");

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadJournal = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await listCourseJournal({
        page,
        per_page: 10,
        search,
        course_week: courseWeek || undefined,
        year: year || undefined,
        month: month || undefined,
      });

      setEntries(data.items || []);

      setPagination(
        data.pagination || {
          page: 1,
          per_page: 10,
          total_items: 0,
          total_pages: 0,
          has_next: false,
          has_previous: false,
        },
      );
    } catch (err) {
      setError(err.message || "Could not load course journal.");
    } finally {
      setLoading(false);
    }
  }, [page, search, courseWeek, year, month]);

  useEffect(() => {
    loadJournal();
  }, [loadJournal]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setCourseWeek("");
    setYear("");
    setMonth("");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-navy pt-16 text-cream">
      <section className="relative overflow-hidden border-b border-gold-border bg-navy">
        <div className="pointer-events-none absolute inset-0 bg-radial-gold" />

        <div className="relative mx-auto max-w-6xl px-6 py-20 text-center">
          <p className="mb-4 font-body text-xs font-semibold uppercase tracking-[0.22em] text-gold">
            My learning journey
          </p>

          <h1 className="font-display text-4xl font-black text-cream md:text-6xl">
            Berufssprache B2
            <span className="theme-accent-text mt-2 block">
              Course Journal
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl font-body text-lg leading-8 text-cream-muted">
            A continuous record of course topics, vocabulary, grammar, homework,
            and speaking, reading, listening, and writing practice.
          </p>

          <div className="mt-8 inline-flex items-center gap-2 rounded-full border border-gold-border bg-gold/5 px-4 py-2 font-body text-sm text-cream-muted">
            <span className="font-bold text-gold">
              {pagination.total_items}
            </span>
            published lesson
            {pagination.total_items === 1 ? "" : "s"}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl px-6 py-12">
        <section className="theme-card-shadow mb-10 rounded-3xl border border-gold-border bg-navy-light p-5 md:p-6">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <input
              className={`${inputCls} md:col-span-2`}
              value={searchInput}
              placeholder="Search lesson Markdown content..."
              onChange={(event) => setSearchInput(event.target.value)}
            />

            <input
              type="number"
              min="1"
              className={inputCls}
              value={courseWeek}
              placeholder="Course week"
              onChange={(event) => {
                setCourseWeek(event.target.value);
                setPage(1);
              }}
            />

            <input
              type="number"
              min="2000"
              max="2100"
              className={inputCls}
              value={year}
              placeholder="Year"
              onChange={(event) => {
                setYear(event.target.value);
                setPage(1);
              }}
            />

            <select
              className={selectCls}
              value={month}
              onChange={(event) => {
                setMonth(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All months</option>
              <option value="1">January</option>
              <option value="2">February</option>
              <option value="3">March</option>
              <option value="4">April</option>
              <option value="5">May</option>
              <option value="6">June</option>
              <option value="7">July</option>
              <option value="8">August</option>
              <option value="9">September</option>
              <option value="10">October</option>
              <option value="11">November</option>
              <option value="12">December</option>
            </select>
          </div>

          <button
            type="button"
            className="btn-outline mt-4"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </section>

        {error && (
          <div className="mb-6 rounded-xl border border-[var(--theme-danger-border)] bg-[var(--theme-danger-bg)] px-4 py-3 font-body text-sm text-[var(--theme-danger-text)]">
            {error}
          </div>
        )}

        {loading && (
          <div className="py-16 text-center font-body text-cream-muted">
            Loading course journal...
          </div>
        )}

        {!loading && entries.length === 0 && (
          <div className="theme-card-shadow rounded-3xl border border-gold-border bg-navy-light px-6 py-16 text-center">
            <div className="mb-4 text-4xl">📖</div>

            <h2 className="font-display text-2xl font-bold text-cream">
              No published lessons found
            </h2>

            <p className="mt-2 font-body text-cream-muted">
              There are no public journal entries matching the current filters.
            </p>
          </div>
        )}

        {!loading && entries.length > 0 && (
          <div className="relative">
            <div className="absolute bottom-0 left-[95px] top-0 hidden w-px bg-gold-border md:block" />

            <div className="space-y-6">
              {entries.map((entry) => {
                const labels = getPracticeLabels(entry);
                const summary = entry.excerpt || "";

                return (
                  <article
                    key={entry.id}
                    className="relative gap-6 md:grid md:grid-cols-[165px_1fr]"
                  >
                    <div className="relative mb-3 md:mb-0">
                      <div className="font-display font-bold text-gold">
                        {entry.lesson_date}
                      </div>

                      {entry.course_week && (
                        <div className="mt-1 font-body text-sm text-cream-muted">
                          Course week {entry.course_week}
                        </div>
                      )}

                      <div className="absolute left-[89px] top-2 hidden h-3 w-3 rounded-full border-4 border-navy bg-gold box-content md:block" />
                    </div>

                    <Link
                      to={`/course-journal/${entry.slug}`}
                      className="
                        theme-card-shadow block
                        rounded-3xl border border-gold-border
                        bg-navy-light p-5 no-underline
                        transition-all duration-200
                        hover:-translate-y-1
                        hover:border-gold/60
                        hover:bg-gold/5
                        md:p-7
                      "
                    >
                      <h2 className="mb-3 font-display text-2xl font-bold text-cream">
                        {entry.title}
                      </h2>

                      {summary && (
                        <p className="mb-5 font-body leading-7 text-cream-muted">
                          {summary}
                        </p>
                      )}

                      {labels.length > 0 && (
                        <div className="mb-5 flex flex-wrap gap-2">
                          {labels.map((label) => (
                            <span
                              key={label}
                              className="rounded-full border border-gold-border bg-gold/5 px-2.5 py-1 text-xs text-gold"
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      )}

                      {entry.vocab_items?.length > 0 && (
                        <div className="mb-5 flex flex-wrap gap-2">
                          {entry.vocab_items.slice(0, 6).map((vocab) => (
                            <span
                              key={vocab.id}
                              className="rounded-full border border-gold-border bg-navy-card px-2.5 py-1 text-xs text-cream-muted"
                            >
                              {vocab.article ? `${vocab.article} ` : ""}
                              {vocab.german_word}
                            </span>
                          ))}

                          {entry.vocab_items.length > 6 && (
                            <span className="px-2.5 py-1 text-xs text-cream-faint">
                              +{entry.vocab_items.length - 6} more
                            </span>
                          )}
                        </div>
                      )}

                      <span className="font-body text-sm font-semibold text-gold">
                        Read lesson →
                      </span>
                    </Link>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {pagination.total_pages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-4">
            <button
              type="button"
              className="btn-outline"
              disabled={!pagination.has_previous}
              onClick={() =>
                setPage((current) => Math.max(1, current - 1))
              }
            >
              Previous
            </button>

            <span className="font-body text-sm text-cream-muted">
              Page {pagination.page} of {pagination.total_pages}
            </span>

            <button
              type="button"
              className="btn-outline"
              disabled={!pagination.has_next}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  );
}