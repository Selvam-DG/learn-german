import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  adminCreateCourseJournal,
  adminDeleteCourseJournal,
  adminListCourseJournal,
  adminPublishCourseJournal,
  adminSearchVocab,
  adminUnpublishCourseJournal,
  adminUpdateCourseJournal,
  isLoggedIn,
} from "../api";


function todayDate() {
  return new Date().toISOString().slice(0, 10);
}


function makeBlankJournal() {
  return {
    lesson_date: todayDate(),
    title: "",
    course_week: "",
    topics: "",
    grammar: "",
    speaking_practice: "",
    reading_practice: "",
    listening_practice: "",
    writing_practice: "",
    homework: "",
    reflection: "",
    improvement_notes: "",
    vocabulary_notes: "",
    resources: "",
    admin_notes: "",
    is_published: false,
    vocab_ids: [],
  };
}


const inputCls = `
  w-full bg-navy border border-gold-border rounded-xl px-4 py-3
  text-cream font-body text-base outline-none
  focus:border-gold focus:ring-1 focus:ring-gold/30
  transition-all placeholder:text-cream/25
`;


const selectCls = `
  w-full bg-navy border border-gold-border rounded-xl px-4 py-3
  text-cream font-body text-base outline-none cursor-pointer
  focus:border-gold focus:ring-1 focus:ring-gold/30 transition-all
`;


const primaryBtn = `
  inline-flex items-center justify-center rounded-xl px-5 py-3
  bg-gold text-navy font-body font-bold text-sm tracking-wide
  hover:brightness-110
  hover:shadow-[0_0_24px_rgba(212,175,55,0.25)]
  disabled:opacity-50 disabled:cursor-not-allowed
  transition-all cursor-pointer
`;


const secondaryBtn = `
  inline-flex items-center justify-center rounded-xl px-4 py-2.5
  border border-gold-border text-cream/75 bg-gold/5
  font-body text-sm hover:border-gold/60 hover:text-cream
  hover:bg-gold/10 disabled:opacity-50 disabled:cursor-not-allowed
  transition-all cursor-pointer
`;


const dangerBtn = `
  inline-flex items-center justify-center rounded-xl px-4 py-2.5
  border border-red-400/25 text-red-300/80 bg-red-500/5
  font-body text-sm hover:border-red-400/60 hover:text-red-300
  hover:bg-red-500/10 disabled:opacity-50 disabled:cursor-not-allowed
  transition-all cursor-pointer
`;


const sectionCls = `
  border border-gold-border rounded-3xl p-5 md:p-6 bg-navy
`;


const PRACTICE_FIELDS = [
  ["grammar", "Grammar"],
  ["speaking_practice", "Speaking"],
  ["reading_practice", "Reading"],
  ["listening_practice", "Listening"],
  ["writing_practice", "Writing"],
  ["homework", "Homework"],
];


function cleanOptionalText(value) {
  const trimmed = value?.trim();

  return trimmed || null;
}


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


