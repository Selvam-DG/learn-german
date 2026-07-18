import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";

import {
  adminCourseJournalDetail,
  adminCreateCourseJournal,
  adminDeleteCourseJournal,
  adminExportCourseJournal,
  adminImportCourseJournal,
  adminListCourseJournal,
  adminPreviewCourseJournal,
  adminPublishCourseJournal,
  adminSearchVocab,
  adminUnpublishCourseJournal,
  adminUpdateCourseJournal,
  isLoggedIn,
} from "../api";

const PRACTICE_OPTIONS = [
  ["grammar", "Grammar"],
  ["speaking", "Speaking"],
  ["reading", "Reading"],
  ["listening", "Listening"],
  ["writing", "Writing"],
  ["homework", "Homework"],
  ["vocabulary", "Vocabulary"],
];

const PRACTICE_LABELS = Object.fromEntries(PRACTICE_OPTIONS);

function todayDate() {
  return new Date().toISOString().slice(0, 10);
}

function createMarkdownTemplate(title = "Lesson title") {
  return `# ${title}

## Topics



## Grammar



## Vocabulary Notes



## Speaking Practice



## Reading Practice



## Listening Practice



## Writing Practice



## Homework



## Reflection



## Areas to Improve



## Resources

`;
}

function makeBlankJournal() {
  return {
    lesson_date: todayDate(),
    title: "",
    slug: "",
    course_week: "",
    markdown_content: "",
    excerpt: "",
    practice_categories: [],
    auto_detect_categories: true,
    source_filename: "",
    admin_notes: "",
    is_published: false,
    vocab_ids: [],
  };
}
function createFormSnapshot(form) {
  return JSON.stringify({
    lesson_date: form.lesson_date || "",
    title: form.title || "",
    slug: form.slug || "",
    course_week: form.course_week || "",
    markdown_content: form.markdown_content || "",
    excerpt: form.excerpt || "",
    practice_categories: [...(form.practice_categories || [])].sort(),
    auto_detect_categories: Boolean(form.auto_detect_categories),
    source_filename: form.source_filename || "",
    admin_notes: form.admin_notes || "",
    is_published: Boolean(form.is_published),
    vocab_ids: [...(form.vocab_ids || [])].sort((a, b) => a - b),
  });
}
const inputCls = `
  theme-input w-full bg-input-bg border border-gold-border rounded-xl px-4 py-3
  text-cream font-body text-base outline-none
  focus:border-gold focus:ring-2 focus:ring-gold/15
  transition-all
`;

const selectCls = `
  w-full bg-input-bg border border-gold-border rounded-xl px-4 py-3
  text-cream font-body text-base outline-none cursor-pointer
  focus:border-gold focus:ring-2 focus:ring-gold/15 transition-all
`;

const primaryBtn = `
  btn-primary rounded-xl px-5 py-3 text-sm tracking-wide
`;

const secondaryBtn = `
  btn-outline rounded-xl px-4 py-2.5 text-sm
`;

const dangerBtn = `
  btn-danger rounded-xl px-4 py-2.5 text-sm
`;

const sectionCls = `
  border border-gold-border rounded-3xl p-5 md:p-6 bg-navy-card
`;

function cleanOptionalText(value) {
  const trimmed = value?.trim();

  return trimmed || null;
}

function getPracticeLabels(entry) {
  return (entry.practice_categories || [])
    .map((category) => PRACTICE_LABELS[category])
    .filter(Boolean);
}

