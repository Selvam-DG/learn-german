import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  adminCreate,
  adminDelete,
  adminList,
  adminListCourseJournal,
  adminStats,
  adminUpdate,
  isLoggedIn,
} from "../api";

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

const ARTICLES = [
  "",
  "der",
  "die",
  "das",
];

const BLANK = {
  german_word: "",
  english_word: "",
  parts_of_speech: "noun",
  article: "",
  plural: "",
  phrases: "",
  synonyms: "",
  notes: "",
};

const inputCls = `
  theme-input
  w-full rounded-lg
  border border-gold-border
  bg-input-bg
  px-3 py-2.5
  font-body text-sm text-cream
  outline-none
  focus:border-gold
  focus:ring-2 focus:ring-gold/15
`;

const selectCls = `
  w-full cursor-pointer
  rounded-lg
  border border-gold-border
  bg-input-bg
  px-3 py-2.5
  font-body text-sm text-cream
  outline-none
  focus:border-gold
  focus:ring-2 focus:ring-gold/15
`;

const cardCls = `
  theme-card-shadow
  cursor-pointer rounded-2xl
  border border-gold-border
  bg-navy-light p-6
  text-left
  transition-all duration-200
  hover:-translate-y-1
  hover:border-gold/60
  hover:bg-gold/5
`;

