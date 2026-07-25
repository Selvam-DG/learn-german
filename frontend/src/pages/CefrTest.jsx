// src/pages/CefrTest.jsx
import { useEffect, useRef, useState } from "react";
import {
  getCefrLevels,
  startCefrTest,
  submitCefrTest,
  ApiError,
} from "../api";


const LEVELS = ["A1", "A2", "B1", "B1+", "B2", "C1", "C2"];

// Minutes allowed per level — higher levels get more time.
const LEVEL_DURATION_MIN = {
  A1: 15, A2: 15, B1: 20, "B1+": 20, B2: 25, C1: 25, C2: 30,
};

const PASS_THRESHOLD = 60;

function shuffleArray(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function formatTime(totalSeconds) {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0");
  const s = Math.floor(totalSeconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

export default function CefrTest() {
  const [stage, setStage] = useState("intro"); // 'intro' | 'test' | 'result'
  const [levels, setLevels] = useState([]);
  const [level, setLevel] = useState(null);

  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const timerRef = useRef(null);
  const submitRef = useRef(null); // avoids stale closures inside setInterval

  // ---- load level list -----------------------------------------------------
  useEffect(() => {
    getCefrLevels()
      .then((data) => setLevels(Array.isArray(data) ? data : []))
      .catch(() => setError("Could not load levels. Please try again."));
  }, []);

  // ---- block leaving mid-test (refresh/close tab + back button) -----------
  useEffect(() => {
    if (stage !== "test") return;

    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);

    const onPopState = () => {
      window.history.pushState(null, "", window.location.href);
      window.alert("You can't leave the page while the test is in progress. Submit or wait for time to run out.");
    };
    window.history.pushState(null, "", window.location.href);
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("popstate", onPopState);
    };
  }, [stage]);

  // ---- countdown timer -------------------------------------------------------
  useEffect(() => {
    if (stage !== "test") return;
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          submitRef.current?.(); // auto-submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [stage]);

  // ---- actions ---------------------------------------------------------------
  const startTest = async (chosenLevel) => {
    setLoading(true);
    setError(null);
    try {
      const data = await startCefrTest(chosenLevel);
      setLevel(chosenLevel);
      setQuestions(shuffleArray(data.questions));
      setAnswers({});
      setCurrentIndex(0);
      setResult(null);
      setTimeLeft(LEVEL_DURATION_MIN[chosenLevel] * 60);
      setStage("test");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start the test.");
    } finally {
      setLoading(false);
    }
  };

  const selectAnswer = (questionId, value) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const submitTest = async () => {
    clearInterval(timerRef.current);
    setLoading(true);
    setError(null);
    try {
      const payload = questions.map((q) => ({
        question_id: q.id,
        answer: answers[q.id] ?? null,
      }));
      const data = await submitCefrTest(payload);
      setResult(data);
      setStage("result");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not submit the test.");
    } finally {
      setLoading(false);
    }
  };
  submitRef.current = submitTest;

  const retryTest = () => startTest(level);
  const chooseAnotherLevel = () => {
    setStage("intro");
    setQuestions([]);
    setResult(null);
  };

  // =============================================================================
  // INTRO
  // =============================================================================
  if (stage === "intro") {
    return (
      <div className="min-h-screen p-5 mt-6 cefr-test cefr-test--intro ">
        <header className="cefr-intro__header">
          <span className="cefr-intro__eyebrow">Self-assessment</span>
          <h1>Check your German level</h1>
          <p>
            Answer 20 questions to find out where you stand on the CEFR scale,
            from A1 (beginner) to C2 (proficient).
          </p>
        </header>

        <section className="cefr-intro__rules">
          <h2>Before you start</h2>
          <ul>
            <li>The test is timed — the clock starts as soon as you pick a level.</li>
            <li>You'll answer one question at a time; use the sidebar to jump between questions or revisit earlier ones.</li>
            <li>You can't leave, refresh, or navigate away once the test starts — doing so discards your progress.</li>
            <li>You need 60% or higher to pass. If you don't pass, you can retry immediately with a new set of questions.</li>
          </ul>
        </section>

        <section className="cefr-intro__levels">
          <h2>Choose your level</h2>
          <div className="cefr-intro__level-grid">
            {LEVELS.map((lvl) => {
              const info = levels.find((l) => l.level === lvl);
              const count = info?.available_questions ?? info?.available_question ?? 0;
              const disabled = loading || count < 20;
              return (
                <button
                  key={lvl}
                  className="cefr-level-card"
                  onClick={() => startTest(lvl)}
                  disabled={disabled}
                >
                  <span className="cefr-level-card__code">{lvl}</span>
                  <span className="cefr-level-card__duration">{LEVEL_DURATION_MIN[lvl]} min</span>
                  {disabled && <span className="cefr-level-card__note">Not available yet</span>}
                </button>
              );
            })}
          </div>
        </section>

        {error && <p className="cefr-test__error">{error}</p>}
      </div>
    );
  }

  // =============================================================================
  // TEST — one question at a time, sidebar navigator, timer
  // =============================================================================
  if (stage === "test") {
    const question = questions[currentIndex];
    const answeredCount = Object.keys(answers).length;
    const isLast = currentIndex === questions.length - 1;
    const lowTime = timeLeft <= 60;

    return (
      <div className="cefr-test cefr-test--active">
        <aside className="cefr-sidebar">
          <div className={`cefr-timer ${lowTime ? "cefr-timer--low" : ""}`}>
            {formatTime(timeLeft)}
          </div>
          <p className="cefr-sidebar__progress">{answeredCount}/{questions.length} answered</p>
          <div className="cefr-sidebar__grid">
            {questions.map((q, idx) => (
              <button
                key={q.id}
                className={[
                  "cefr-qnum",
                  idx === currentIndex ? "cefr-qnum--current" : "",
                  answers[q.id] !== undefined ? "cefr-qnum--answered" : "",
                ].join(" ")}
                onClick={() => setCurrentIndex(idx)}
              >
                {idx + 1}
              </button>
            ))}
          </div>
          <button className="cefr-submit-btn" onClick={submitTest} disabled={loading}>
            {loading ? "Submitting…" : "Submit test"}
          </button>
        </aside>

        <main className="cefr-question-panel">
          <p className="cefr-question-panel__meta">
            {level} · Question {currentIndex + 1} of {questions.length}
          </p>
          <h2 className="cefr-question-panel__text">{question.question_text}</h2>

          {question.question_type === "mcq" && (
            <div className="cefr-options">
              {question.options.map((opt) => (
                <label key={opt} className="cefr-option">
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    checked={answers[question.id] === opt}
                    onChange={() => selectAnswer(question.id, opt)}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          )}

          {question.question_type === "true_false" && (
            <div className="cefr-options">
              {["true", "false"].map((opt) => (
                <label key={opt} className="cefr-option">
                  <input
                    type="radio"
                    name={`q-${question.id}`}
                    checked={answers[question.id] === opt}
                    onChange={() => selectAnswer(question.id, opt)}
                  />
                  <span>{opt === "true" ? "True" : "False"}</span>
                </label>
              ))}
            </div>
          )}

          {question.question_type === "fill_blank" && (
            <input
              type="text"
              className="cefr-fill-input"
              value={answers[question.id] || ""}
              onChange={(e) => selectAnswer(question.id, e.target.value)}
              placeholder="Type your answer"
            />
          )}

          <div className="cefr-question-panel__nav">
            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
            >
              ← Previous
            </button>
            {isLast ? (
              <button className="cefr-submit-btn" onClick={submitTest} disabled={loading}>
                {loading ? "Submitting…" : "Submit test"}
              </button>
            ) : (
              <button onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}>
                Next →
              </button>
            )}
          </div>

          {error && <p className="cefr-test__error">{error}</p>}
        </main>
      </div>
    );
  }

  // =============================================================================
  // RESULT
  // =============================================================================
  if (stage === "result" && result) {
    const passed = result.score_percent >= PASS_THRESHOLD;
    return (
      <div className="cefr-test cefr-test--result">
        <div className={`cefr-score-banner ${passed ? "cefr-score-banner--pass" : "cefr-score-banner--fail"}`}>
          <span className="cefr-score-banner__level">{level}</span>
          <span className="cefr-score-banner__score">
            {result.correct_count} / {result.total_questions} correct
          </span>
          <span className="cefr-score-banner__percent">{result.score_percent}%</span>
          <span className="cefr-score-banner__verdict">
            {passed ? "Passed" : `Not passed — need ${PASS_THRESHOLD}%+`}
          </span>
        </div>

        {result.topics_to_improve?.length > 0 && (
          <div className="cefr-weak-topics">
            <h3>Topics to review</h3>
            <ul>{result.topics_to_improve.map((t) => <li key={t}>{t}</li>)}</ul>
          </div>
        )}

        <div className="cefr-review">
          <h3>Review your answers</h3>
          {result.review.map((r, idx) => (
            <div
              key={r.question_id}
              className={`cefr-review-item ${r.is_correct ? "cefr-review-item--correct" : "cefr-review-item--incorrect"}`}
            >
              <div className="cefr-review-item__header">
                <span className="cefr-review-item__num">{idx + 1}</span>
                <span className={`cefr-review-item__badge ${r.is_correct ? "badge-correct" : "badge-incorrect"}`}>
                  {r.is_correct ? "✓ Correct" : "🚩 Incorrect"}
                </span>
              </div>
              <p className="cefr-review-item__question">{r.question_text}</p>
              <p className="cefr-review-item__answer">
                Your answer: <strong>{r.your_answer ?? "(blank)"}</strong>
              </p>
              {!r.is_correct && (
                <p className="cefr-review-item__correct">
                  Correct answer: <strong>{r.correct_answer}</strong>
                </p>
              )}
              {r.explanation && <p className="cefr-review-item__explanation">{r.explanation}</p>}
            </div>
          ))}
        </div>

        <div className="cefr-result-actions">
          <button className="cefr-submit-btn" onClick={retryTest} disabled={loading}>
            {passed ? "Take it again" : "Retry test"}
          </button>
          <button onClick={chooseAnotherLevel}>Choose a different level</button>
        </div>
      </div>
    );
  }

  return null;
}