function PreviewModal({ entry, loading, onClose, onEdit }) {
  if (!entry && !loading) return null;

  return (
    <div
      className="fixed inset-0 z-50 theme-overlay overflow-y-auto p-4 md:p-8 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Journal lesson preview"
    >
      <div className="max-w-5xl mx-auto bg-navy-light border border-gold-border rounded-3xl theme-card-shadow">
        <div className="sticky top-0 z-10 theme-navbar border-b border-gold-border rounded-t-3xl px-5 md:px-7 py-4 flex flex-wrap items-center gap-3">
          <div>
            <p className="text-gold text-xs uppercase tracking-[0.18em] font-body">
              Admin preview
            </p>

            <h2 className="text-cream font-display font-bold text-xl">
              {entry?.title || "Loading lesson..."}
            </h2>
          </div>

          <div className="ml-auto flex gap-2">
            {entry && (
              <button
                type="button"
                onClick={() => onEdit(entry)}
                className={secondaryBtn}
              >
                Edit
              </button>
            )}

            <button type="button" onClick={onClose} className={secondaryBtn}>
              Close
            </button>
          </div>
        </div>

        <article className="p-5 md:p-8">
          {loading && (
            <p className="text-cream-muted font-body py-16 text-center">
              Loading preview...
            </p>
          )}

          {!loading && entry && (
            <>
              <div
                className={
                  entry.is_published
                    ? "border border-[var(--theme-success-border)] bg-[var(--theme-success-bg)] text-[var(--theme-success-text)] rounded-xl px-4 py-3 mb-6"
                    : "border border-gold-border bg-gold/10 text-gold rounded-xl px-4 py-3 mb-6"
                }
              >
                {entry.is_published
                  ? "Published — this lesson is visible to the public."
                  : "Private preview — this lesson is visible only to administrators."}
              </div>

              <div className="flex flex-wrap gap-3 text-cream-muted font-body text-sm mb-7">
                <span>{entry.lesson_date}</span>

                {entry.course_week && (
                  <span>Course week {entry.course_week}</span>
                )}

                {entry.updated_at && (
                  <span>
                    Updated {new Date(entry.updated_at).toLocaleString()}
                  </span>
                )}
              </div>

              <section className="border border-gold-border rounded-2xl bg-navy-card p-5 md:p-7">
                <article
                  className="journal-markdown"
                  dangerouslySetInnerHTML={{
                    __html: entry.rendered_html || "",
                  }}
                />
              </section>

              {entry.vocab_items?.length > 0 && (
                <section className="mt-8">
                  <h3 className="font-display font-bold text-cream text-xl mb-3">
                    Linked vocabulary
                  </h3>

                  <div className="flex flex-wrap gap-2">
                    {entry.vocab_items.map((vocab) => (
                      <span
                        key={vocab.id}
                        className="border border-gold-border bg-gold/5 rounded-full px-3 py-1.5 text-cream-muted text-sm"
                      >
                        {vocab.article ? `${vocab.article} ` : ""}

                        {vocab.german_word}

                        <span className="text-cream-muted">
                          {" "}
                          → {vocab.english_word}
                        </span>
                      </span>
                    ))}
                  </div>
                </section>
              )}

              {entry.admin_notes?.trim() && (
                <section className="border border-[var(--theme-danger-border)] bg-[var(--theme-danger-bg)] rounded-2xl p-5 mt-8">
                  <h3 className="font-display font-bold text-[var(--theme-danger-text)] text-lg mb-2">
                    Admin notes
                  </h3>

                  <div className="whitespace-pre-wrap text-[var(--theme-danger-text)] font-body leading-7">
                    {entry.admin_notes}
                  </div>
                </section>
              )}
            </>
          )}
        </article>
      </div>
    </div>
  );
}

