import {
  useCallback,
  useEffect,
  useState,
} from "react";

import {
  useSearchParams,
} from "react-router-dom";

import {
  searchVocab,
  vocabByLetter,
  vocabDetail,
} from "../api";

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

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
      className="
        pos-badge inline-flex items-center
        rounded-full border px-2.5 py-1
        font-body text-xs font-semibold
      "
      style={{
        "--pos-dark": style.color,
        "--pos-light": style.lightColor,
      }}
    >
      {pos || "unknown"}
    </span>
  );
}

function WordCard({
  word,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={() => onClick(word)}
      className="
        group theme-card-shadow
        rounded-2xl border
        border-gold-border
        bg-navy-light p-5
        text-left
        transition-all duration-200
        hover:-translate-y-0.5
        hover:border-gold/60
        hover:bg-gold/5
      "
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-2">
            {word.article && (
              <span className="font-body text-sm font-semibold text-gold">
                {word.article}
              </span>
            )}

            <h3
              className="
                font-display text-xl
                font-bold leading-tight
                text-cream
                transition-colors
                group-hover:text-gold
              "
            >
              {word.german_word}
            </h3>
          </div>

          <p
            className="
              mt-1 font-body text-base
              leading-snug text-cream-muted
            "
          >
            {word.english_word}
          </p>
        </div>

        <PosBadge pos={word.parts_of_speech} />
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {word.plural && (
          <span
            className="
              rounded-full border
              border-gold-border
              bg-navy-card
              px-2.5 py-1
              font-body text-xs
              text-cream-muted
            "
          >
            Pl. {word.plural}
          </span>
        )}

        {word.phrases && (
          <span
            className="
              rounded-full border
              border-gold-border
              bg-gold/5 px-2.5 py-1
              font-body text-xs
              text-gold
            "
          >
            has phrase
          </span>
        )}

        {Array.isArray(word.synonyms) &&
          word.synonyms.length > 0 && (
            <span
              className="
                rounded-full border
                border-gold-border
                bg-gold/5 px-2.5 py-1
                font-body text-xs
                text-gold
              "
            >
              {word.synonyms.length} synonym
              {word.synonyms.length !== 1 ? "s" : ""}
            </span>
          )}
      </div>
    </button>
  );
}

function DetailRow({
  label,
  children,
}) {
  if (!children) {
    return null;
  }

  return (
    <div
      className="
        rounded-2xl border
        border-gold-border
        bg-navy p-4
      "
    >
      <p
        className="
          mb-2 font-body text-xs
          uppercase tracking-[0.16em]
          text-gold
        "
      >
        {label}
      </p>

      <div
        className="
          font-body text-base
          leading-7 text-cream-muted
        "
      >
        {children}
      </div>
    </div>
  );
}