function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  rows = 6,
}) {
  return (
    <div>
      <label className="block text-cream/45 font-body text-sm mb-2">
        {label}
      </label>

      <textarea
        className={`${inputCls} resize-y leading-7`}
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}


function PreviewModal({
  entry,
  onClose,
  onEdit,
}) {
  if (!entry) return null;

  const sections = [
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
  ].filter(([, content]) => Boolean(content?.trim()));

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 overflow-y-auto p-4 md:p-8"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${entry.title}`}
    >
      <div className="max-w-4xl mx-auto bg-navy-light border border-gold-border rounded-3xl shadow-2xl">
        <div className="sticky top-0 z-10 bg-navy-light border-b border-gold-border rounded-t-3xl px-5 md:px-7 py-4 flex flex-wrap items-center gap-3">
          <div>
            <p className="text-gold text-xs uppercase tracking-[0.18em] font-body">
              Admin preview
            </p>

            <h2 className="text-cream font-display font-bold text-xl">
              {entry.title}
            </h2>
          </div>

          <div className="ml-auto flex gap-2">
            <button
              type="button"
              onClick={() => onEdit(entry)}
              className={secondaryBtn}
            >
              Edit
            </button>

            <button
              type="button"
              onClick={onClose}
              className={secondaryBtn}
            >
              Close
            </button>
          </div>
        </div>

        <article className="p-5 md:p-8">
          <div
            className={
              entry.is_published
                ? "border border-green-400/25 bg-green-500/10 text-green-300 rounded-xl px-4 py-3 mb-6"
                : "border border-yellow-400/25 bg-yellow-500/10 text-yellow-200 rounded-xl px-4 py-3 mb-6"
            }
          >
            {entry.is_published
              ? "Published — this lesson is visible to the public."
              : "Private preview — this lesson is visible only to administrators."}
          </div>

          <div className="flex flex-wrap gap-3 text-cream/45 font-body text-sm mb-7">
            <span>{entry.lesson_date}</span>

            {entry.course_week && (
              <span>Course week {entry.course_week}</span>
            )}

            {entry.updated_at && (
              <span>
                Updated{" "}
                {new Date(entry.updated_at).toLocaleString()}
              </span>
            )}
          </div>

          <div className="space-y-8">
            {sections.map(([title, content]) => (
              <section key={title}>
                <h3 className="font-display font-bold text-cream text-xl mb-3">
                  {title}
                </h3>

                <div className="whitespace-pre-wrap text-cream/70 font-body leading-8">
                  {content}
                </div>
              </section>
            ))}

            {entry.vocab_items?.length > 0 && (
              <section>
                <h3 className="font-display font-bold text-cream text-xl mb-3">
                  Linked vocabulary
                </h3>

                <div className="flex flex-wrap gap-2">
                  {entry.vocab_items.map((vocab) => (
                    <span
                      key={vocab.id}
                      className="border border-gold-border bg-gold/5 rounded-full px-3 py-1.5 text-cream/75 text-sm"
                    >
                      {vocab.article
                        ? `${vocab.article} `
                        : ""}

                      {vocab.german_word}

                      <span className="text-cream/40">
                        {" "}
                        → {vocab.english_word}
                      </span>
                    </span>
                  ))}
                </div>
              </section>
            )}

            {entry.admin_notes?.trim() && (
              <section className="border border-red-400/20 bg-red-500/5 rounded-2xl p-5">
                <h3 className="font-display font-bold text-red-200 text-lg mb-2">
                  Admin notes
                </h3>

                <div className="whitespace-pre-wrap text-red-100/60 font-body leading-7">
                  {entry.admin_notes}
                </div>
              </section>
            )}
          </div>
        </article>
      </div>
    </div>
  );
}