export default function AdminCourseJournal() {
  const navigate = useNavigate();
  const uploadInputRef = useRef(null);
  const savedSnapshotRef = useRef(
    createFormSnapshot(makeBlankJournal()),
  );
  const allowNavigationRef = useRef(false);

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

  const [previewHtml, setPreviewHtml] = useState("");
  const [detectedCategories, setDetectedCategories] = useState([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");

  const [previewEntry, setPreviewEntry] = useState(null);
  const [previewModalLoading, setPreviewModalLoading] = useState(false);

  const [vocabPool, setVocabPool] = useState([]);
  const [vocabSearch, setVocabSearch] = useState("");
  const [vocabResults, setVocabResults] = useState([]);
  const [searchingVocab, setSearchingVocab] = useState(false);

  const [importWarnings, setImportWarnings] = useState([]);

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingDetailId, setLoadingDetailId] = useState(null);
  const [actionId, setActionId] = useState(null);
  const [importing, setImporting] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  const hasEditorContent = Boolean(
    form.title.trim() ||
    form.markdown_content.trim(),
  );

  const hasLoadedJournal =
    editingId !== null && hasEditorContent;

  // New entries are protected as soon as the user changes the form.
  // Existing entries are protected whenever they are loaded in the editor,
  // even before the user makes another change.
  const hasUnsavedChanges =
    isDirty || hasLoadedJournal;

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
      setError(err.message || "Could not load course journal.");
    } finally {
      setLoading(false);
    }
  }, [page, search, status, sort, courseWeek]);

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
    const markdownContent = form.markdown_content;

    if (!markdownContent.trim()) {
      setPreviewHtml("");
      setDetectedCategories([]);
      setPreviewError("");
      setPreviewLoading(false);
      return;
    }

    let active = true;

    async function updatePreview() {
      setPreviewLoading(true);
      setPreviewError("");

      try {
        const data = await adminPreviewCourseJournal(markdownContent);

        if (!active) return;

        setPreviewHtml(data.rendered_html || "");
        setDetectedCategories(data.detected_categories || []);
      } catch (err) {
        if (active) {
          setPreviewError(err.message || "Could not create Markdown preview.");
        }
      } finally {
        if (active) {
          setPreviewLoading(false);
        }
      }
    }

    const timer = setTimeout(updatePreview, 400);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [form.markdown_content]);

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (!hasUnsavedChanges || allowNavigationRef.current) {
        return;
      }

      event.preventDefault();
      event.returnValue = "";
    }

    window.addEventListener(
      "beforeunload",
      handleBeforeUnload,
    );

    return () => {
      window.removeEventListener(
        "beforeunload",
        handleBeforeUnload,
      );
    };
  }, [hasUnsavedChanges]);

  useEffect(() => {
    function handleDocumentClick(event) {
      if (
        !hasUnsavedChanges ||
        allowNavigationRef.current ||
        event.defaultPrevented
      ) {
        return;
      }

      const link = event.target.closest("a[href]");

      if (!link) {
        return;
      }

      const href = link.getAttribute("href");

      if (
        !href ||
        href.startsWith("#") ||
        href.startsWith("mailto:") ||
        href.startsWith("tel:")
      ) {
        return;
      }

      const destination = new URL(
        link.href,
        window.location.href,
      );

      const current = new URL(
        window.location.href,
      );

      if (
        destination.pathname === current.pathname &&
        destination.search === current.search &&
        destination.hash === current.hash
      ) {
        return;
      }

      const confirmed = window.confirm(
        "This journal is loaded in the editor. Leave this page without saving?",
      );

      if (!confirmed) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      allowNavigationRef.current = true;
    }

    document.addEventListener(
      "click",
      handleDocumentClick,
      true,
    );

    return () => {
      document.removeEventListener(
        "click",
        handleDocumentClick,
        true,
      );
    };
  }, [hasUnsavedChanges]);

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
        const results = await adminSearchVocab(term, 25);

        if (!active) return;

        setVocabResults(results || []);

        setVocabPool((current) => {
          const merged = [...current];

          (results || []).forEach((item) => {
            if (!merged.some((vocab) => vocab.id === item.id)) {
              merged.push(item);
            }
          });

          return merged;
        });
      } catch (err) {
        if (active) {
          setError(err.message || "Vocabulary search failed.");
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
    return form.vocab_ids.map((id) => {
      const item = vocabPool.find((vocab) => vocab.id === id);

      return (
        item || {
          id,
          german_word: `Vocabulary #${id}`,
          english_word: "",
          article: null,
        }
      );
    });
  }, [form.vocab_ids, vocabPool]);

  const availableVocabResults = useMemo(() => {
    return vocabResults.filter((item) => !form.vocab_ids.includes(item.id));
  }, [vocabResults, form.vocab_ids]);

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function confirmDiscardChanges() {
    if (!hasUnsavedChanges) {
      return true;
    }

    return window.confirm(
      "You have journal content in the editor. Leave without saving it?",
    );
  }

  function navigateSafely(pathname) {
    if (!confirmDiscardChanges()) {
      return;
    }

    allowNavigationRef.current = true;
    navigate(pathname);
  }

  function updateForm(field, value) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
    setIsDirty(true);
  }

  function resetForm() {
    const blankForm = makeBlankJournal();

    setForm(blankForm);
    savedSnapshotRef.current =
      createFormSnapshot(blankForm);
    setIsDirty(false);

    setEditingId(null);
    setPreviewHtml("");
    setDetectedCategories([]);
    setPreviewError("");
    setVocabSearch("");
    setVocabResults([]);
    setImportWarnings([]);

    if (uploadInputRef.current) {
      uploadInputRef.current.value = "";
    }
  }

  function cancelEdit() {
    if (!confirmDiscardChanges()) {
      return;
    }

    clearMessages();
    resetForm();
  }

  function mergeVocabIntoPool(items) {
    setVocabPool((current) => {
      const merged = [...current];

      (items || []).forEach((item) => {
        if (!merged.some((vocab) => vocab.id === item.id)) {
          merged.push(item);
        }
      });

      return merged;
    });
  }

  function fillFormFromEntry(entry) {
    const linkedVocab = entry.vocab_items || [];

    mergeVocabIntoPool(linkedVocab);

    const nextForm = {
      lesson_date: entry.lesson_date || todayDate(),
      title: entry.title || "",
      slug: entry.slug || "",
      course_week: entry.course_week || "",
      markdown_content: entry.markdown_content || "",
      excerpt: entry.excerpt || "",
      practice_categories: entry.practice_categories || [],
      auto_detect_categories: false,
      source_filename: entry.source_filename || "",
      admin_notes: entry.admin_notes || "",
      is_published: Boolean(entry.is_published),
      vocab_ids: linkedVocab.map((item) => item.id),
    };

    setEditingId(entry.id);
    setForm(nextForm);

    savedSnapshotRef.current =
      createFormSnapshot(nextForm);
    setIsDirty(false);

    setPreviewHtml(entry.rendered_html || "");
    setDetectedCategories(entry.practice_categories || []);
    setPreviewEntry(null);
    setImportWarnings([]);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  async function startEdit(entry) {
    if (
      editingId !== entry.id &&
      !confirmDiscardChanges()
    ) {
      return;
    }

    clearMessages();
    setLoadingDetailId(entry.id);

    try {
      const detail =
        entry.markdown_content !== undefined
          ? entry
          : await adminCourseJournalDetail(entry.id);

      fillFormFromEntry(detail);
    } catch (err) {
      setError(err.message || "Could not load the journal lesson.");
    } finally {
      setLoadingDetailId(null);
    }
  }

  async function openPreview(entry) {
    clearMessages();
    setPreviewEntry(null);
    setPreviewModalLoading(true);

    try {
      const detail = await adminCourseJournalDetail(entry.id);

      setPreviewEntry(detail);
      setPreviewModalLoading(false);
    } catch (err) {
      setError(err.message || "Could not load the lesson preview.");
      setPreviewModalLoading(false);
    }
  }

  function closePreview() {
    setPreviewEntry(null);
    setPreviewModalLoading(false);
  }

  function attachVocab(vocab) {
    mergeVocabIntoPool([vocab]);
    setIsDirty(true);

    setForm((current) => {
      if (current.vocab_ids.includes(vocab.id)) {
        return current;
      }

      return {
        ...current,
        vocab_ids: [...current.vocab_ids, vocab.id],
      };
    });
  }

  function removeVocab(vocabId) {
    setIsDirty(true);
    setForm((current) => ({
      ...current,
      vocab_ids: current.vocab_ids.filter((id) => id !== vocabId),
    }));
  }

  function togglePracticeCategory(category) {
    setIsDirty(true);
    setForm((current) => {
      const selected = current.practice_categories.includes(category);

      return {
        ...current,
        practice_categories: selected
          ? current.practice_categories.filter((item) => item !== category)
          : [...current.practice_categories, category],
      };
    });
  }

  function insertTemplate() {
    const replacement = form.markdown_content.trim()
      ? window.confirm("Replace the current Markdown with the lesson template?")
      : true;

    if (!replacement) return;

    updateForm(
      "markdown_content",
      createMarkdownTemplate(form.title.trim() || "Lesson title"),
    );
  }

  async function handleMarkdownUpload(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!confirmDiscardChanges()) {
      event.target.value = "";
      return;
    }

    clearMessages();
    setImporting(true);
    setImportWarnings([]);

    try {
      const data = await adminImportCourseJournal(file);

      const parsed = data.parsed || {};

      const importedForm = {
        ...form,
        lesson_date: parsed.lesson_date || todayDate(),
        title: parsed.title || "",
        slug: parsed.slug || "",
        course_week: parsed.course_week || "",
        markdown_content: parsed.markdown_content || "",
        excerpt: parsed.excerpt || "",
        practice_categories: parsed.practice_categories || [],
        auto_detect_categories: false,
        source_filename: parsed.source_filename || file.name,
        admin_notes: "",
        is_published: false,
        vocab_ids: parsed.vocab_ids || [],
      };

      setEditingId(null);
      setForm(importedForm);
      setIsDirty(true);

      setPreviewHtml(parsed.rendered_html || "");
      setDetectedCategories(parsed.practice_categories || []);
      setImportWarnings(data.warnings || []);

      setSuccess(
        "Markdown imported. Review it, then save it as a private or published lesson.",
      );

      window.scrollTo({
        top: 0,
        behavior: "smooth",
      });
    } catch (err) {
      setError(err.message || "Could not import the Markdown file.");
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  }

  async function downloadMarkdown(
    entryId,
    fallback = {},
  ) {
    clearMessages();
    setDownloading(true);

    let objectUrl = null;

    try {
      const result =
        await adminExportCourseJournal(entryId);
        console.log(
          "Export result:",
          result,
        );

        console.log(
          "Is Blob:",
          result?.blob instanceof Blob,
        );

      if (!result || !(result.blob instanceof Blob)) {
        console.error(
          "Invalid Markdown export response:",
          result,
        );

        throw new Error(
          "The server did not return a valid Markdown file.",
        );
      }

      const filename =
        result.filename ||
        `${
          fallback.lesson_date || "lesson"
        }--${
          fallback.slug || "course-journal"
        }.md`;

      objectUrl = URL.createObjectURL(
        result.blob,
      );

      const link =
        document.createElement("a");

      link.href = objectUrl;
      link.download = filename;
      link.style.display = "none";

      document.body.appendChild(link);

      link.click();
      link.remove();

      setSuccess(
        "Markdown file downloaded successfully.",
      );
    } catch (err) {
      setError(
        err.message ||
          "Could not download the Markdown file.",
      );
    } finally {
      if (objectUrl) {
        window.setTimeout(() => {
          URL.revokeObjectURL(objectUrl);
        }, 100);
      }

      setDownloading(false);
    }
  }

  async function handleDownloadMarkdown() {
    if (!editingId) {
      setError("Save the lesson before downloading its Markdown backup.");
      return;
    }

    await downloadMarkdown(editingId, form);
  }

  function buildPayload(isPublished) {
    return {
      lesson_date: form.lesson_date,
      title: form.title.trim(),
      slug: cleanOptionalText(form.slug),
      course_week: form.course_week ? Number(form.course_week) : null,
      markdown_content: form.markdown_content,
      excerpt: cleanOptionalText(form.excerpt),
      practice_categories: form.auto_detect_categories
        ? null
        : form.practice_categories,
      source_filename: cleanOptionalText(form.source_filename),
      admin_notes: cleanOptionalText(form.admin_notes),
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
      setError("Lesson title must not exceed 200 characters.");
      return;
    }

    if (form.course_week && Number(form.course_week) < 1) {
      setError("Course week must be a positive number.");
      return;
    }

    if (isPublished && !form.markdown_content.trim()) {
      setError("A published lesson must contain Markdown content.");
      return;
    }

    setSaving(true);

    try {
      const payload = buildPayload(isPublished);

      if (editingId) {
        await adminUpdateCourseJournal(editingId, payload);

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

      allowNavigationRef.current = true;
      resetForm();
      allowNavigationRef.current = false;

      setPage(1);
      await loadEntries();
    } catch (err) {
      if (err.fields && Object.keys(err.fields).length) {
        const firstFieldError = Object.values(err.fields)[0];

        setError(
          typeof firstFieldError === "string" ? firstFieldError : err.message,
        );
      } else {
        setError(err.message || "The journal lesson could not be saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function togglePublication(entry) {
    if (editingId === entry.id && hasUnsavedChanges) {
      setError(
        "This journal has unsaved edits. Save or cancel those edits before changing its publication status.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const nextPublished = !entry.is_published;

    const message = nextPublished
      ? `Publish "${entry.title}"? It will become visible to everyone.`
      : `Make "${entry.title}" private? It will disappear from the public journal.`;

    if (!window.confirm(message)) return;

    clearMessages();
    setActionId(entry.id);

    try {
      try {
        if (nextPublished) {
          await adminPublishCourseJournal(entry.id);
        } else {
          await adminUnpublishCourseJournal(entry.id);
        }
      } catch (publicationError) {
        const detail = await adminCourseJournalDetail(entry.id);
        const linkedVocab = detail.vocab_items || [];

        await adminUpdateCourseJournal(entry.id, {
          lesson_date: detail.lesson_date,
          title: detail.title,
          slug: cleanOptionalText(detail.slug),
          course_week: detail.course_week
            ? Number(detail.course_week)
            : null,
          markdown_content: detail.markdown_content || "",
          excerpt: cleanOptionalText(detail.excerpt),
          practice_categories: detail.practice_categories || [],
          source_filename: cleanOptionalText(detail.source_filename),
          admin_notes: cleanOptionalText(detail.admin_notes),
          vocab_ids: linkedVocab.map((item) => item.id),
          is_published: nextPublished,
        });
      }

      setEntries((current) =>
        current.map((item) =>
          item.id === entry.id
            ? { ...item, is_published: nextPublished }
            : item,
        ),
      );

      setSuccess(
        nextPublished
          ? "Journal lesson published."
          : "Journal lesson made private.",
      );

      await loadEntries();
    } catch (err) {
      setError(
        err.message ||
          "Publication status could not be changed.",
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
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

      if (entries.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadEntries();
      }
    } catch (err) {
      setError(err.message || "Journal lesson could not be deleted.");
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
    <div className="pt-16 min-h-screen bg-navy text-cream">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-10">
        <header className="flex flex-wrap items-start gap-4 mb-8">
          <div>
            <p className="text-gold font-body text-xs uppercase tracking-[0.2em] mb-2">
              Berufssprache B2
            </p>

            <h1 className="font-display font-bold text-cream text-3xl md:text-4xl">
              Course Journal Administration
            </h1>

            <p className="text-cream-muted font-body mt-2 max-w-3xl leading-7">
              Write, preview, import, export, and publish Markdown lesson files.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigateSafely("/admin")}
            className={`${secondaryBtn} ml-auto`}
          >
            ← Back to Dashboard
          </button>
        </header>

        {error && (
          <div className="text-[var(--theme-danger-text)] text-sm font-body bg-[var(--theme-danger-bg)] border border-[var(--theme-danger-border)] rounded-xl px-4 py-3 mb-6">
            {error}
          </div>
        )}

        {success && (
          <div className="text-[var(--theme-success-text)] text-sm font-body bg-[var(--theme-success-bg)] border border-[var(--theme-success-border)] rounded-xl px-4 py-3 mb-6">
            {success}
          </div>
        )}

        {importWarnings.length > 0 && (
          <div className="border border-gold-border bg-gold/10 text-gold rounded-xl px-4 py-4 mb-6">
            <p className="font-display font-bold mb-2">Import warnings</p>

            <ul className="list-disc pl-5 space-y-1 text-sm font-body">
              {importWarnings.map((warning, index) => (
                <li key={`${warning.type}-${index}`}>{warning.message}</li>
              ))}
            </ul>
          </div>
        )}

        <section className="grid sm:grid-cols-3 gap-4 mb-8">
          <div className="border border-gold-border rounded-2xl p-5 bg-navy-light">
            <p className="text-cream-faint font-body text-sm">Total lessons</p>

            <p className="text-cream font-display font-bold text-4xl mt-2">
              {counts.total}
            </p>
          </div>

          <div className="border border-[var(--theme-success-border)] rounded-2xl p-5 bg-[var(--theme-success-bg)]">
            <p className="text-[var(--theme-success-text)] font-body text-sm">Published</p>

            <p className="text-[var(--theme-success-text)] font-display font-bold text-4xl mt-2">
              {counts.published}
            </p>
          </div>

          <div className="border border-gold-border rounded-2xl p-5 bg-navy-light">
            <p className="text-cream-faint font-body text-sm">Private</p>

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
          className="border border-gold-border rounded-3xl p-5 md:p-8 mb-10 bg-navy-light theme-card-shadow"
        >
          <div className="flex flex-wrap items-start gap-3 mb-7">
            <div>
              <h2 className="font-display font-bold text-cream text-2xl">
                {editingId ? "Edit Markdown lesson" : "Add Markdown lesson"}
              </h2>

              <p className="text-cream-muted font-body mt-1">
                Imported lessons remain private until you explicitly publish
                them.
              </p>

              {hasUnsavedChanges && (
                <span className="mt-3 inline-flex rounded-full border border-gold-border bg-gold/10 px-3 py-1 font-body text-xs font-semibold text-gold">
                  Journal loaded — save before leaving
                </span>
              )}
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
            <div className="border border-[var(--theme-success-border)] bg-[var(--theme-success-bg)] text-[var(--theme-success-text)] rounded-xl px-4 py-3 mb-6 font-body text-sm">
              This lesson is public. Updating it as published immediately
              changes the public page.
            </div>
          )}

          <div className={`${sectionCls} mb-6`}>
            <div className="flex flex-wrap gap-3 items-center mb-5">
              <h3 className="font-display font-bold text-cream text-xl">
                Markdown file controls
              </h3>

              <div className="ml-auto flex flex-wrap gap-2">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept=".md,.markdown,text/markdown,text/plain"
                  className="hidden"
                  onChange={handleMarkdownUpload}
                />

                <button
                  type="button"
                  className={secondaryBtn}
                  disabled={importing}
                  onClick={() => uploadInputRef.current?.click()}
                >
                  {importing ? "Importing..." : "Upload Markdown"}
                </button>

                <button
                  type="button"
                  className={secondaryBtn}
                  onClick={insertTemplate}
                >
                  New from template
                </button>

                <button
                  type="button"
                  className={secondaryBtn}
                  disabled={!editingId || downloading}
                  onClick={handleDownloadMarkdown}
                >
                  {downloading ? "Downloading..." : "Download Markdown"}
                </button>
              </div>
            </div>

            {form.source_filename && (
              <p className="text-cream-faint font-body text-sm">
                Source file:{" "}
                <span className="text-cream-muted">{form.source_filename}</span>
              </p>
            )}
          </div>

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Lesson metadata
            </h3>

            <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
              <div>
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Lesson date *
                </label>

                <input
                  type="date"
                  required
                  className={`${inputCls} date-input`}
                  value={form.lesson_date}
                  onChange={(event) =>
                    updateForm("lesson_date", event.target.value)
                  }
                />
              </div>

              <div className="xl:col-span-2">
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Lesson title *
                </label>

                <input
                  required
                  maxLength={200}
                  className={inputCls}
                  value={form.title}
                  placeholder="For example: Bewerbung und Berufserfahrung"
                  onChange={(event) => updateForm("title", event.target.value)}
                />
              </div>

              <div>
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Course week
                </label>

                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={form.course_week}
                  placeholder="1"
                  onChange={(event) =>
                    updateForm("course_week", event.target.value)
                  }
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Slug
                </label>

                <input
                  className={inputCls}
                  value={form.slug}
                  placeholder="Generated automatically when empty"
                  onChange={(event) => updateForm("slug", event.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Excerpt
                </label>

                <textarea
                  className={`${inputCls} resize-y leading-7`}
                  rows={3}
                  maxLength={500}
                  value={form.excerpt}
                  placeholder="Leave empty to generate it from the Markdown"
                  onChange={(event) =>
                    updateForm("excerpt", event.target.value)
                  }
                />

                <p className="text-cream-faint text-xs mt-1 text-right">
                  {form.excerpt.length}/500
                </p>
              </div>
            </div>
          </div>

          <div className={`${sectionCls} mb-6`}>
            <div className="flex flex-wrap items-center gap-3 mb-5">
              <div>
                <h3 className="font-display font-bold text-cream text-xl">
                  Markdown editor and preview
                </h3>

                <p className="text-cream-faint font-body text-sm mt-1">
                  The preview uses the same sanitized backend renderer as the
                  public page.
                </p>
              </div>

              <span className="ml-auto text-cream-faint font-body text-xs">
                {form.markdown_content.length.toLocaleString()} characters
              </span>
            </div>

            <div className="grid xl:grid-cols-2 gap-5">
              <div>
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Markdown content
                </label>

                <textarea
                  className={`${inputCls} min-h-[650px] resize-y leading-7 font-mono text-sm`}
                  value={form.markdown_content}
                  spellCheck="false"
                  placeholder="# Lesson title&#10;&#10;## Topics&#10;&#10;Write the lesson here..."
                  onChange={(event) =>
                    updateForm("markdown_content", event.target.value)
                  }
                />
              </div>

              <div>
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Rendered preview
                </label>

                <div className="min-h-[650px] border border-gold-border rounded-xl bg-navy-light p-5 md:p-7 overflow-x-auto theme-card-shadow">
                  {previewLoading && (
                    <p className="text-cream-faint font-body">
                      Updating preview...
                    </p>
                  )}

                  {previewError && (
                    <p className="text-[var(--theme-danger-text)] font-body">{previewError}</p>
                  )}

                  {!previewLoading && !previewError && !previewHtml && (
                    <p className="text-cream-faint font-body italic">
                      Enter Markdown to display the preview.
                    </p>
                  )}

                  {!previewError && previewHtml && (
                    <article
                      className="journal-markdown"
                      dangerouslySetInnerHTML={{
                        __html: previewHtml,
                      }}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className={`${sectionCls} mb-6`}>
            <h3 className="font-display font-bold text-cream text-xl mb-5">
              Practice categories
            </h3>

            <label className="inline-flex items-center gap-3 text-cream-muted font-body mb-5 cursor-pointer">
              <input
                type="checkbox"
                checked={form.auto_detect_categories}
                onChange={(event) =>
                  updateForm("auto_detect_categories", event.target.checked)
                }
              />
              Detect categories from Markdown headings
            </label>

            {form.auto_detect_categories ? (
              <div>
                <p className="text-cream-faint text-sm font-body mb-3">
                  Currently detected:
                </p>

                <div className="flex flex-wrap gap-2">
                  {detectedCategories.length > 0 ? (
                    detectedCategories.map((category) => (
                      <span
                        key={category}
                        className="text-xs text-gold/80 border border-gold-border bg-gold/5 rounded-full px-2.5 py-1"
                      >
                        {PRACTICE_LABELS[category] || category}
                      </span>
                    ))
                  ) : (
                    <span className="text-cream-faint text-sm font-body">
                      No standard practice headings detected.
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-3">
                {PRACTICE_OPTIONS.map(([value, label]) => (
                  <label
                    key={value}
                    className="inline-flex items-center gap-2 border border-gold-border rounded-xl px-3 py-2 text-cream-muted cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={form.practice_categories.includes(value)}
                      onChange={() => togglePracticeCategory(value)}
                    />

                    {label}
                  </label>
                ))}
              </div>
            )}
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
                        className="inline-flex items-center gap-2 border border-gold-border bg-gold/5 rounded-full px-3 py-1.5 text-sm text-cream-muted"
                      >
                        <span>
                          {vocab.article ? `${vocab.article} ` : ""}

                          {vocab.german_word}

                          {vocab.english_word && (
                            <span className="text-cream-muted">
                              {" "}
                              → {vocab.english_word}
                            </span>
                          )}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeVocab(vocab.id)}
                          className="text-[var(--theme-danger-text)]/80 hover:text-[var(--theme-danger-text)] text-lg leading-none"
                          aria-label={`Remove ${vocab.german_word}`}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-cream-faint font-body text-sm">
                    No vocabulary linked yet.
                  </p>
                )}
              </div>

              <div className="border border-gold-border rounded-2xl p-4 bg-navy-light">
                <label className="block text-cream-muted font-body text-sm mb-2">
                  Search existing vocabulary
                </label>

                <input
                  className={`${inputCls} bg-input-bg mb-3`}
                  value={vocabSearch}
                  placeholder="Search German or English..."
                  onChange={(event) => setVocabSearch(event.target.value)}
                />

                <div className="border border-gold-border rounded-xl overflow-hidden bg-input-bg min-h-[150px]">
                  {vocabSearch.trim().length < 2 && (
                    <p className="text-cream-faint p-4 font-body text-sm">
                      Type at least two characters.
                    </p>
                  )}

                  {searchingVocab && (
                    <p className="text-cream-faint p-4 font-body text-sm">
                      Searching...
                    </p>
                  )}

                  {!searchingVocab &&
                    vocabSearch.trim().length >= 2 &&
                    availableVocabResults.length === 0 && (
                      <p className="text-cream-faint p-4 font-body text-sm">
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
                        {vocab.article ? `${vocab.article} ` : ""}

                        {vocab.german_word}
                      </span>

                      <span className="text-cream-muted ml-2">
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
              Private administrator notes
            </h3>

            <textarea
              className={`${inputCls} resize-y leading-7`}
              rows={5}
              value={form.admin_notes}
              placeholder="These notes are never returned by the public API or normal Markdown exports."
              onChange={(event) =>
                updateForm("admin_notes", event.target.value)
              }
            />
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

              <p className="text-cream-muted font-body text-sm mt-1">
                Search, preview, download, publish, edit, or delete lessons.
              </p>
            </div>

            <span className="ml-auto text-cream-faint text-sm">
              {pagination.total_items} result
              {pagination.total_items === 1 ? "" : "s"}
            </span>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-5 gap-3">
            <input
              className={`${inputCls} md:col-span-2`}
              value={searchInput}
              placeholder="Search title, excerpt, or Markdown..."
              onChange={(event) => setSearchInput(event.target.value)}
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
              <option value="lesson_date_desc">Newest lesson first</option>

              <option value="lesson_date_asc">Oldest lesson first</option>

              <option value="created_desc">Recently created</option>

              <option value="updated_desc">Recently updated</option>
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
          <div className="text-cream-faint font-body py-10 text-center">
            Loading journal entries...
          </div>
        )}

        {!loading && (
          <div className="grid gap-4">
            {entries.map((entry) => {
              const practiceLabels = getPracticeLabels(entry);

              const isBusy =
                actionId === entry.id || loadingDetailId === entry.id;

              return (
                <article
                  key={entry.id}
                  className="border border-gold-border rounded-2xl p-5 md:p-6 bg-navy-light theme-card-shadow hover:border-gold/50 transition-colors"
                >
                  <div className="flex flex-wrap items-start gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap gap-2 items-center mb-2">
                        <span className="text-gold text-xs uppercase tracking-[0.18em] font-body">
                          {entry.lesson_date}
                        </span>

                        {entry.course_week && (
                          <span className="text-cream-muted text-xs border border-gold-border rounded-full px-2 py-0.5">
                            Week {entry.course_week}
                          </span>
                        )}

                        <span
                          className={
                            entry.is_published
                              ? "text-[var(--theme-success-text)] text-xs border border-[var(--theme-success-border)] bg-[var(--theme-success-bg)] rounded-full px-2.5 py-1"
                              : "text-gold text-xs border border-gold-border bg-gold/5 rounded-full px-2.5 py-1"
                          }
                        >
                          {entry.is_published ? "Published" : "Private"}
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
                        onClick={() => openPreview(entry)}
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
                        {loadingDetailId === entry.id ? "Loading..." : "Edit"}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => togglePublication(entry)}
                        className={secondaryBtn}
                      >
                        {actionId === entry.id
                          ? "Working..."
                          : entry.is_published
                            ? "Make private"
                            : "Publish"}
                      </button>

                      {entry.is_published && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            if (!confirmDiscardChanges()) {
                              return;
                            }

                            window.open(
                              `/course-journal/${entry.slug}`,
                              "_blank",
                              "noopener,noreferrer",
                            );
                          }}
                          className={secondaryBtn}
                        >
                          Public page
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy || downloading}
                        onClick={() => downloadMarkdown(entry.id, entry)}
                        className={secondaryBtn}
                      >
                        Download
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => deleteEntry(entry)}
                        className={dangerBtn}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {entry.excerpt && (
                    <p className="text-cream-muted font-body leading-7 mt-4 line-clamp-3">
                      {entry.excerpt}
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
                      {entry.vocab_items.slice(0, 8).map((vocab) => (
                        <span
                          key={vocab.id}
                          className="text-xs text-cream-muted border border-gold-border rounded-full px-2.5 py-1"
                        >
                          {vocab.article ? `${vocab.article} ` : ""}

                          {vocab.german_word}
                        </span>
                      ))}

                      {entry.vocab_items.length > 8 && (
                        <span className="text-xs text-cream-faint px-2.5 py-1">
                          +{entry.vocab_items.length - 8} more
                        </span>
                      )}
                    </div>
                  )}

                  {entry.source_filename && (
                    <div className="text-cream-faint font-body text-xs mt-4">
                      Source: {entry.source_filename}
                    </div>
                  )}

                  <div className="text-cream-faint font-body text-xs mt-5">
                    Last updated:{" "}
                    {entry.updated_at
                      ? new Date(entry.updated_at).toLocaleString()
                      : "Unknown"}
                  </div>
                </article>
              );
            })}

            {entries.length === 0 && (
              <div className="border border-gold-border rounded-2xl p-12 text-center bg-navy-light">
                <p className="text-cream-faint font-body italic">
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
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className={secondaryBtn}
            >
              Previous
            </button>

            <span className="text-cream-muted font-body text-sm">
              Page {pagination.page} of {pagination.total_pages}
            </span>

            <button
              type="button"
              disabled={!pagination.has_next}
              onClick={() => setPage((current) => current + 1)}
              className={secondaryBtn}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <PreviewModal
        entry={previewEntry}
        loading={previewModalLoading}
        onClose={closePreview}
        onEdit={startEdit}
      />
    </div>
  );
}