function WordDrawer({
  word,
  loading,
  onClose,
}) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown,
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown,
      );
    };
  }, [onClose]);

  useEffect(() => {
    if (!word) {
      return undefined;
    }

    const originalOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        originalOverflow;
    };
  }, [word]);

  if (!word) {
    return null;
  }

  const stories = Array.isArray(word.stories)
    ? word.stories
    : [];

  const synonyms = Array.isArray(word.synonyms)
    ? word.synonyms
    : [];

  const notes = word.notes || "";

  return (
    <>
      <button
        type="button"
        aria-label="Close vocabulary details"
        className="
          theme-overlay fixed inset-0
          z-[70] cursor-default
          border-none backdrop-blur-sm
        "
        onClick={onClose}
      />

      <aside
        className="
          fixed right-0 top-0 z-[80]
          h-screen w-full max-w-xl
          overflow-y-auto
          border-l border-gold-border
          bg-navy-light
          shadow-2xl
        "
      >
        <div
          className="
            theme-navbar sticky top-0 z-10
            flex items-center justify-between
            border-b border-gold-border
            px-6 py-4 backdrop-blur-md
          "
        >
          <p
            className="
              font-body text-xs uppercase
              tracking-[0.18em] text-gold
            "
          >
            Vocabulary Details
          </p>

          <button
            type="button"
            onClick={onClose}
            className="btn-neutral px-3 py-2 text-sm"
          >
            Close
          </button>
        </div>

        <div className="px-6 py-7">
          {loading && (
            <div
              className="
                mb-5 rounded-2xl
                border border-gold-border
                bg-navy p-4
                font-body text-cream-muted
              "
            >
              Loading full details...
            </div>
          )}

          {word.article && (
            <span
              className="
                mb-4 inline-flex
                rounded-full border
                border-gold-border
                bg-gold/10 px-4 py-1
                font-body font-semibold
                text-gold
              "
            >
              {word.article}
            </span>
          )}

          <h2
            className="
              mb-3 font-display
              text-5xl font-black
              leading-tight text-cream
            "
          >
            {word.german_word}
          </h2>

          <div className="mb-6">
            <PosBadge pos={word.parts_of_speech} />
          </div>

          <div className="grid gap-4">
            <DetailRow label="Translation">
              <span
                className="
                  text-2xl italic
                  text-cream
                "
              >
                {word.english_word}
              </span>
            </DetailRow>

            {word.plural && (
              <DetailRow label="Plural">
                <span
                  className="
                    font-display text-xl
                    text-cream
                  "
                >
                  {word.plural}
                </span>
              </DetailRow>
            )}

            {word.phrases && (
              <DetailRow label="Example Phrase">
                <div
                  className="
                    rounded-r-xl border-l-4
                    border-gold bg-gold/5
                    px-4 py-3 italic
                  "
                >
                  {word.phrases}
                </div>
              </DetailRow>
            )}

            <DetailRow label="Synonyms">
              {synonyms.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {synonyms.map((item, index) => (
                    <span
                      key={`${item}-${index}`}
                      className="
                        rounded-full border
                        border-gold-border
                        bg-gold/5 px-3 py-1
                        text-cream-muted
                      "
                    >
                      {item}
                    </span>
                  ))}
                </div>
              ) : (
                <span className="text-cream-faint">
                  No synonyms added yet.
                </span>
              )}
            </DetailRow>

            <DetailRow label="Notes">
              {notes ? (
                <div className="whitespace-pre-wrap">
                  {notes}
                </div>
              ) : (
                <span className="text-cream-faint">
                  No notes added yet.
                </span>
              )}
            </DetailRow>

            <DetailRow label="Stories Linked To This Word">
              {stories.length > 0 ? (
                <div className="grid gap-2">
                  {stories.map((story) => (
                    <div
                      key={story.id}
                      className="
                        rounded-xl border
                        border-gold-border
                        bg-gold/5 px-4 py-3
                      "
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="
                            font-body text-xs
                            uppercase tracking-[0.14em]
                            text-gold
                          "
                        >
                          Story {story.story_number}
                        </span>

                        <span
                          className="
                            font-display font-semibold
                            text-cream
                          "
                        >
                          {story.title}
                        </span>
                      </div>

                      {story.story_date && (
                        <p className="mt-1 text-sm text-cream-faint">
                          {story.story_date}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <span className="text-cream-faint">
                  This word is not linked to any story yet.
                </span>
              )}
            </DetailRow>
          </div>
        </div>
      </aside>
    </>
  );
}

export default function Vocabulary() {
  const [
    searchParams,
    setSearchParams,
  ] = useSearchParams();

  const urlLetter =
    searchParams.get("letter") || "";

  const urlSearch =
    searchParams.get("search") || "";

  const urlDirection =
    searchParams.get("direction") || "de-en";

  const [activeLetter, setActiveLetter] =
    useState(urlLetter || "A");

  const [search, setSearch] =
    useState(urlSearch);

  const [direction, setDirection] =
    useState(urlDirection);

  const [words, setWords] =
    useState([]);

  const [loading, setLoading] =
    useState(false);

  const [drawerLoading, setDrawerLoading] =
    useState(false);

  const [selectedWord, setSelectedWord] =
    useState(null);

  const [mode, setMode] =
    useState(urlSearch ? "search" : "browse");

  const [error, setError] =
    useState("");

  const loadByLetter = useCallback(
    async (letter) => {
      setLoading(true);
      setError("");
      setMode("browse");
      setSearch("");
      setActiveLetter(letter);
      setSelectedWord(null);
      setSearchParams({ letter });

      try {
        const data = await vocabByLetter(letter);

        setWords(
          Array.isArray(data)
            ? data
            : data.items || [],
        );
      } catch {
        setError(
          "Failed to load words. Is the backend running?",
        );

        setWords([]);
      } finally {
        setLoading(false);
      }
    },
    [setSearchParams],
  );

  const doSearch = useCallback(
    async (query, searchDirection) => {
      const cleanQuery = query.trim();

      if (!cleanQuery) {
        return;
      }

      setLoading(true);
      setError("");
      setMode("search");
      setSelectedWord(null);

      setSearchParams({
        search: cleanQuery,
        direction: searchDirection,
      });

      try {
        const data = await searchVocab(
          cleanQuery,
          searchDirection,
        );

        setWords(
          Array.isArray(data)
            ? data
            : data.items || [],
        );
      } catch {
        setError(
          "Search failed. Is the backend running?",
        );

        setWords([]);
      } finally {
        setLoading(false);
      }
    },
    [setSearchParams],
  );

  async function openWord(word) {
    setSelectedWord(word);
    setDrawerLoading(true);

    try {
      const full = await vocabDetail(word.id);

      setSelectedWord({
        ...word,
        ...full,
      });
    } catch {
      setSelectedWord(word);
    } finally {
      setDrawerLoading(false);
    }
  }

  useEffect(() => {
    if (urlSearch) {
      doSearch(
        urlSearch,
        urlDirection,
      );
    } else {
      loadByLetter(
        urlLetter || "A",
      );
    }

    // Initial URL state only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const title =
    mode === "browse"
      ? `Words starting with "${activeLetter}"`
      : `Search results for "${
          searchParams.get("search") || ""
        }"`;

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
                German–English Dictionary
              </p>

              <h1
                className="
                  font-display text-4xl
                  font-black text-cream
                  md:text-5xl
                "
              >
                Vocabulary
              </h1>

              <p
                className="
                  mt-3 max-w-2xl
                  font-body text-base
                  leading-7 text-cream-muted
                "
              >
                Search, browse, and open each word for
                translation, grammar, phrases, notes,
                synonyms, and story connections.
              </p>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                doSearch(search, direction);
              }}
              className="
                theme-card-shadow
                w-full rounded-2xl
                border border-gold-border
                bg-navy-card p-2
                lg:w-[560px]
              "
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={direction}
                  onChange={(event) =>
                    setDirection(event.target.value)
                  }
                  className="
                    cursor-pointer rounded-xl
                    border border-gold-border
                    bg-gold/10 px-3 py-3
                    font-body text-sm text-gold
                    outline-none
                    focus:border-gold
                  "
                >
                  <option value="de-en">
                    DE → EN
                  </option>

                  <option value="en-de">
                    EN → DE
                  </option>
                </select>

                <input
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                  placeholder={
                    direction === "de-en"
                      ? "Search German word..."
                      : "Search English word..."
                  }
                  className="
                    theme-input min-w-0 flex-1
                    rounded-xl border
                    border-gold-border
                    bg-input-bg px-4 py-3
                    font-body text-base
                    text-cream outline-none
                    focus:border-gold
                    focus:ring-2 focus:ring-gold/15
                  "
                />

                <button
                  type="submit"
                  className="btn-primary rounded-xl px-5 py-3"
                >
                  Search
                </button>
              </div>
            </form>
          </div>

          <div
            className="
              theme-card-shadow
              rounded-2xl border
              border-gold-border
              bg-navy-card p-3
            "
          >
            <div className="flex flex-wrap gap-2">
              {ALPHABET.map((letter) => {
                const isActive =
                  activeLetter === letter &&
                  mode === "browse";

                return (
                  <button
                    type="button"
                    key={letter}
                    onClick={() =>
                      loadByLetter(letter)
                    }
                    className={`
                      flex h-10 w-10 items-center
                      justify-center rounded-xl
                      border font-display font-bold
                      transition-all duration-200
                      ${
                        isActive
                          ? `
                            border-gold
                            bg-gold
                            text-navy
                          `
                          : `
                            border-gold-border
                            bg-navy-light
                            text-cream-muted
                            hover:-translate-y-0.5
                            hover:border-gold
                            hover:bg-gold/10
                            hover:text-gold
                          `
                      }
                    `}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              className="
                font-display text-2xl
                font-bold text-cream
              "
            >
              {title}
            </h2>

            <p className="mt-1 font-body text-sm text-cream-faint">
              {!loading && words.length > 0
                ? `${words.length} word${
                    words.length !== 1 ? "s" : ""
                  } found`
                : "Click a word card to open details."}
            </p>
          </div>

          {mode === "search" && (
            <button
              type="button"
              onClick={() => loadByLetter("A")}
              className="btn-outline"
            >
              ← Browse A–Z
            </button>
          )}
        </div>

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
            Loading vocabulary...
          </div>
        )}

        {!loading &&
          !error &&
          words.length === 0 && (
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
              {mode === "search"
                ? "No words found. Try a different search."
                : `No words starting with "${activeLetter}" yet.`}
            </div>
          )}

        {!loading && words.length > 0 && (
          <div
            className="
              grid grid-cols-1 gap-5
              sm:grid-cols-2
              lg:grid-cols-3
              xl:grid-cols-4
            "
          >
            {words.map((word) => (
              <WordCard
                key={word.id}
                word={word}
                onClick={openWord}
              />
            ))}
          </div>
        )}
      </main>

      <WordDrawer
        word={selectedWord}
        loading={drawerLoading}
        onClose={() => setSelectedWord(null)}
      />
    </div>
  );
}