export default function AdminCourseJournal() {
  const navigate = useNavigate();

  const [entries, setEntries] = useState([]);

  const [counts, setCounts] = useState({
    total: 0,
    published: 0,
    private: 0,
  });

  const [pagination, setPagination] = useState({
    page: 1,
    per_page: 10,
    total_items: 0,
    total_pages: 0,
    has_next: false,
    has_previous: false,
  });

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("lesson_date_desc");
  const [courseWeek, setCourseWeek] = useState("");

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [form, setForm] = useState(makeBlankJournal());
  const [editingId, setEditingId] = useState(null);

  const [vocabPool, setVocabPool] = useState([]);
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabResults, setVocabResults] = useState([]);
  const [searchingVocab, setSearchingVocab] =
    useState(false);

  const [previewEntry, setPreviewEntry] = useState(null);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");


  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await adminListCourseJournal({
        page,
        per_page: 10,
        search,
        status,
        sort,
        course_week: courseWeek || undefined,
      });

      setEntries(data.items || []);

      setCounts(
        data.counts || {
          total: 0,
          published: 0,
          private: 0,
        },
      );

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
    status,
    sort,
    courseWeek,
  ]);


  useEffect(() => {
    if (!isLoggedIn()) {
      navigate("/login");
      return;
    }

    loadEntries();
  }, [loadEntries, navigate]);


  useEffect(() => {
    const timer = setTimeout(() => {
      setPage(1);
      setSearch(searchInput.trim());
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput]);


  useEffect(() => {
    const term = vocabSearch.trim();

    if (term.length < 2) {
      setVocabResults([]);
      setSearchingVocab(false);
      return;
    }

    let active = true;

    async function searchVocabulary() {
      setSearchingVocab(true);

      try {
        const results = await adminSearchVocab(
          term,
          25,
        );

        if (!active) return;

        setVocabResults(results || []);

        setVocabPool((current) => {
          const merged = [...current];

          (results || []).forEach((item) => {
            if (!merged.some((v) => v.id === item.id)) {
              merged.push(item);
            }
          });

          return merged;
        });
      } catch (err) {
        if (active) {
          setError(
            err.message || "Vocabulary search failed.",
          );
        }
      } finally {
        if (active) {
          setSearchingVocab(false);
        }
      }
    }

    const timer = setTimeout(searchVocabulary, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [vocabSearch]);


  const selectedVocab = useMemo(() => {
    return form.vocab_ids
      .map((id) => vocabPool.find((item) => item.id === id))
      .filter(Boolean);
  }, [form.vocab_ids, vocabPool]);


  const availableVocabResults = useMemo(() => {
    return vocabResults.filter(
      (item) => !form.vocab_ids.includes(item.id),
    );
  }, [vocabResults, form.vocab_ids]);


  function clearMessages() {
    setError("");
    setSuccess("");
  }


  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }


  function resetForm() {
    setForm(makeBlankJournal());
    setEditingId(null);
    setVocabSearch("");
    setVocabResults([]);
  }


  function cancelEdit() {
    clearMessages();
    resetForm();
  }


  function startEdit(entry) {
    clearMessages();

    const linkedVocab = entry.vocab_items || [];

    setVocabPool((current) => {
      const merged = [...current];

      linkedVocab.forEach((item) => {
        if (!merged.some((v) => v.id === item.id)) {
          merged.push(item);
        }
      });

      return merged;
    });

    setEditingId(entry.id);

    setForm({
      lesson_date: entry.lesson_date || todayDate(),
      title: entry.title || "",
      course_week: entry.course_week || "",
      topics: entry.topics || "",
      grammar: entry.grammar || "",
      speaking_practice:
        entry.speaking_practice || "",
      reading_practice:
        entry.reading_practice || "",
      listening_practice:
        entry.listening_practice || "",
      writing_practice:
        entry.writing_practice || "",
      homework: entry.homework || "",
      reflection: entry.reflection || "",
      improvement_notes:
        entry.improvement_notes || "",
      vocabulary_notes:
        entry.vocabulary_notes || "",
      resources: entry.resources || "",
      admin_notes: entry.admin_notes || "",
      is_published: Boolean(entry.is_published),
      vocab_ids: linkedVocab.map((item) => item.id),
    });

    setPreviewEntry(null);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }


  function attachVocab(vocab) {
    setVocabPool((current) => {
      if (current.some((item) => item.id === vocab.id)) {
        return current;
      }

      return [...current, vocab];
    });

    setForm((current) => {
      if (current.vocab_ids.includes(vocab.id)) {
        return current;
      }

      return {
        ...current,
        vocab_ids: [
          ...current.vocab_ids,
          vocab.id,
        ],
      };
    });
  }


  function removeVocab(vocabId) {
    setForm((current) => ({
      ...current,
      vocab_ids: current.vocab_ids.filter(
        (id) => id !== vocabId,
      ),
    }));
  }


  function buildPayload(isPublished) {
    return {
      lesson_date: form.lesson_date,
      title: form.title.trim(),
      course_week: form.course_week
        ? Number(form.course_week)
        : null,

      topics: cleanOptionalText(form.topics),
      grammar: cleanOptionalText(form.grammar),

      speaking_practice: cleanOptionalText(
        form.speaking_practice,
      ),

      reading_practice: cleanOptionalText(
        form.reading_practice,
      ),

      listening_practice: cleanOptionalText(
        form.listening_practice,
      ),

      writing_practice: cleanOptionalText(
        form.writing_practice,
      ),

      homework: cleanOptionalText(form.homework),
      reflection: cleanOptionalText(form.reflection),

      improvement_notes: cleanOptionalText(
        form.improvement_notes,
      ),

      vocabulary_notes: cleanOptionalText(
        form.vocabulary_notes,
      ),

      resources: cleanOptionalText(form.resources),

      admin_notes: cleanOptionalText(
        form.admin_notes,
      ),

      vocab_ids: form.vocab_ids,
      is_published: isPublished,
    };
  }


  async function saveEntry(isPublished) {
    clearMessages();

    if (!form.lesson_date) {
      setError("Lesson date is required.");
      return;
    }

    if (!form.title.trim()) {
      setError("Lesson title is required.");
      return;
    }

    if (form.title.trim().length > 200) {
      setError(
        "Lesson title must not exceed 200 characters.",
      );
      return;
    }

    if (
      form.course_week &&
      Number(form.course_week) < 1
    ) {
      setError(
        "Course week must be a positive number.",
      );
      return;
    }

    setSaving(true);

    try {
      const payload = buildPayload(isPublished);

      if (editingId) {
        await adminUpdateCourseJournal(
          editingId,
          payload,
        );

        setSuccess(
          isPublished
            ? "Journal lesson updated and published."
            : "Journal lesson updated and saved as private.",
        );
      } else {
        await adminCreateCourseJournal(payload);

        setSuccess(
          isPublished
            ? "Journal lesson created and published."
            : "Journal lesson saved as private.",
        );
      }

      resetForm();
      setPage(1);

      await loadEntries();
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) {
        const firstFieldError =
          Object.values(err.fields)[0];

        setError(
          typeof firstFieldError === "string"
            ? firstFieldError
            : err.message,
        );
      } else {
        setError(
          err.message ||
            "The journal lesson could not be saved.",
        );
      }
    } finally {
      setSaving(false);
    }
  }


  async function togglePublication(entry) {
    const nextPublished = !entry.is_published;

    const message = nextPublished
      ? `Publish "${entry.title}"? It will become visible to everyone.`
      : `Make "${entry.title}" private? It will disappear from the public journal.`;

    if (!window.confirm(message)) return;

    clearMessages();
    setActionId(entry.id);

    try {
      if (nextPublished) {
        await adminPublishCourseJournal(entry.id);
        setSuccess("Journal lesson published.");
      } else {
        await adminUnpublishCourseJournal(entry.id);
        setSuccess("Journal lesson made private.");
      }

      await loadEntries();
    } catch (err) {
      setError(
        err.message ||
          "Publication status could not be changed.",
      );
    } finally {
      setActionId(null);
    }
  }


  async function deleteEntry(entry) {
    const confirmed = window.confirm(
      `Delete "${entry.title}" permanently?\n\n` +
        "This removes the journal lesson but does not delete linked vocabulary.",
    );

    if (!confirmed) return;

    clearMessages();
    setActionId(entry.id);

    try {
      await adminDeleteCourseJournal(entry.id);

      setSuccess("Journal lesson deleted.");

      if (editingId === entry.id) {
        resetForm();
      }

      if (
        entries.length === 1 &&
        page > 1
      ) {
        setPage((current) => current - 1);
      } else {
        await loadEntries();
      }
    } catch (err) {
      setError(
        err.message ||
          "Journal lesson could not be deleted.",
      );
    } finally {
      setActionId(null);
    }
  }


  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("all");
    setSort("lesson_date_desc");
    setCourseWeek("");
    setPage(1);
  }


  return (
    <div className="pt-16 min-h-screen bg-navy">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10">
        <header className="flex flex-wrap items-start gap-4 mb-8">
          <div>
            <p className="text-gold font-body text-xs uppercase tracking-[0.2em] mb-2">
              Berufssprache B2
            </p>

            <h1 className="font-display font-bold text-cream text-3xl md:text-4xl">
              Course Journal Administration
            </h1>

            <p className="text-cream/45 font-body mt-2 max-w-3xl leading-7">
              Record daily lessons and decide which entries
              are visible publicly.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin")}
            className={`${secondaryBtn} ml-auto`}
          >
            ← Back to Dashboard
          </button>
        </header>

        {error && (
          <div className="text-red-300 text-sm font-body bg-red-500/10 border border-red-400/25 rounded-xl px-4 py-3 mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="text-green-300 text-sm font-body bg-green-500/10 border border-green-400/25 rounded-xl px-4 py-3 mb-6">
            {success}
          </div>
        )}

        <section className="grid sm:grid-cols-3 gap-4 mb-8">
          <div className="border border-gold-border rounded-2xl p-5 bg-navy-light">
            <p className="text-cream/35 font-body text-sm">
              Total lessons
            </p>

            <p className="text-cream font-display font-bold text-4xl mt-2">
              {counts.total}
            </p>
          </div>

          <div className="border border-green-400/20 rounded-2xl p-5 bg-green-500/5">
            <p className="text-green-300/70 font-body text-sm">
              Published
            </p>

            <p className="text-green-200 font-display font-bold text-4xl mt-2">
              {counts.published}
            </p>
          </div>

          <div className="border border-gold-border rounded-2xl p-5 bg-navy-light">
            <p className="text-cream/35 font-body text-sm">
              Private
            </p>

            <p className="text-cream font-display font-bold text-4xl mt-2">
              {counts.private}
            </p>
          </div>
        </section>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            saveEntry(form.is_published);
          }}
          className="border border-gold-border rounded-3xl p-5 md:p-8 mb-10 bg-navy-light shadow-[0_0_40px_rgba(0,0,0,0.18)]"
        >
          <div className="flex flex-wrap items-start gap-3 mb-7">
            <div>
              <h2 className="font-display font-bold text-cream text-2xl">
                {editingId
                  ? "Edit journal lesson"
                  : "Add journal lesson"}
              </h2>

              <p className="text-cream/40 font-body mt-1">
                Private lessons are available only to administrators.
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className={`${secondaryBtn} ml-auto`}
              >
                Cancel edit
              </button>
            )}
          </div>

          {editingId && form.is_published && (
            <div className="border border-green-400/20 bg-green-500/5 text-green-200/80 rounded-xl px-4 py-3 mb-6 font-body text-sm">
              This lesson is currently public. Saving changes
              as published will immediately update the public page.
            </div>
          )}

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Lesson information
            </h3>

            <div className="grid md:grid-cols-4 gap-4">
              <div>
                <label className="block text-cream/45 font-body text-sm mb-2">
                  Lesson date *
                </label>

                <input
                  type="date"
                  required
                  className={`${inputCls} date-input`}
                  value={form.lesson_date}
                  onChange={(event) =>
                    updateForm(
                      "lesson_date",
                      event.target.value,
                    )
                  }
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-cream/45 font-body text-sm mb-2">
                  Lesson title *
                </label>

                <input
                  required
                  maxLength={200}
                  className={inputCls}
                  value={form.title}
                  placeholder="For example: Bewerbung und Berufserfahrung"
                  onChange={(event) =>
                    updateForm(
                      "title",
                      event.target.value,
                    )
                  }
                />

                <p className="text-cream/25 text-xs mt-1 text-right">
                  {form.title.length}/200
                </p>
              </div>

              <div>
                <label className="block text-cream/45 font-body text-sm mb-2">
                  Course week
                </label>

                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={form.course_week}
                  placeholder="1"
                  onChange={(event) =>
                    updateForm(
                      "course_week",
                      event.target.value,
                    )
                  }
                />
              </div>
            </div>
          </div>

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Lesson content
            </h3>

            <div className="grid lg:grid-cols-2 gap-5">
              <TextAreaField
                label="Topics covered"
                value={form.topics}
                placeholder="What topics were taught?"
                onChange={(value) =>
                  updateForm("topics", value)
                }
              />

              <TextAreaField
                label="Grammar"
                value={form.grammar}
                placeholder="Grammar rules, examples, and exercises"
                onChange={(value) =>
                  updateForm("grammar", value)
                }
              />

              <TextAreaField
                label="Vocabulary notes"
                value={form.vocabulary_notes}
                placeholder="Lesson-specific explanations and vocabulary context"
                onChange={(value) =>
                  updateForm(
                    "vocabulary_notes",
                    value,
                  )
                }
              />

              <TextAreaField
                label="Homework"
                value={form.homework}
                placeholder="Homework and preparation for the next lesson"
                onChange={(value) =>
                  updateForm("homework", value)
                }
              />
            </div>
          </div>

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Practice activities
            </h3>

            <div className="grid lg:grid-cols-2 gap-5">
              <TextAreaField
                label="Speaking practice"
                value={form.speaking_practice}
                placeholder="Partner work, presentations, discussions..."
                onChange={(value) =>
                  updateForm(
                    "speaking_practice",
                    value,
                  )
                }
              />

              <TextAreaField
                label="Reading practice"
                value={form.reading_practice}
                placeholder="Texts, advertisements, letters..."
                onChange={(value) =>
                  updateForm(
                    "reading_practice",
                    value,
                  )
                }
              />

              <TextAreaField
                label="Listening practice"
                value={form.listening_practice}
                placeholder="Audio exercises, dialogues, videos..."
                onChange={(value) =>
                  updateForm(
                    "listening_practice",
                    value,
                  )
                }
              />

              <TextAreaField
                label="Writing practice"
                value={form.writing_practice}
                placeholder="Emails, applications, reports..."
                onChange={(value) =>
                  updateForm(
                    "writing_practice",
                    value,
                  )
                }
              />
            </div>
          </div>

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Vocabulary
            </h3>

            <div className="grid lg:grid-cols-[1fr_1.2fr] gap-5">
              <div className="border border-gold-border rounded-2xl p-4 bg-navy-light">
                <div className="flex items-center gap-3 mb-4">
                  <h4 className="font-display font-semibold text-cream">
                    Selected words
                  </h4>

                  <span className="ml-auto text-gold text-sm">
                    {selectedVocab.length}
                  </span>
                </div>

                {selectedVocab.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selectedVocab.map((vocab) => (
                      <span
                        key={vocab.id}
                        className="inline-flex items-center gap-2 border border-gold-border bg-gold/5 rounded-full px-3 py-1.5 text-sm text-cream/80"
                      >
                        <span>
                          {vocab.article
                            ? `${vocab.article} `
                            : ""}

                          {vocab.german_word}

                          <span className="text-cream/40">
                            {" "}
                            → {vocab.english_word}
                          </span>
                        </span>

                        <button
                          type="button"
                          onClick={() =>
                            removeVocab(vocab.id)
                          }
                          className="text-red-300/80 hover:text-red-300 text-lg leading-none"
                          aria-label={`Remove ${vocab.german_word}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-cream/30 font-body text-sm">
                    No vocabulary linked yet.
                  </p>
                )}
              </div>

              <div className="border border-gold-border rounded-2xl p-4 bg-navy-light">
                <label className="block text-cream/45 font-body text-sm mb-2">
                  Search existing vocabulary
                </label>

                <input
                  className={`${inputCls} bg-navy mb-3`}
                  value={vocabSearch}
                  placeholder="Search German or English..."
                  onChange={(event) =>
                    setVocabSearch(event.target.value)
                  }
                />

                <div className="border border-gold-border rounded-xl overflow-hidden bg-navy min-h-[150px]">
                  {vocabSearch.trim().length < 2 && (
                    <p className="text-cream/30 p-4 font-body text-sm">
                      Type at least two characters.
                    </p>
                  )}

                  {searchingVocab && (
                    <p className="text-cream/30 p-4 font-body text-sm">
                      Searching...
                    </p>
                  )}

                  {!searchingVocab &&
                    vocabSearch.trim().length >= 2 &&
                    availableVocabResults.length === 0 && (
                      <p className="text-cream/30 p-4 font-body text-sm">
                        No matching vocabulary found.
                      </p>
                    )}

                  {availableVocabResults.map((vocab) => (
                    <button
                      type="button"
                      key={vocab.id}
                      onClick={() => attachVocab(vocab)}
                      className="block w-full text-left p-4 border-b border-gold-border last:border-b-0 hover:bg-gold/10 transition-colors"
                    >
                      <span className="text-cream font-display font-bold">
                        {vocab.article
                          ? `${vocab.article} `
                          : ""}

                        {vocab.german_word}
                      </span>

                      <span className="text-cream/45 ml-2">
                        → {vocab.english_word}
                      </span>

                      <span className="text-gold/70 text-xs border border-gold-border rounded-full px-2 py-0.5 ml-2">
                        {vocab.parts_of_speech}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Reflection and resources
            </h3>

            <div className="grid lg:grid-cols-2 gap-5">
              <TextAreaField
                label="Reflection"
                value={form.reflection}
                placeholder="What did I learn today?"
                onChange={(value) =>
                  updateForm("reflection", value)
                }
              />

              <TextAreaField
                label="Areas to improve"
                value={form.improvement_notes}
                placeholder="What should I practise more?"
                onChange={(value) =>
                  updateForm(
                    "improvement_notes",
                    value,
                  )
                }
              />

              <TextAreaField
                label="Resources and links"
                value={form.resources}
                placeholder="Useful websites, documents, or references"
                onChange={(value) =>
                  updateForm("resources", value)
                }
              />

              <TextAreaField
                label="Private admin notes"
                value={form.admin_notes}
                placeholder="These notes are never returned by the public API"
                onChange={(value) =>
                  updateForm("admin_notes", value)
                }
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => saveEntry(false)}
              className={secondaryBtn}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update as private"
                  : "Save as private"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() => saveEntry(true)}
              className={primaryBtn}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update & publish"
                  : "Save & publish"}
            </button>

            {editingId && (
              <button
                type="button"
                disabled={saving}
                onClick={cancelEdit}
                className={dangerBtn}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>

        <section className="border border-gold-border rounded-3xl p-5 md:p-6 bg-navy-light mb-8">
          <div className="flex flex-wrap items-center gap-4 mb-5">
            <div>
              <h2 className="font-display font-bold text-cream text-2xl">
                Journal entries
              </h2>

              <p className="text-cream/40 font-body text-sm mt-1">
                Search, filter, publish, edit, or delete lessons.
              </p>
            </div>

            <span className="ml-auto text-cream/35 text-sm">
              {pagination.total_items} result
              {pagination.total_items === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-3">
            <input
              className={`${inputCls} md:col-span-2`}
              value={searchInput}
              placeholder="Search journal content..."
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
            />

            <select
              className={selectCls}
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">All entries</option>
              <option value="published">Published</option>
              <option value="private">Private</option>
            </select>

            <input
              className={inputCls}
              type="number"
              min="1"
              value={courseWeek}
              placeholder="Course week"
              onChange={(event) => {
                setCourseWeek(event.target.value);
                setPage(1);
              }}
            />

            <select
              className={selectCls}
              value={sort}
              onChange={(event) => {
                setSort(event.target.value);
                setPage(1);
              }}
            >
              <option value="lesson_date_desc">
                Newest lesson first
              </option>

              <option value="lesson_date_asc">
                Oldest lesson first
              </option>

              <option value="created_desc">
                Recently created
              </option>

              <option value="updated_desc">
                Recently updated
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className={`${secondaryBtn} mt-4`}
          >
            Reset filters
          </button>
        </section>

        {loading && (
          <div className="text-cream/35 font-body py-10 text-center">
            Loading journal entries...
          </div>
        )}

        {!loading && (
          <div className="grid gap-4">
            {entries.map((entry) => {
              const practiceLabels =
                getPracticeLabels(entry);

              const isBusy = actionId === entry.id;

              return (
                <article
                  key={entry.id}
                  className="border border-gold-border rounded-2xl p-5 md:p-6 bg-navy-light hover:border-gold/40 transition-colors"
                >
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2 items-center mb-2">
                        <span className="text-gold text-xs uppercase tracking-[0.18em] font-body">
                          {entry.lesson_date}
                        </span>

                        {entry.course_week && (
                          <span className="text-cream/40 text-xs border border-gold-border rounded-full px-2 py-0.5">
                            Week {entry.course_week}
                          </span>
                        )}

                        <span
                          className={
                            entry.is_published
                              ? "text-green-300 text-xs border border-green-400/25 bg-green-500/5 rounded-full px-2.5 py-1"
                              : "text-yellow-200 text-xs border border-yellow-400/20 bg-yellow-500/5 rounded-full px-2.5 py-1"
                          }
                        >
                          {entry.is_published
                            ? "Published"
                            : "Private"}
                        </span>
                      </div>

                      <h3 className="font-display font-bold text-cream text-xl md:text-2xl">
                        {entry.title}
                      </h3>
                    </div>

                    <div className="ml-auto flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          setPreviewEntry(entry)
                        }
                        className={secondaryBtn}
                      >
                        Preview
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => startEdit(entry)}
                        className={secondaryBtn}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          togglePublication(entry)
                        }
                        className={secondaryBtn}
                      >
                        {isBusy
                          ? "Working..."
                          : entry.is_published
                            ? "Make private"
                            : "Publish"}
                      </button>

                      {entry.is_published && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            window.open(
                              `/course-journal/${entry.slug}`,
                              "_blank",
                              "noopener,noreferrer",
                            )
                          }
                          className={secondaryBtn}
                        >
                          Public page
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          deleteEntry(entry)
                        }
                        className={dangerBtn}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {entry.topics && (
                    <p className="text-cream/55 font-body leading-7 mt-4 line-clamp-3">
                      {entry.topics}
                    </p>
                  )}

                  {practiceLabels.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-4">
                      {practiceLabels.map((label) => (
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
                    <div className="flex flex-wrap gap-2 mt-4">
                      {entry.vocab_items
                        .slice(0, 8)
                        .map((vocab) => (
                          <span
                            key={vocab.id}
                            className="text-xs text-cream/55 border border-gold-border rounded-full px-2.5 py-1"
                          >
                            {vocab.article
                              ? `${vocab.article} `
                              : ""}

                            {vocab.german_word}
                          </span>
                        ))}

                      {entry.vocab_items.length > 8 && (
                        <span className="text-xs text-cream/35 px-2.5 py-1">
                          +{entry.vocab_items.length - 8} more
                        </span>
                      )}
                    </div>
                  )}

                  <div className="text-cream/25 font-body text-xs mt-5">
                    Last updated:{" "}
                    {entry.updated_at
                      ? new Date(
                          entry.updated_at,
                        ).toLocaleString()
                      : "Unknown"}
                  </div>
                </article>
              );
            })}

            {entries.length === 0 && (
              <div className="border border-gold-border rounded-2xl p-12 text-center bg-navy-light">
                <p className="text-cream/30 font-body italic">
                  No journal entries match the current filters.
                </p>
              </div>
            )}
          </div>
        )}

        {pagination.total_pages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-8">
            <button
              type="button"
              disabled={!pagination.has_previous}
              onClick={() =>
                setPage((current) =>
                  Math.max(1, current - 1),
                )
              }
              className={secondaryBtn}
            >
              Previous
            </button>

            <span className="text-cream/45 font-body text-sm">
              Page {pagination.page} of{" "}
              {pagination.total_pages}
            </span>

            <button
              type="button"
              disabled={!pagination.has_next}
              onClick={() =>
                setPage((current) => current + 1)
              }
              className={secondaryBtn}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <PreviewModal
        entry={previewEntry}
        onClose={() => setPreviewEntry(null)}
        onEdit={startEdit}
      />
    </div>
  );
}

