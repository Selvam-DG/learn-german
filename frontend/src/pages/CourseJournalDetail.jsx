import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { courseJournalDetail } from "../api";

export default function CourseJournalDetail() {
  const { slug } = useParams();

  const [entry, setEntry] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadEntry() {
      setLoading(true);
      setError("");

      try {
        const data = await courseJournalDetail(slug);

        if (active) {
          setEntry(data.entry || data);
        }
      } catch (err) {
        if (active) {
          setError(
            err.status === 404
              ? "This journal lesson was not found."
              : err.message || "Could not load the journal lesson.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadEntry();

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-navy pt-16 text-cream">
        <p className="font-body text-cream-muted">
          Loading journal lesson...
        </p>
      </div>
    );
  }

  if (error || !entry) {
    return (
      <div className="min-h-screen bg-navy pt-16 text-cream">
        <div className="mx-auto max-w-3xl px-6 py-20 text-center">
          <div className="mb-5 text-5xl">📕</div>

          <h1 className="font-display text-3xl font-bold text-cream">
            Journal lesson unavailable
          </h1>

          <p className="mt-3 font-body text-cream-muted">
            {error}
          </p>

          <Link
            to="/course-journal"
            className="btn-outline mt-8 no-underline"
          >
            ← Back to course journal
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-navy pt-16 text-cream">
      <header className="border-b border-gold-border bg-navy">
        <div className="mx-auto max-w-5xl px-6 py-14">
          <Link
            to="/course-journal"
            className="font-body text-sm text-gold no-underline hover:text-gold-light"
          >
            ← Back to course journal
          </Link>

          <div className="mb-4 mt-8 flex flex-wrap items-center gap-3">
            <span className="font-body text-xs uppercase tracking-[0.18em] text-gold">
              {entry.lesson_date}
            </span>

            {entry.course_week && (
              <span className="rounded-full border border-gold-border bg-gold/5 px-3 py-1 text-xs text-cream-muted">
                Course week {entry.course_week}
              </span>
            )}
          </div>

          <h1 className="font-display text-4xl font-black leading-tight text-cream md:text-6xl">
            {entry.title}
          </h1>

          {entry.excerpt && (
            <p className="mt-5 max-w-3xl font-body text-lg leading-8 text-cream-muted">
              {entry.excerpt}
            </p>
          )}

          {entry.updated_at && (
            <p className="mt-5 font-body text-sm text-cream-faint">
              Last updated{" "}
              {new Date(entry.updated_at).toLocaleDateString()}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-12">
        <section className="theme-card-shadow rounded-3xl border border-gold-border bg-navy-light p-5 md:p-8">
          <article
            className="journal-markdown"
            dangerouslySetInnerHTML={{
              __html: entry.rendered_html || "",
            }}
          />
        </section>

        {entry.vocab_items?.length > 0 && (
          <section className="theme-card-shadow mt-8 rounded-2xl border border-gold-border bg-navy-light p-5 md:p-7">
            <h2 className="mb-5 font-display text-xl font-bold text-cream md:text-2xl">
              Vocabulary from this lesson
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              {entry.vocab_items.map((vocab) => (
                <div
                  key={vocab.id}
                  className="rounded-xl border border-gold-border bg-navy-card p-4"
                >
                  <div className="font-display text-lg font-bold text-cream">
                    {vocab.article && (
                      <span className="mr-1 text-gold">
                        {vocab.article}
                      </span>
                    )}

                    {vocab.german_word}
                  </div>

                  <div className="mt-1 font-body text-cream-muted">
                    {vocab.english_word}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {vocab.parts_of_speech && (
                      <span className="rounded-full border border-gold-border bg-gold/5 px-2 py-0.5 text-xs text-gold">
                        {vocab.parts_of_speech}
                      </span>
                    )}

                    {vocab.plural && (
                      <span className="text-xs text-cream-muted">
                        Plural: {vocab.plural}
                      </span>
                    )}
                  </div>

                  {vocab.phrases && (
                    <p className="mt-3 border-l-4 border-gold bg-gold/5 px-3 py-2 font-body text-sm italic leading-6 text-cream-muted">
                      {vocab.phrases}
                    </p>
                  )}

                  {Array.isArray(vocab.synonyms) &&
                    vocab.synonyms.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {vocab.synonyms.map((synonym, index) => (
                          <span
                            key={`${synonym}-${index}`}
                            className="rounded-full border border-gold-border bg-gold/5 px-2.5 py-1 text-xs text-cream-muted"
                          >
                            {synonym}
                          </span>
                        ))}
                      </div>
                    )}

                  {vocab.notes && (
                    <p className="mt-3 whitespace-pre-wrap font-body text-sm leading-6 text-cream-faint">
                      {vocab.notes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-10">
          <Link
            to="/course-journal"
            className="btn-outline no-underline"
          >
            ← All journal lessons
          </Link>
        </div>
      </main>
    </div>
  );
}