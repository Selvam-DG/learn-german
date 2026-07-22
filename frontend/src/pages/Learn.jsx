import { useEffect, useState } from "react";
import { learnDaily, learnRandom } from "../api";

const POS = [
  "noun",
  "verb",
  "adj",
  "adv",
  "prep",
  "pron",
  "conj",
  "det",
  "interj",
];

const POS_STYLES = {
  noun: {
    color: "#D4AF37",
    lightColor: "#7C3AED",
  },
  verb: {
    color: "#7AB8F5",
    lightColor: "#2563EB",
  },
  adj: {
    color: "#A8D8A8",
    lightColor: "#15803D",
  },
  adv: {
    color: "#F5A87A",
    lightColor: "#C2410C",
  },
  prep: {
    color: "#C9A8F5",
    lightColor: "#7E22CE",
  },
  pron: {
    color: "#F5D87A",
    lightColor: "#A16207",
  },
  conj: {
    color: "#F5A8C9",
    lightColor: "#BE185D",
  },
  det: {
    color: "#A8F5F5",
    lightColor: "#0F766E",
  },
  interj: {
    color: "#F5A8A8",
    lightColor: "#B91C1C",
  },
};

function PosBadge({ pos }) {
  const style = POS_STYLES[pos] || POS_STYLES.noun;

  return (
    <span
      className="pos-badge inline-flex items-center rounded-full border px-2.5 py-1 font-body text-xs font-semibold uppercase tracking-widest"
      style={{
        "--pos-dark": style.color,
        "--pos-light": style.lightColor,
      }}
    >
      {pos || "unknown"}
    </span>
  );
}

function DetailBlock({ label, children }) {
  if (!children) {
    return null;
  }

  return (
    <div
      className="
        rounded-xl border border-gold-border
        bg-navy px-4 py-3
      "
    >
      <p
        className="
          mb-1.5 font-body text-xs
          uppercase tracking-[0.16em]
          text-gold
        "
      >
        {label}
      </p>

      <div
        className="
          font-body text-sm
          leading-6 text-cream-muted
        "
      >
        {children}
      </div>
    </div>
  );
}

