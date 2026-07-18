import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../api";

export default function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setErr("");
    setSubmitting(true);

    try {
      await login(username.trim(), password);
      navigate("/admin");
    } catch (error) {
      setErr(error.message || "Login failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const inputCls = `
    theme-input
    w-full rounded-xl
    border border-gold-border
    bg-input-bg
    px-4 py-3
    font-body text-base text-cream
    outline-none
    focus:border-gold
    focus:ring-2 focus:ring-gold/15
  `;

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-6 pt-16 text-cream">
      <div className="pointer-events-none fixed inset-0 bg-radial-gold" />

      <form
        onSubmit={submit}
        className="
          theme-card-shadow
          relative w-full max-w-md
          rounded-3xl border border-gold-border
          bg-navy-light p-6 sm:p-8
        "
      >
        <div className="mb-7">
          <p className="mb-2 font-body text-xs font-semibold uppercase tracking-[0.18em] text-gold">
            Wortschatz Administration
          </p>

          <h1 className="font-display text-3xl font-bold text-cream">
            Admin Login
          </h1>

          <p className="mt-2 font-body text-base leading-7 text-cream-muted">
            Sign in to manage vocabulary, stories, and course-journal lessons.
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="username"
              className="mb-2 block font-body text-sm text-cream-muted"
            >
              Username
            </label>

            <input
              id="username"
              name="username"
              autoComplete="username"
              className={inputCls}
              placeholder="Enter your username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block font-body text-sm text-cream-muted"
            >
              Password
            </label>

            <input
              id="password"
              name="password"
              autoComplete="current-password"
              className={inputCls}
              placeholder="Enter your password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </div>
        </div>

        {err && (
          <p
            role="alert"
            className="
              mt-4 rounded-xl
              border border-[var(--theme-danger-border)]
              bg-[var(--theme-danger-bg)] px-4 py-3
              font-body text-sm text-[var(--theme-danger-text)]
            "
          >
            {err}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary mt-6 w-full"
        >
          {submitting ? "Signing in..." : "Login"}
        </button>
      </form>
    </div>
  );
}