
import { useEffect, useMemo, useState,} from "react";
import { Link, useParams,} from "react-router-dom";
import { courseJournalDetail } from "../api";


function Section({ title, content }) {
  if (!content?.trim()) {
    return null;
  }

  return (
    <section className="border border-gold-border rounded-2xl bg-navy-light p-5 md:p-7">
      <h2 className="font-display font-bold text-cream text-xl md:text-2xl mb-4">
        {title}
      </h2>

      <div className="whitespace-pre-wrap text-cream/65 font-body leading-8">
        {content}
      </div>
    </section>
  );
}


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
              : err.message ||
                  "Could not load the journal lesson.",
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


  const sections = useMemo(() => {
    if (!entry) return [];

    return [
      ["Topics covered", entry.topics],
      ["Grammar", entry.grammar],
      ["Vocabulary notes", entry.vocabulary_notes],
      ["Speaking practice", entry.speaking_practice],
      ["Reading practice", entry.reading_practice],
      ["Listening practice", entry.listening_practice],
      ["Writing practice", entry.writing_practice],
      ["Homework", entry.homework],
      ["Reflection", entry.reflection],
      ["Areas to improve", entry.improvement_notes],
      ["Resources", entry.resources],
    ];
  }, [entry]);


  if (loading) {
    return (
      <div className="pt-16 min-h-screen bg-navy flex items-center justify-center">
        <p className="text-cream/40 font-body">
          Loading journal lesson...
        </p>
      </div>
    );
  }


  if (error || !entry) {
    return (
      <div className="pt-16 min-h-screen bg-navy">
        <div className="max-w-3xl mx-auto px-6 py-20 text-center">
          <div className="text-5xl mb-5">📕</div>

          <h1 className="font-display font-bold text-cream text-3xl">
            Journal lesson unavailable
          </h1>

          <p className="text-cream/45 font-body mt-3">
            {error}
          </p>

          <Link
            to="/course-journal"
            className="inline-flex mt-8 border border-gold-border bg-gold/5 text-gold rounded-xl px-5 py-3 no-underline hover:bg-gold/10"
          >
            ← Back to course journal
          </Link>
        </div>
      </div>
    );
  }


  return (
    <div className="pt-16 min-h-screen bg-navy">
      <header className="border-b border-gold-border">
        <div className="max-w-5xl mx-auto px-6 py-14">
          <Link
            to="/course-journal"
            className="text-gold/75 hover:text-gold font-body text-sm no-underline"
          >
            ← Back to course journal
          </Link>

          <div className="flex flex-wrap items-center gap-3 mt-8 mb-4">
            <span className="text-gold font-body text-xs uppercase tracking-[0.18em]">
              {entry.lesson_date}
            </span>

            {entry.course_week && (
              <span className="text-cream/45 text-xs border border-gold-border rounded-full px-3 py-1">
                Course week {entry.course_week}
              </span>
            )}
          </div>

          <h1 className="font-display font-black text-cream text-4xl md:text-6xl leading-tight">
            {entry.title}
          </h1>

          {entry.updated_at && (
            <p className="text-cream/25 font-body text-sm mt-5">
              Last updated{" "}
              {new Date(entry.updated_at).toLocaleDateString()}
            </p>
          )}
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-12">
        <div className="space-y-6">
          {sections.map(([title, content]) => (
            <Section
              key={title}
              title={title}
              content={content}
            />
          ))}

          {entry.vocab_items?.length > 0 && (
            <section className="border border-gold-border rounded-2xl bg-navy-light p-5 md:p-7">
              <h2 className="font-display font-bold text-cream text-xl md:text-2xl mb-5">
                Vocabulary from this lesson
              </h2>

              <div className="grid sm:grid-cols-2 gap-3">
                {entry.vocab_items.map((vocab) => (
                  <div
                    key={vocab.id}
                    className="border border-gold-border rounded-xl bg-navy p-4"
                  >
                    <div className="font-display font-bold text-cream text-lg">
                      {vocab.article && (
                        <span className="text-gold mr-1">
                          {vocab.article}
                        </span>
                      )}

                      {vocab.german_word}
                    </div>

                    <div className="text-cream/55 font-body mt-1">
                      {vocab.english_word}
                    </div>

                    <div className="flex flex-wrap gap-2 mt-3">
                      {vocab.parts_of_speech && (
                        <span className="text-xs text-gold/75 border border-gold-border rounded-full px-2 py-0.5">
                          {vocab.parts_of_speech}
                        </span>
                      )}

                      {vocab.plural && (
                        <span className="text-xs text-cream/40">
                          Plural: {vocab.plural}
                        </span>
                      )}
                    </div>

                    {vocab.phrases && (
                      <p className="text-cream/40 font-body text-sm mt-3">
                        {vocab.phrases}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        <div className="mt-10">
          <Link
            to="/course-journal"
            className="inline-flex border border-gold-border bg-gold/5 text-gold rounded-xl px-5 py-3 no-underline hover:bg-gold/10"
          >
            ← All journal lessons
          </Link>
        </div>
      </main>
    </div>
  );
}