function FlashCard({
  word,
  flipped,
  onFlip,
}) {
  const synonyms = Array.isArray(word.synonyms)
    ? word.synonyms
    : [];

  return (
    <div className="h-[380px] perspective-1000">
      <button
        type="button"
        onClick={onFlip}
        className="
          relative h-full w-full
          cursor-pointer bg-transparent
          text-left
        "
        style={{
          perspective: "1000px",
        }}
      >
        <div
          className="
            relative h-full w-full
            transition-transform duration-500
          "
          style={{
            transformStyle: "preserve-3d",
            transform: flipped
              ? "rotateY(180deg)"
              : "rotateY(0deg)",
          }}
        >
          <div
            className="
              theme-card-shadow
              absolute inset-0
              rounded-3xl border
              border-gold-border
              bg-navy-light p-6
              transition-colors
              hover:border-gold/60
            "
            style={{
              backfaceVisibility: "hidden",
            }}
          >
            <div className="flex h-full flex-col">
              <div className="mb-6 flex items-start justify-between gap-3">
                <PosBadge pos={word.parts_of_speech} />

                <span className="font-body text-xs text-cream-faint">
                  Click to flip
                </span>
              </div>

              <div className="flex flex-1 flex-col justify-center">
                {word.article && (
                  <div className="mb-3">
                    <span
                      className="
                        inline-flex rounded-full
                        border border-gold-border
                        bg-gold/10 px-4 py-1
                        font-body font-semibold
                        text-gold
                      "
                    >
                      {word.article}
                    </span>
                  </div>
                )}

                <h2
                  className="
                    mb-4 font-display
                    text-4xl font-black
                    leading-tight text-cream
                  "
                >
                  {word.german_word}
                </h2>

                {word.plural && (
                  <p className="font-body text-base text-cream-muted">
                    Plural available
                  </p>
                )}
              </div>

              <div
                className="
                  border-t border-gold-border
                  pt-4 font-body text-sm
                  text-cream-faint
                "
              >
                Think of the English meaning, then flip.
              </div>
            </div>
          </div>

          <div
            className="
              theme-card-shadow
              absolute inset-0
              rounded-3xl border
              border-gold-border
              bg-navy-light p-6
            "
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            <div className="h-full overflow-y-auto pr-1">
              <div className="mb-5 flex items-start justify-between gap-3">
                <div>
                  <p
                    className="
                      mb-1 font-body text-xs
                      uppercase tracking-[0.18em]
                      text-gold
                    "
                  >
                    Translation
                  </p>

                  <h3
                    className="
                      font-display text-3xl
                      font-bold leading-tight
                      text-cream
                    "
                  >
                    {word.english_word}
                  </h3>
                </div>

                <span className="font-body text-xs text-cream-faint">
                  Click to return
                </span>
              </div>

              <div className="grid gap-3">
                <DetailBlock label="German">
                  <div className="text-lg">
                    {word.article
                      ? `${word.article} `
                      : ""}

                    <span className="font-semibold text-cream">
                      {word.german_word}
                    </span>
                  </div>
                </DetailBlock>

                <DetailBlock label="Part of speech">
                  <PosBadge pos={word.parts_of_speech} />
                </DetailBlock>

                {word.plural && (
                  <DetailBlock label="Plural">
                    <span className="text-cream">
                      {word.plural}
                    </span>
                  </DetailBlock>
                )}

                {word.phrases && (
                  <DetailBlock label="Example phrase">
                    <div
                      className="
                        rounded-r-xl border-l-4
                        border-gold bg-gold/5
                        px-4 py-2 italic
                      "
                    >
                      {word.phrases}
                    </div>
                  </DetailBlock>
                )}

                <DetailBlock label="Synonyms">
                  {synonyms.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {synonyms.map((synonym, index) => (
                        <span
                          key={`${synonym}-${index}`}
                          className="
                            rounded-full border
                            border-gold-border
                            bg-gold/5 px-3 py-1
                            text-cream-muted
                          "
                        >
                          {synonym}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-cream-faint">
                      No synonyms added yet.
                    </span>
                  )}
                </DetailBlock>

                <DetailBlock label="Notes">
                  {word.notes ? (
                    <div className="whitespace-pre-wrap">
                      {word.notes}
                    </div>
                  ) : (
                    <span className="text-cream-faint">
                      No notes added yet.
                    </span>
                  )}
                </DetailBlock>
              </div>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
}

export default function Learn() {
  const [mode, setMode] = useState("daily");
  const [pos, setPos] = useState("");
  const [count, setCount] = useState(10);

  const [items, setItems] = useState([]);
  const [dateStr, setDateStr] = useState("");
  const [loading, setLoading] = useState(false);
  const [flipped, setFlipped] = useState({});
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    setFlipped({});

    try {
      if (mode === "daily") {
        const data = await learnDaily({
          pos,
          n: count,
        });

        setItems(data.items || []);
        setDateStr(data.date || "");
      } else {
        const data = await learnRandom({
          pos,
          limit: count,
        });

        setItems(Array.isArray(data) ? data : []);
        setDateStr("");
      }
    } catch {
      setItems([]);
      setError(
        "Could not load practice words. Is the backend running?",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [mode, pos, count]);

  function toggleFlip(id) {
    setFlipped((current) => ({
      ...current,
      [id]: !current[id],
    }));
  }

  function resetCards() {
    setFlipped({});
  }

  const revealedCount = Object.values(flipped)
    .filter(Boolean)
    .length;

  const selectCls = `
    w-full sm:w-auto
    cursor-pointer rounded-xl
    border border-gold-border
    bg-input-bg
    px-4 py-3
    font-body text-sm text-cream
    outline-none
    focus:border-gold
    focus:ring-2 focus:ring-gold/15
  `;

  return (
    <div className="min-h-screen bg-navy pt-16 text-cream">
      <section
        className="
          border-b border-gold-border
          bg-navy-light
        "
      >
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p
                className="
                  mb-2 font-body text-xs
                  uppercase tracking-[0.2em]
                  text-gold
                "
              >
                Flashcard Practice
              </p>

              <h1
                className="
                  font-display text-4xl
                  font-black text-cream
                  md:text-5xl
                "
              >
                Practice
              </h1>

              <p
                className="
                  mt-3 max-w-2xl
                  font-body text-base
                  leading-7 text-cream-muted
                "
              >
                Flip each card to check translation,
                grammar, examples, synonyms, and notes.
              </p>
            </div>

            <div
              className="
                theme-card-shadow
                min-w-[220px] rounded-2xl
                border border-gold-border
                bg-navy-card px-5 py-4
              "
            >
              <p
                className="
                  mb-1 font-body text-xs
                  uppercase tracking-[0.14em]
                  text-cream-faint
                "
              >
                Progress
              </p>

              <div className="font-display text-3xl text-cream">
                {revealedCount}

                <span className="font-body text-base text-cream-faint">
                  {" "}
                  / {items.length}
                </span>
              </div>
            </div>
          </div>

          <div
            className="
              theme-card-shadow
              rounded-2xl border
              border-gold-border
              bg-navy-card p-4
            "
          >
            <div className="flex flex-wrap items-center gap-3">
              <select
                className={selectCls}
                value={mode}
                onChange={(event) =>
                  setMode(event.target.value)
                }
              >
                <option value="daily">
                  Words for the day
                </option>

                <option value="random">
                  Random practice
                </option>
              </select>

              <select
                className={selectCls}
                value={pos}
                onChange={(event) =>
                  setPos(event.target.value)
                }
              >
                <option value="">
                  All parts of speech
                </option>

                {POS.map((value) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {value}
                  </option>
                ))}
              </select>

              <select
                className={selectCls}
                value={count}
                onChange={(event) =>
                  setCount(Number(event.target.value))
                }
              >
                {[5, 10, 20].map((value) => (
                  <option
                    key={value}
                    value={value}
                  >
                    {value} words
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={load}
                className="btn-outline sm:ml-auto"
              >
                ↺ Refresh
              </button>

              <button
                type="button"
                onClick={resetCards}
                className="btn-neutral"
              >
                Reset flips
              </button>
            </div>
          </div>

          {dateStr && (
            <p className="mt-4 font-body text-sm italic text-cream-muted">
              Daily set: {dateStr}
            </p>
          )}
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-6 py-8">
        {error && (
          <div
            className="
              mb-6 rounded-2xl
              border border-red-400/30
              bg-red-500/10
              px-5 py-4
              font-body text-sm text-red-500
            "
          >
            {error}
          </div>
        )}

        {loading && (
          <div
            className="
              theme-card-shadow
              rounded-2xl border
              border-gold-border
              bg-navy-light
              px-6 py-20 text-center
              font-body text-lg italic
              text-gold
            "
          >
            Loading practice cards...
          </div>
        )}

        {!loading &&
          !error &&
          items.length === 0 && (
            <div
              className="
                theme-card-shadow
                rounded-2xl border
                border-gold-border
                bg-navy-light
                px-6 py-20 text-center
                font-body text-lg italic
                text-cream-faint
              "
            >
              No words found. Try a different filter.
            </div>
          )}

        {!loading && items.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((word) => (
              <FlashCard
                key={word.id}
                word={word}
                flipped={Boolean(flipped[word.id])}
                onFlip={() => toggleFlip(word.id)}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}