export default function Admin() {
  const navigate = useNavigate();

  const [view, setView] = useState("dashboard");

  const [items, setItems] = useState([]);
  const [storiesCount, setStoriesCount] = useState(0);

  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [err, setErr] = useState("");
  const [pos, setPos] = useState("");
  const [vocabCount, setVocabCount] = useState(0);

  const [journalCount, setJournalCount] = useState(0);
  const [publishedJournalCount, setPublishedJournalCount] =
    useState(0);
  const [privateJournalCount, setPrivateJournalCount] =
    useState(0);

  async function loadVocab() {
    const data = await adminList(pos || undefined);
    setItems(Array.isArray(data) ? data : []);
  }

  async function loadCounts() {
    setErr("");

    try {
      const [stats, journalData] = await Promise.all([
        adminStats(),
        adminListCourseJournal({
          page: 1,
          per_page: 1,
        }),
      ]);

      setStoriesCount(stats.stories_count || 0);
      setVocabCount(stats.vocab_count || 0);

      setJournalCount(journalData.counts?.total || 0);
      setPublishedJournalCount(
        journalData.counts?.published || 0,
      );
      setPrivateJournalCount(
        journalData.counts?.private || 0,
      );
    } catch (error) {
      setErr(
        error.message ||
          "Could not load the admin dashboard.",
      );
    }
  }

  useEffect(() => {
    if (!isLoggedIn()) {
      navigate("/login");
      return;
    }

    loadCounts();
  }, [navigate]);

  useEffect(() => {
    if (view !== "vocab") {
      return;
    }

    loadVocab().catch(() => {
      setErr("Could not load vocabulary.");
    });
  }, [pos, view]);

  function openAddForm() {
    setEditingId(null);
    setForm(BLANK);
    setShowForm(true);
    setErr("");
  }

  function openEditForm(vocab) {
    setEditingId(vocab.id);

    setForm({
      german_word: vocab.german_word || "",
      english_word: vocab.english_word || "",
      parts_of_speech:
        vocab.parts_of_speech || "noun",
      article: vocab.article || "",
      plural: vocab.plural || "",
      phrases: vocab.phrases || "",
      synonyms: Array.isArray(vocab.synonyms)
        ? vocab.synonyms.join(", ")
        : "",
      notes: vocab.notes || "",
    });

    setShowForm(true);
    setErr("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function cancelForm() {
    setEditingId(null);
    setForm(BLANK);
    setShowForm(false);
    setErr("");
  }

  async function saveWord(event) {
    event.preventDefault();
    setErr("");

    const payload = {
      german_word: form.german_word.trim(),
      english_word: form.english_word.trim(),
      parts_of_speech: form.parts_of_speech,
      article: form.article || null,
      plural: form.plural.trim() || null,
      phrases: form.phrases.trim() || null,
      notes: form.notes.trim() || null,
      synonyms: form.synonyms
        .split(",")
        .map((word) => word.trim())
        .filter(Boolean),
    };

    try {
      if (editingId) {
        await adminUpdate(editingId, payload);
      } else {
        await adminCreate(payload);
      }

      setForm(BLANK);
      setEditingId(null);
      setShowForm(false);

      await Promise.all([
        loadVocab(),
        loadCounts(),
      ]);
    } catch (error) {
      setErr(
        error.message || "Save failed.",
      );
    }
  }

  async function remove(id) {
    const confirmed = window.confirm(
      "Delete this vocabulary word?",
    );

    if (!confirmed) {
      return;
    }

    setErr("");

    try {
      await adminDelete(id);

      await Promise.all([
        loadVocab(),
        loadCounts(),
      ]);
    } catch {
      setErr("Delete failed.");
    }
  }

  return (
    <div className="min-h-screen bg-navy pt-16 text-cream">
      <div className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-8 flex flex-wrap items-center gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold text-cream">
              Admin Dashboard
            </h1>

            <p className="mt-2 font-body text-cream-muted">
              Manage vocabulary and daily reading stories.
            </p>
          </div>

          {view !== "dashboard" && (
            <button
              type="button"
              onClick={() => {
                setView("dashboard");
                cancelForm();
              }}
              className="btn-outline ml-auto"
            >
              ← Back to Dashboard
            </button>
          )}
        </div>

        {err && (
          <p
            className="
              mb-6 rounded-lg
              border border-red-400/30
              bg-red-500/10
              px-4 py-3
              font-body text-sm text-red-500
            "
          >
            {err}
          </p>
        )}

        {view === "dashboard" && (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <button
              type="button"
              onClick={() => setView("vocab")}
              className={cardCls}
            >
              <div className="flex items-start gap-4">
                <div className="text-4xl">
                  📚
                </div>

                <div className="flex-1">
                  <p
                    className="
                      mb-2 font-body text-xs uppercase
                      tracking-[0.18em] text-gold
                    "
                  >
                    Vocabulary
                  </p>

                  <h2
                    className="
                      mb-2 font-display
                      text-2xl font-bold text-cream
                    "
                  >
                    Manage Words
                  </h2>

                  <p
                    className="
                      mb-5 font-body text-sm
                      leading-6 text-cream-muted
                    "
                  >
                    Add, edit, delete, and organize
                    German-English vocabulary with article,
                    plural, phrase, synonyms, explanation,
                    and part of speech.
                  </p>

                  <div className="font-display text-4xl text-cream">
                    {vocabCount}

                    <span
                      className="
                        ml-2 font-body text-base
                        text-cream-faint
                      "
                    >
                      words
                    </span>
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/stories")}
              className={cardCls}
            >
              <div className="flex items-start gap-4">
                <div className="text-4xl">
                  ✍️
                </div>

                <div className="flex-1">
                  <p
                    className="
                      mb-2 font-body text-xs uppercase
                      tracking-[0.18em] text-gold
                    "
                  >
                    Stories
                  </p>

                  <h2
                    className="
                      mb-2 font-display
                      text-2xl font-bold text-cream
                    "
                  >
                    Manage Stories
                  </h2>

                  <p
                    className="
                      mb-5 font-body text-sm
                      leading-6 text-cream-muted
                    "
                  >
                    Create daily reading stories, attach
                    vocabulary, add important points, and
                    manage typing-practice content.
                  </p>

                  <div className="font-display text-4xl text-cream">
                    {storiesCount}

                    <span
                      className="
                        ml-2 font-body text-base
                        text-cream-faint
                      "
                    >
                      stories
                    </span>
                  </div>
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() =>
                navigate("/admin/course-journal")
              }
              className={cardCls}
            >
              <div className="flex items-start gap-4">
                <div className="text-4xl">
                  🗓️
                </div>

                <div className="flex-1">
                  <p
                    className="
                      mb-2 font-body text-xs uppercase
                      tracking-[0.18em] text-gold
                    "
                  >
                    Berufssprache B2
                  </p>

                  <h2
                    className="
                      mb-2 font-display
                      text-2xl font-bold text-cream
                    "
                  >
                    Course Journal
                  </h2>

                  <p
                    className="
                      mb-5 font-body text-sm
                      leading-6 text-cream-muted
                    "
                  >
                    Record daily lessons, homework,
                    vocabulary, grammar, speaking, reading,
                    listening, and writing practice.
                  </p>

                  <div className="font-display text-4xl text-cream">
                    {journalCount}

                    <span
                      className="
                        ml-2 font-body text-base
                        text-cream-faint
                      "
                    >
                      lessons
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-3 font-body text-xs">
                    <span
                      className="
                        badge-success rounded-full
                        px-3 py-1
                      "
                    >
                      {publishedJournalCount} published
                    </span>

                    <span
                      className="
                        rounded-full border
                        border-gold-border
                        bg-navy-card px-3 py-1
                        text-cream-muted
                      "
                    >
                      {privateJournalCount} private
                    </span>
                  </div>
                </div>
              </div>
            </button>
          </div>
        )}

        {view === "vocab" && (
          <>
            <div
              className="
                theme-card-shadow
                mb-8 rounded-2xl
                border border-gold-border
                bg-navy-light p-6
              "
            >
              <div className="flex flex-wrap items-center gap-4">
                <div>
                  <h2
                    className="
                      font-display text-2xl
                      font-bold text-cream
                    "
                  >
                    Vocabulary Manager
                  </h2>

                  <p className="mt-1 font-body text-cream-muted">
                    Add new words or edit existing
                    vocabulary entries.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddForm}
                  className="btn-primary ml-auto"
                >
                  <span className="text-lg leading-none">
                    +
                  </span>

                  Add New Vocab
                </button>
              </div>
            </div>

            {showForm && (
              <form
                onSubmit={saveWord}
                className="
                  theme-card-shadow
                  mb-10 rounded-2xl
                  border border-gold-border
                  bg-navy-light p-6
                "
              >
                <div className="mb-5 flex items-center gap-3">
                  <h2
                    className="
                      font-display text-lg
                      font-semibold text-cream
                    "
                  >
                    {editingId
                      ? "Edit Vocabulary"
                      : "Add New Vocabulary"}
                  </h2>

                  <button
                    type="button"
                    onClick={cancelForm}
                    className="btn-neutral ml-auto px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>
                </div>

                <div className="mb-3 grid gap-3 md:grid-cols-2">
                  <input
                    className={inputCls}
                    placeholder="German word *"
                    value={form.german_word}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        german_word: event.target.value,
                      }))
                    }
                    required
                  />

                  <input
                    className={inputCls}
                    placeholder="English word *"
                    value={form.english_word}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        english_word: event.target.value,
                      }))
                    }
                    required
                  />
                </div>

                <div className="mb-3 grid gap-3 md:grid-cols-3">
                  <select
                    className={selectCls}
                    value={form.parts_of_speech}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        parts_of_speech: event.target.value,
                      }))
                    }
                  >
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
                    value={form.article}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        article: event.target.value,
                      }))
                    }
                  >
                    {ARTICLES.map((article) => (
                      <option
                        key={article || "none"}
                        value={article}
                      >
                        {article || "no article"}
                      </option>
                    ))}
                  </select>

                  <input
                    className={inputCls}
                    placeholder="Plural"
                    value={form.plural}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        plural: event.target.value,
                      }))
                    }
                  />
                </div>

                <div className="mb-3 grid gap-3 md:grid-cols-2">
                  <textarea
                    className={`${inputCls} min-h-[120px] resize-y`}
                    placeholder="Example phrase"
                    value={form.phrases}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        phrases: event.target.value,
                      }))
                    }
                  />

                  <textarea
                    className={`${inputCls} min-h-[120px] resize-y`}
                    placeholder="German explanation / notes"
                    value={form.notes}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                  />
                </div>

                <input
                  className={`${inputCls} mb-5`}
                  placeholder="Synonyms, separated by commas"
                  value={form.synonyms}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      synonyms: event.target.value,
                    }))
                  }
                />

                <div className="flex flex-wrap gap-3">
                  <button
                    type="submit"
                    className="btn-primary"
                  >
                    {editingId
                      ? "Update Vocabulary"
                      : "Add Vocabulary"}
                  </button>

                  <button
                    type="button"
                    onClick={cancelForm}
                    className="btn-neutral"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="mb-5 flex flex-wrap items-center gap-3">
              <span className="font-body text-sm text-cream-muted">
                Filter:
              </span>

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

              <span
                className="
                  ml-auto font-body text-sm
                  text-cream-faint
                "
              >
                {items.length} word
                {items.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div
              className="
                theme-card-shadow
                overflow-hidden rounded-2xl
                border border-gold-border
                bg-navy-light
              "
            >
              <div
                className="
                  hidden gap-3 border-b
                  border-gold-border
                  px-4 py-3
                  font-body text-xs uppercase
                  tracking-[0.12em]
                  text-cream-faint
                  md:grid
                  md:grid-cols-[1.1fr_1.1fr_0.65fr_0.8fr_1.4fr_160px]
                "
              >
                <div>German</div>
                <div>English</div>
                <div>POS</div>
                <div>Plural</div>
                <div>Phrase / Notes</div>
                <div className="text-right">
                  Actions
                </div>
              </div>

              <div className="divide-y divide-gold-border">
                {items.map((vocab) => (
                  <div
                    key={vocab.id}
                    className="
                      grid items-center gap-3
                      px-4 py-4
                      transition-colors
                      hover:bg-gold/5
                      md:grid-cols-[1.1fr_1.1fr_0.65fr_0.8fr_1.4fr_160px]
                    "
                  >
                    <div>
                      <div className="mb-1 text-xs text-cream-faint md:hidden">
                        German
                      </div>

                      <div className="font-display font-bold text-cream">
                        {vocab.article && (
                          <span className="mr-1 text-gold">
                            {vocab.article}
                          </span>
                        )}

                        {vocab.german_word}
                      </div>

                      {Array.isArray(vocab.synonyms) &&
                        vocab.synonyms.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {vocab.synonyms.map((synonym) => (
                              <span
                                key={synonym}
                                className="
                                  rounded-full
                                  border border-gold-border
                                  bg-gold/5
                                  px-2 py-0.5
                                  font-body text-xs
                                  text-cream-muted
                                "
                              >
                                {synonym}
                              </span>
                            ))}
                          </div>
                        )}
                    </div>

                    <div>
                      <div className="mb-1 text-xs text-cream-faint md:hidden">
                        English
                      </div>

                      <div className="font-body text-sm text-cream-muted">
                        {vocab.english_word}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-xs text-cream-faint md:hidden">
                        POS
                      </div>

                      <span
                        className="
                          inline-flex rounded-full
                          border border-gold-border
                          bg-gold/5
                          px-2 py-1
                          font-body text-xs
                          text-gold
                        "
                      >
                        {vocab.parts_of_speech}
                      </span>
                    </div>

                    <div>
                      <div className="mb-1 text-xs text-cream-faint md:hidden">
                        Plural
                      </div>

                      <div className="font-body text-sm text-cream-muted">
                        {vocab.plural || "—"}
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-xs text-cream-faint md:hidden">
                        Phrase / Notes
                      </div>

                      <div className="line-clamp-2 font-body text-sm text-cream-muted">
                        {vocab.phrases || "—"}
                      </div>

                      {vocab.notes && (
                        <div
                          className="
                            mt-2 line-clamp-2
                            font-body text-xs
                            text-cream-faint
                          "
                        >
                          {vocab.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2 md:justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          openEditForm(vocab)
                        }
                        className="btn-outline px-3 py-1.5 text-xs"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          remove(vocab.id)
                        }
                        className="btn-danger px-3 py-1.5 text-xs"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}

                {items.length === 0 && (
                  <div
                    className="
                      py-12 text-center
                      font-body italic
                      text-cream-faint
                    "
                  >
                    No words found.
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}