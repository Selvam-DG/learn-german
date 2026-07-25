import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const SAMPLE_WORDS = [
  {
    german: "der Augenblick",
    english: "the moment / blink of an eye",
    pos: "noun",
  },
  {
    german: "Fernweh",
    english: "longing for distant places",
    pos: "noun",
  },
  {
    german: "Weltschmerz",
    english: "world-weariness",
    pos: "noun",
  },
  {
    german: "Schadenfreude",
    english: "pleasure from another's misfortune",
    pos: "noun",
  },
  {
    german: "Fingerspitzengefühl",
    english: "intuition / sensitivity",
    pos: "noun",
  },
];

const FEATURES = [
  {
    icon: "🔍",
    title: "Bidirectional Search",
    desc: "Search German → English or English → German. Find any word instantly.",
  },
  {
    icon: "📖",
    title: "A–Z Vocabulary",
    desc: "Browse the complete lexicon alphabetically. Every word, article, and phrase.",
  },
  {
    icon: "🎯",
    title: "Daily Practice",
    desc: "A curated set of words every day. Build vocabulary one session at a time.",
  },
  {
    icon: "⚡",
    title: "Random Drill",
    desc: "Randomised sprints filtered by part of speech to target your weak spots.",
  },
];

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export default function Home() {
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [direction, setDirection] = useState("de-en");
  const [wordIdx, setWordIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setVisible(false);

      window.setTimeout(() => {
        setWordIdx((current) => (
          current + 1
        ) % SAMPLE_WORDS.length);

        setVisible(true);
      }, 400);
    }, 3500);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  function handleSearch(event) {
    event.preventDefault();

    const value = query.trim();

    if (!value) {
      return;
    }

    navigate(
      `/vocabulary?search=${encodeURIComponent(value)}&direction=${direction}`,
    );
  }

  function selectFeaturedWord(index) {
    setVisible(false);

    window.setTimeout(() => {
      setWordIdx(index);
      setVisible(true);
    }, 200);
  }

  const word = SAMPLE_WORDS[wordIdx];

  return (
    <div className="min-h-screen bg-navy pt-16 text-cream">
      <section className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-6 py-24 text-center">
        <div className="pointer-events-none absolute inset-0 bg-radial-gold" />

        <span
          className="
            pointer-events-none absolute left-[3%] top-[8%]
            select-none font-display text-[14rem] font-black
            leading-none text-gold/5
          "
        >
          W
        </span>

        <span
          className="
            pointer-events-none absolute bottom-[4%] right-[2%]
            select-none font-display text-[11rem] font-black
            leading-none text-gold/5
          "
        >
          Z
        </span>

        <div
          className="
            relative mb-8 inline-flex items-center gap-2
            rounded-full border border-gold-border
            bg-gold/10 px-5 py-1.5
            animate-fade-up
          "
        >
          <span
            className="
              font-body text-xs font-semibold uppercase
              tracking-[0.18em] text-gold
            "
          >
            Deutsch • Englisch
          </span>
        </div>

        <h1
          className="
            relative mb-6 max-w-4xl
            animate-fade-up-1
            font-display text-[clamp(3rem,8vw,6rem)]
            font-black leading-[1.05]
          "
        >
          <span className="text-cream">
            Master the
          </span>

          <br />

          <span className="theme-accent-text">
            German Language
          </span>
        </h1>

        <p
          className="
            relative mb-12 max-w-lg
            animate-fade-up-2
            font-body text-xl font-normal
            leading-relaxed text-cream-muted
          "
        >
          A curated vocabulary platform — search, browse, and learn
          German words with articles, plurals, and real phrases.
        </p>

        <form
          onSubmit={handleSearch}
          className="
            relative mb-6 flex w-full max-w-xl
            animate-fade-up-3 overflow-hidden
            rounded-xl border border-gold-border
            bg-input-bg
            shadow-[0_12px_35px_var(--theme-shadow)]
          "
        >
          <select
            value={direction}
            onChange={(event) => setDirection(event.target.value)}
            className="
              shrink-0 cursor-pointer
              border-0 border-r border-gold-border
              bg-gold/10 px-4 py-3
              font-body text-sm font-semibold
              tracking-[0.05em] text-gold
              outline-none
            "
          >
            <option value="de-en">DE → EN</option>
            <option value="en-de">EN → DE</option>
          </select>

          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={
              direction === "de-en"
                ? "Search a German word…"
                : "Search an English word…"
            }
            className="
              theme-input min-w-0 flex-1
              border-none bg-input-bg
              px-4 py-3 font-body text-base
              text-cream outline-none
            "
          />

          <button
            type="submit"
            className="
              btn-primary shrink-0
              rounded-none border-y-0 border-r-0
              px-6 py-3 text-sm uppercase
              tracking-[0.1em]
            "
          >
            Search
          </button>
        </form>

        <div
          className="
            relative flex animate-fade-up-4
            flex-wrap justify-center gap-4
          "
        >
          <button
            type="button"
            onClick={() => navigate("/vocabulary")}
            className="btn-outline"
          >
            Browse A–Z
          </button>

          <button
            type="button"
            onClick={() => navigate("/stories")}
            className="btn-neutral"
          >
            Read Stories
          </button>
          <button
            type="button"
            onClick={() => navigate("/cefr-test")}
            className="btn-neutral"
          >
            Check your German Level
          </button>

          <button
            type="button"
            onClick={() => navigate("/learn")}
            className="btn-neutral"
          >
            Start Practice
          </button>
        </div>
      </section>

      <section className="flex justify-center px-6 py-20">
        <div className="w-full max-w-2xl text-center">
          <p
            className="
              mb-10 font-body text-xs font-semibold uppercase
              tracking-[0.2em] text-gold
            "
          >
            ── Featured Word ──
          </p>

          <div
            style={{
              opacity: visible ? 1 : 0,
              transform: visible
                ? "translateY(0)"
                : "translateY(10px)",
              transition: "all 0.4s ease",
            }}
          >
            <div
              className="
                mb-2 font-display
                text-[clamp(1.8rem,5vw,3.2rem)]
                font-bold text-gold
              "
            >
              {word.german}
            </div>

            <div
              className="
                mb-4 font-body text-xl
                italic text-cream-muted
              "
            >
              {word.english}
            </div>

            <span
              className="
                inline-block rounded-full
                border border-gold-border
                bg-gold/10 px-3 py-1
                font-body text-xs font-semibold uppercase
                tracking-[0.12em] text-gold
              "
            >
              {word.pos}
            </span>
          </div>

          <div className="mt-8 flex justify-center gap-2">
            {SAMPLE_WORDS.map((item, index) => (
              <button
                key={item.german}
                type="button"
                onClick={() => selectFeaturedWord(index)}
                aria-label={`Show ${item.german}`}
                className={`
                  h-1.5 rounded-full border-none
                  transition-all duration-300
                  ${
                    index === wordIdx
                      ? "w-6 bg-gold"
                      : "w-1.5 bg-gold/30 hover:bg-gold/60"
                  }
                `}
              />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-14 text-center">
          <h2
            className="
              mb-3 font-display
              text-[clamp(1.8rem,4vw,2.8rem)]
              font-bold text-cream
            "
          >
            Everything you need to learn
          </h2>

          <p className="font-body text-lg text-cream-muted">
            Built around how vocabulary actually sticks.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <div
              key={feature.title}
              className="
                theme-card-shadow cursor-default
                rounded-2xl border border-gold-border
                bg-navy-card p-6
                transition-all duration-200
                hover:-translate-y-1
                hover:border-gold/60
                hover:bg-gold/5
              "
            >
              <div className="mb-4 text-3xl">
                {feature.icon}
              </div>

              <h3
                className="
                  mb-2 font-display text-lg
                  font-bold text-cream
                "
              >
                {feature.title}
              </h3>

              <p
                className="
                  font-body text-base
                  leading-7 text-cream-muted
                "
              >
                {feature.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-6 py-20 text-center">
        <h2
          className="
            mb-3 font-display
            text-[clamp(1.6rem,3.5vw,2.4rem)]
            font-bold text-cream
          "
        >
          Browse the full vocabulary
        </h2>

        <p className="mb-10 font-body text-lg text-cream-muted">
          Every word, organized alphabetically — from A to Z.
        </p>

        <div className="mb-10 flex flex-wrap justify-center gap-2">
          {ALPHABET.map((letter) => (
            <button
              key={letter}
              type="button"
              onClick={() => navigate(`/vocabulary?letter=${letter}`)}
              className="
                theme-card-shadow
                flex h-11 w-11 items-center justify-center
                rounded-lg border border-gold-border
                bg-navy-card font-display
                font-bold text-cream-muted
                transition-all duration-200
                hover:-translate-y-0.5
                hover:border-gold
                hover:bg-gold
                hover:text-navy
              "
            >
              {letter}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => navigate("/vocabulary")}
          className="btn-primary px-8 py-3 text-base tracking-[0.06em]"
        >
          Open Full Vocabulary →
        </button>
      </section>

      <footer
        className="
          border-t border-gold-border
          bg-navy-light px-6 py-8
          text-center font-body text-sm
          tracking-[0.05em] text-cream-faint
        "
      >
        Wortschatz — German–English Vocabulary Platform
      </footer>
    </div>
  );
}