import { useEffect, useMemo, useState } from "react";
import { listStories, storyDetail } from "../api";

export default function Stories() {
  const [stories, setStories] = useState([]);
  const [selected, setSelected] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);
  const [storyLoading, setStoryLoading] = useState(false);

  const [viewMode, setViewMode] = useState("read");
  const [typed, setTyped] = useState("");
  const [seconds, setSeconds] = useState(600);
  const [running, setRunning] = useState(false);

  async function loadStories() {
    setLoading(true);
    setErr("");

    try {
      const data = await listStories();
      setStories(Array.isArray(data) ? data : data.items || []);
    } catch (error) {
      setErr(error.message || "Could not load stories.");
      setStories([]);
    } finally {
      setLoading(false);
    }
  }

  async function openStory(id) {
    setErr("");
    setStoryLoading(true);
    setTyped("");
    setSeconds(600);
    setRunning(false);
    setViewMode("read");

    try {
      const data = await storyDetail(id);
      setSelected(data.story || data);
    } catch (error) {
      setErr(error.message || "Could not load story.");
    } finally {
      setStoryLoading(false);
    }
  }

  function closeStory() {
    setSelected(null);
    setTyped("");
    setSeconds(600);
    setRunning(false);
    setViewMode("read");
  }

  function resetPractice() {
    setTyped("");
    setSeconds(600);
    setRunning(false);
  }

  useEffect(() => {
    loadStories();
  }, []);

  useEffect(() => {
    if (!running) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setSeconds((current) => {
        if (current <= 1) {
          setRunning(false);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [running]);

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");

  const original = selected?.content || "";
  const typedChars = typed.length;

  const correctChars = useMemo(() => {
    return typed
      .split("")
      .filter((char, index) => char === original[index])
      .length;
  }, [typed, original]);

  const accuracy =
    typedChars > 0
      ? Math.round((correctChars / typedChars) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-navy pt-16 text-cream">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <div>
            <p className="mb-2 font-body text-xs font-semibold uppercase tracking-[0.2em] text-gold">
              German Reading Practice
            </p>

            <h1 className="font-display text-3xl font-bold text-cream md:text-4xl">
              Daily Stories
            </h1>

            <p className="mt-2 max-w-2xl font-body text-base leading-7 text-cream-muted">
              Read German stories at your own pace. On larger screens, you can
              also open typing practice and train for ten minutes.
            </p>
          </div>

          {selected && (
            <button
              type="button"
              onClick={closeStory}
              className="btn-outline ml-auto"
            >
              ← Back to stories
            </button>
          )}
        </div>

        {err && (
          <p
            className="
              mb-5 rounded-xl
              border border-[var(--theme-danger-border)]
              bg-[var(--theme-danger-bg)]
              px-4 py-3
              font-body text-sm
              text-[var(--theme-danger-text)]
            "
          >
            {err}
          </p>
        )}

        {loading && (
          <div className="py-16 text-center font-body text-cream-muted">
            Loading stories...
          </div>
        )}

        {!loading && !selected && (
          <>
            {stories.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {stories.map((story, index) => (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() => openStory(story.id)}
                    className="
                      theme-card-shadow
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
                    <div className="mb-2 font-body text-xs uppercase tracking-[0.18em] text-gold">
                      Story {story.story_number || index + 1}
                    </div>

                    <h2 className="mb-2 font-display text-xl font-bold text-cream">
                      {story.title}
                    </h2>

                    <div className="flex flex-wrap gap-3 font-body text-sm text-cream-muted">
                      {story.story_date && (
                        <span>{story.story_date}</span>
                      )}

                      {story.difficulty && (
                        <span className="rounded-full border border-gold-border bg-gold/5 px-2.5 py-0.5 text-gold">
                          {story.difficulty}
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="theme-card-shadow rounded-2xl border border-gold-border bg-navy-light px-6 py-14 text-center font-body italic text-cream-faint">
                No stories available yet.
              </div>
            )}
          </>
        )}

        {storyLoading && (
          <div className="py-16 text-center font-body text-cream-muted">
            Loading story...
          </div>
        )}

        {!storyLoading && selected && (
          <>
            <div className="mb-6 hidden items-center gap-2 rounded-2xl border border-gold-border bg-navy-light p-2 lg:flex">
              <button
                type="button"
                onClick={() => {
                  setViewMode("read");
                  setRunning(false);
                }}
                className={
                  viewMode === "read"
                    ? "btn-primary flex-1"
                    : "btn-neutral flex-1"
                }
              >
                Read Story
              </button>

              <button
                type="button"
                onClick={() => setViewMode("practice")}
                className={
                  viewMode === "practice"
                    ? "btn-primary flex-1"
                    : "btn-neutral flex-1"
                }
              >
                Typing Practice
              </button>
            </div>

            <div className="lg:hidden">
              <StoryReader selected={selected} />
            </div>

            <div className="hidden lg:block">
              {viewMode === "read" ? (
                <StoryReader selected={selected} />
              ) : (
                <TypingPractice
                  selected={selected}
                  typed={typed}
                  setTyped={setTyped}
                  seconds={seconds}
                  running={running}
                  setRunning={setRunning}
                  minutes={minutes}
                  secs={secs}
                  accuracy={accuracy}
                  typedChars={typedChars}
                  correctChars={correctChars}
                  onReset={resetPractice}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function StoryReader({ selected }) {
  return (
    <section className="theme-card-shadow rounded-2xl border border-gold-border bg-navy-light p-6 md:p-8">
      <div className="mb-2 font-body text-xs uppercase tracking-[0.18em] text-gold">
        Story {selected.story_number}
      </div>

      <h2 className="mb-2 font-display text-2xl font-bold text-cream md:text-3xl">
        {selected.title}
      </h2>

      <div className="mb-6 font-body text-sm text-cream-muted">
        {selected.story_date}
        {selected.difficulty
          ? ` • ${selected.difficulty}`
          : ""}
      </div>

      <div className="whitespace-pre-wrap font-body text-lg leading-8 text-cream">
        {selected.content}
      </div>

      {selected.vocab_items?.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 font-display font-semibold text-cream">
            Vocabulary in this story
          </h3>

          <div className="flex flex-wrap gap-2">
            {selected.vocab_items.map((vocab) => (
              <span
                key={vocab.id}
                className="
                  rounded-full border
                  border-gold-border
                  bg-gold/5 px-3 py-1
                  font-body text-sm
                  text-cream-muted
                "
              >
                {vocab.article ? `${vocab.article} ` : ""}
                <span className="text-cream">
                  {vocab.german_word}
                </span>
                {" → "}
                {vocab.english_word}
              </span>
            ))}
          </div>
        </div>
      )}

      {selected.important_points?.length > 0 && (
        <div className="mt-8">
          <h3 className="mb-3 font-display font-semibold text-cream">
            Important points
          </h3>

          <ul className="list-disc space-y-2 pl-5 font-body text-cream-muted">
            {selected.important_points.map((point, index) => (
              <li key={`${point}-${index}`}>
                {point}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function TypingPractice({
  selected,
  typed,
  setTyped,
  seconds,
  running,
  setRunning,
  minutes,
  secs,
  accuracy,
  typedChars,
  correctChars,
  onReset,
}) {
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <section className="theme-card-shadow rounded-2xl border border-gold-border bg-navy-light p-6">
        <div className="mb-2 font-body text-xs uppercase tracking-[0.18em] text-gold">
          Source Story
        </div>

        <h2 className="mb-4 font-display text-2xl font-bold text-cream">
          {selected.title}
        </h2>

        <div className="max-h-[650px] overflow-y-auto whitespace-pre-wrap pr-2 font-body text-lg leading-8 text-cream">
          {selected.content}
        </div>
      </section>

      <section className="theme-card-shadow rounded-2xl border border-gold-border bg-navy-light p-6">
        <div className="mb-5 flex items-center gap-4">
          <div>
            <h3 className="font-display text-xl font-semibold text-cream">
              Typing Practice
            </h3>

            <p className="font-body text-sm text-cream-muted">
              Type the story for ten minutes.
            </p>
          </div>

          <div className="ml-auto font-display text-2xl text-gold">
            {minutes}:{secs}
          </div>
        </div>

        <div className="mb-5 grid grid-cols-3 gap-3">
          <StatCard label="Accuracy" value={`${accuracy}%`} />
          <StatCard label="Typed" value={typedChars} />
          <StatCard label="Correct" value={correctChars} />
        </div>

        <textarea
          value={typed}
          onChange={(event) => {
            setTyped(event.target.value);

            if (!running && seconds > 0) {
              setRunning(true);
            }
          }}
          placeholder="Start typing the story here..."
          className="
            theme-input min-h-[430px]
            w-full resize-y rounded-xl
            border border-gold-border
            bg-input-bg px-4 py-3
            font-body text-base leading-7
            text-cream outline-none
            focus:border-gold
            focus:ring-2 focus:ring-gold/15
          "
        />

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              if (seconds > 0) {
                setRunning((current) => !current);
              }
            }}
            className="btn-primary"
          >
            {running ? "Pause" : "Start"}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="btn-neutral"
          >
            Reset
          </button>
        </div>
      </section>
    </div>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="rounded-xl border border-gold-border bg-navy-card p-3">
      <div className="font-body text-xs text-cream-faint">
        {label}
      </div>

      <div className="font-display text-xl text-cream">
        {value}
      </div>
    </div>
  );
}