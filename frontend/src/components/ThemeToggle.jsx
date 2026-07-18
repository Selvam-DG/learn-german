import { useTheme } from "../hooks/useTheme";

export default function ThemeToggle({
  mobile = false,
  onToggle,
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  function handleToggle() {
    toggleTheme();
    onToggle?.();
  }

  if (mobile) {
    return (
      <button
        type="button"
        onClick={handleToggle}
        className="
          flex w-full items-center justify-between
          rounded-xl border border-gold-border
          bg-gold/5 px-4 py-3
          font-body font-semibold text-cream
          transition-all duration-200
          hover:border-gold hover:bg-gold/10
          focus:outline-none focus:ring-2 focus:ring-gold/30
        "
        aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      >
        <span>Theme</span>

        <span className="flex items-center gap-2 text-sm text-cream/70">
          <span aria-hidden="true">
            {isDark ? "☀️" : "🌙"}
          </span>

          {isDark ? "Light mode" : "Dark mode"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className="
        inline-flex h-10 items-center gap-2
        rounded-lg border border-gold-border
        bg-gold/5 px-3
        font-body text-sm font-semibold text-cream
        transition-all duration-200
        hover:border-gold hover:bg-gold/10
        focus:outline-none focus:ring-2 focus:ring-gold/30
      "
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "light" : "dark"} theme`}
    >
      <span aria-hidden="true">
        {isDark ? "☀️" : "🌙"}
      </span>

      <span className="hidden lg:inline">
        {isDark ? "Light" : "Dark"}
      </span>
    </button>
  );
}