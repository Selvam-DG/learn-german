import {
  useCallback,
  useEffect,
  useState,
} from "react";

import { Link } from "react-router-dom";

import { listCourseJournal } from "../api";


const inputCls = `
  w-full bg-navy border border-gold-border rounded-xl px-4 py-3
  text-cream font-body text-sm outline-none
  focus:border-gold focus:ring-1 focus:ring-gold/30
  transition-all placeholder:text-cream/25
`;


const selectCls = `
  w-full bg-navy border border-gold-border rounded-xl px-4 py-3
  text-cream font-body text-sm outline-none cursor-pointer
  focus:border-gold focus:ring-1 focus:ring-gold/30 transition-all
`;


const secondaryBtn = `
  inline-flex items-center justify-center rounded-xl px-4 py-2.5
  border border-gold-border text-cream/75 bg-gold/5
  font-body text-sm hover:border-gold/60 hover:text-cream
  hover:bg-gold/10 disabled:opacity-40 disabled:cursor-not-allowed
  transition-all cursor-pointer
`;


const PRACTICE_FIELDS = [
  ["grammar", "Grammar"],
  ["speaking_practice", "Speaking"],
  ["reading_practice", "Reading"],
  ["listening_practice", "Listening"],
  ["writing_practice", "Writing"],
  ["homework", "Homework"],
];


function getPracticeLabels(entry) {
  const labels = PRACTICE_FIELDS
    .filter(([field]) => Boolean(entry[field]?.trim()))
    .map(([, label]) => label);

  if (
    entry.vocabulary_notes?.trim() ||
    entry.vocab_items?.length > 0
  ) {
    labels.push("Vocabulary");
  }

  return labels;
}


function createSummary(entry) {
  const content =
    entry.topics ||
    entry.reflection ||
    entry.grammar ||
    entry.speaking_practice ||
    entry.reading_practice ||
    "";

  if (content.length <= 220) {
    return content;
  }

  return `${content.slice(0, 220).trim()}…`;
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
      setError(
        err.message || "Could not load course journal.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    search,
    courseWeek,
    year,
    month,
  ]);


  useEffect(() => {
    loadJournal();
  }, [loadJournal]);


  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 300);

    return () => clearTimeout(timer);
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
    <div className="pt-16 min-h-screen bg-navy">
      <section className="relative overflow-hidden border-b border-gold-border">
        <div className="absolute inset-0 bg-radial-gold pointer-events-none" />

        <div className="relative max-w-6xl mx-auto px-6 py-20 text-center">
          <p className="text-gold font-body text-xs uppercase tracking-[0.22em] mb-4">
            My learning journey
          </p>

          <h1 className="font-display font-black text-cream text-4xl md:text-6xl">
            Berufssprache B2
            <span className="block text-gold mt-2">
              Course Journal
            </span>
          </h1>

          <p className="max-w-2xl mx-auto text-cream/50 font-body leading-8 mt-6 text-lg">
            A continuous record of course topics, vocabulary,
            grammar, homework, and speaking, reading, listening,
            and writing practice.
          </p>

          <div className="mt-8 inline-flex items-center gap-2 border border-gold-border bg-gold/5 rounded-full px-4 py-2 text-cream/55 font-body text-sm">
            <span className="text-gold font-bold">
              {pagination.total_items}
            </span>

            published lesson
            {pagination.total_items === 1 ? "" : "s"}
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <section className="border border-gold-border rounded-3xl p-5 md:p-6 bg-navy-light mb-10">
          <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-3">
            <input
              className={`${inputCls} md:col-span-2`}
              value={searchInput}
              placeholder="Search lessons, grammar, homework..."
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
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
            className={`${secondaryBtn} mt-4`}
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </section>

        {error && (
          <div className="text-red-300 font-body text-sm border border-red-400/25 bg-red-500/10 rounded-xl px-4 py-3 mb-6">
            {error}
          </div>
        )}

        {loading && (
          <div className="text-center text-cream/35 font-body py-16">
            Loading course journal...
          </div>
        )}

        {!loading && entries.length === 0 && (
          <div className="border border-gold-border rounded-3xl bg-navy-light py-16 px-6 text-center">
            <div className="text-4xl mb-4">📖</div>

            <h2 className="font-display font-bold text-cream text-2xl">
              No published lessons found
            </h2>

            <p className="text-cream/40 font-body mt-2">
              There are no public journal entries matching
              the current filters.
            </p>
          </div>
        )}

        {!loading && entries.length > 0 && (
          <div className="relative">
            <div className="hidden md:block absolute top-0 bottom-0 left-[95px] w-px bg-gold-border" />

            <div className="space-y-6">
              {entries.map((entry) => {
                const labels = getPracticeLabels(entry);
                const summary = createSummary(entry);

                return (
                  <article
                    key={entry.id}
                    className="relative md:grid md:grid-cols-[165px_1fr] gap-6"
                  >
                    <div className="relative mb-3 md:mb-0">
                      <div className="text-gold font-display font-bold">
                        {entry.lesson_date}
                      </div>

                      {entry.course_week && (
                        <div className="text-cream/35 font-body text-sm mt-1">
                          Course week {entry.course_week}
                        </div>
                      )}

                      <div className="hidden md:block absolute top-2 left-[89px] w-3 h-3 rounded-full bg-gold border-4 border-navy box-content" />
                    </div>

                    <Link
                      to={`/course-journal/${entry.slug}`}
                      className="
                        block border border-gold-border rounded-3xl
                        bg-navy-light p-5 md:p-7 no-underline
                        hover:border-gold/50 hover:-translate-y-1
                        transition-all duration-200
                      "
                    >
                      <h2 className="font-display font-bold text-cream text-2xl mb-3">
                        {entry.title}
                      </h2>

                      {summary && (
                        <p className="text-cream/55 font-body leading-7 mb-5">
                          {summary}
                        </p>
                      )}

                      {labels.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-5">
                          {labels.map((label) => (
                            <span
                              key={label}
                              className="text-xs text-gold/80 border border-gold-border bg-gold/5 rounded-full px-2.5 py-1"
                            >
                              {label}
                            </span>
                          ))}
                        </div>
                      )}

                      {entry.vocab_items?.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-5">
                          {entry.vocab_items
                            .slice(0, 6)
                            .map((vocab) => (
                              <span
                                key={vocab.id}
                                className="text-xs text-cream/55 border border-white/10 rounded-full px-2.5 py-1"
                              >
                                {vocab.article
                                  ? `${vocab.article} `
                                  : ""}

                                {vocab.german_word}
                              </span>
                            ))}

                          {entry.vocab_items.length > 6 && (
                            <span className="text-xs text-cream/30 px-2.5 py-1">
                              +{entry.vocab_items.length - 6} more
                            </span>
                          )}
                        </div>
                      )}

                      <span className="text-gold font-body text-sm">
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
          <div className="flex justify-center items-center gap-4 mt-10">
            <button
              type="button"
              className={secondaryBtn}
              disabled={!pagination.has_previous}
              onClick={() =>
                setPage((current) =>
                  Math.max(1, current - 1),
                )
              }
            >
              Previous
            </button>

            <span className="text-cream/45 font-body text-sm">
              Page {pagination.page} of{" "}
              {pagination.total_pages}
            </span>

            <button
              type="button"
              className={secondaryBtn}
              disabled={!pagination.has_next}
              onClick={() =>
                setPage((current) => current + 1)
              }
            >
              Next
            </button>
          </div>
        )}
      </main>
    </div>
  );
}

