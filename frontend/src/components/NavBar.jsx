import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
} from "react-router-dom";
import ThemeToggle from "./ThemeToggle";
import {
  isLoggedIn as hasAuthToken,
  clearTokens,
} from "../api";

const LEARN_LINKS = [
  {
    to: "/vocabulary",
    label: "Vocabulary",
    description: "Browse German-English words",
  },
  {
    to: "/learn",
    label: "Daily Practice",
    description: "Practice vocabulary exercises",
  },
  {
    to: "/cefr-test",
    label: "CEFR Test ",
    description: "Check your German level",
  },
  {
    to: "/stories",
    label: "Stories",
    description: "Read daily German stories",
  },
  {
    to: "/course-journal",
    label: "B2 Journal",
    description: "Review Berufssprache lessons",
  },
];

function MenuIcon({ open }) {
  return (
    <span className="relative block h-5 w-6" aria-hidden="true">
      <span
        className={`
          absolute left-0 top-0 h-0.5 w-6 rounded-full bg-current
          transition-all duration-300
          ${open ? "translate-y-[9px] rotate-45" : ""}
        `}
      />

      <span
        className={`
          absolute left-0 top-[9px] h-0.5 w-6 rounded-full bg-current
          transition-all duration-300
          ${open ? "opacity-0" : "opacity-100"}
        `}
      />

      <span
        className={`
          absolute left-0 top-[18px] h-0.5 w-6 rounded-full bg-current
          transition-all duration-300
          ${open ? "-translate-y-[9px] -rotate-45" : ""}
        `}
      />
    </span>
  );
}

function ChevronIcon({ open }) {
  return (
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={`
        h-4 w-4 transition-transform duration-200
        ${open ? "rotate-180" : ""}
      `}
      aria-hidden="true"
    >
      <path
        d="M5 7.5L10 12.5L15 7.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function NavBar() {
  const [scrolled, setScrolled] = useState(false);
  const [authenticated, setAuthenticated] = useState(
    hasAuthToken(),
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopLearnOpen, setDesktopLearnOpen] =
    useState(false);
  const [mobileLearnOpen, setMobileLearnOpen] =
    useState(false);

  const desktopDropdownRef = useRef(null);

  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === "/";
  const solid = scrolled || !isHome || mobileOpen;

  useEffect(() => {
    setAuthenticated(hasAuthToken());

    setMobileOpen(false);
    setDesktopLearnOpen(false);
    setMobileLearnOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 20);
    }

    handleScroll();

    window.addEventListener("scroll", handleScroll);

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        desktopDropdownRef.current &&
        !desktopDropdownRef.current.contains(event.target)
      ) {
        setDesktopLearnOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setDesktopLearnOpen(false);
        setMobileOpen(false);
        setMobileLearnOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick,
      );
      document.removeEventListener(
        "keydown",
        handleEscape,
      );
    };
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen
      ? "hidden"
      : "";

    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function handleLogout() {
    clearTokens();
    setAuthenticated(false);
    setMobileOpen(false);
    navigate("/");
  }

  function isLearnRouteActive() {
    return LEARN_LINKS.some(
      ({ to }) =>
        location.pathname === to ||
        location.pathname.startsWith(`${to}/`),
    );
  }

  const desktopLinkClass = ({ isActive }) => `
    relative inline-flex items-center py-2
    font-body text-[0.95rem] tracking-[0.05em]
    transition-colors duration-200
    ${
      isActive
        ? "text-gold"
        : "text-cream/65 hover:text-cream"
    }
    after:absolute after:bottom-0 after:left-0
    after:h-px after:bg-gold
    after:transition-all after:duration-200
    ${isActive ? "after:w-full" : "after:w-0"}
  `;

  const learnActive = isLearnRouteActive();

  return (
    <>
      <nav
        className={`
          fixed inset-x-0 top-0 z-50
          border-b
          transition-all duration-300
          ${
            solid
              ? "border-gold-border bg-navy/95 shadow-lg shadow-black/10 backdrop-blur-xl"
              : "border-transparent bg-transparent"
          }
        `}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center px-5 sm:px-6 lg:h-[72px] lg:px-8">
          <Link
            to="/"
            className="
              shrink-0 font-display text-2xl font-black
              tracking-[0.04em] text-gold
              transition-colors hover:text-gold-light
            "
          >
            Wortschatz
          </Link>

          {/* Desktop and tablet navigation */}
          <div className="ml-auto hidden items-center gap-7 md:flex">
            <NavLink
              to="/"
              end
              className={desktopLinkClass}
            >
              Home
            </NavLink>

            <div
              ref={desktopDropdownRef}
              className="relative"
            >
              <button
                type="button"
                onClick={() =>
                  setDesktopLearnOpen((open) => !open)
                }
                className={`
                  relative inline-flex items-center gap-1.5 py-2
                  font-body text-[0.95rem] tracking-[0.05em]
                  transition-colors duration-200
                  ${
                    learnActive || desktopLearnOpen
                      ? "text-gold"
                      : "text-cream/65 hover:text-cream"
                  }
                  after:absolute after:bottom-0 after:left-0
                  after:h-px after:bg-gold
                  after:transition-all after:duration-200
                  ${
                    learnActive
                      ? "after:w-full"
                      : "after:w-0"
                  }
                `}
                aria-expanded={desktopLearnOpen}
                aria-haspopup="menu"
              >
                Learn
                <ChevronIcon open={desktopLearnOpen} />
              </button>

              {desktopLearnOpen && (
                <div
                  className="
                    absolute right-0 top-full mt-3 w-72
                    overflow-hidden rounded-2xl
                    border border-gold-border
                    bg-navy-light p-2
                    shadow-2xl shadow-black/30
                  "
                  role="menu"
                >
                  {LEARN_LINKS.map(
                    ({ to, label, description }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() =>
                          setDesktopLearnOpen(false)
                        }
                        className={({ isActive }) => `
                          block rounded-xl px-4 py-3
                          transition-colors duration-200
                          ${
                            isActive
                              ? "bg-gold/15"
                              : "hover:bg-gold/10"
                          }
                        `}
                        role="menuitem"
                      >
                        {({ isActive }) => (
                          <>
                            <div
                              className={`
                                font-display font-bold
                                ${
                                  isActive
                                    ? "text-gold-light"
                                    : "text-cream"
                                }
                              `}
                            >
                              {label}
                            </div>

                            <div className="mt-1 font-body text-sm text-cream/45">
                              {description}
                            </div>
                          </>
                        )}
                      </NavLink>
                    ),
                  )}
                </div>
              )}
            </div>

            <ThemeToggle />
            {authenticated ? (
              <>
                <NavLink
                  to="/admin"
                  className={desktopLinkClass}
                >
                  Admin
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="
                    rounded-lg border border-red-400/35
                    bg-red-500/10 px-4 py-2
                    font-body text-xs font-semibold uppercase
                    tracking-[0.12em] text-red-300
                    transition-all duration-200
                    hover:border-red-400/60
                    hover:bg-red-500/20
                    hover:text-red-200
                    focus:outline-none
                    focus:ring-2 focus:ring-red-400/30
                  "
                >
                  Logout
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) => `
                  rounded-lg border px-4 py-2
                  font-body text-xs font-semibold uppercase
                  tracking-[0.12em]
                  transition-all duration-200
                  ${
                    isActive
                      ? "border-gold bg-gold text-navy"
                      : `
                        border-gold-border
                        bg-gold/5 text-gold-light
                        hover:border-gold
                        hover:bg-gold/15
                      `
                  }
                `}
              >
                Login
              </NavLink>
            )}
          </div>

          {/* Mobile menu button */}
          <button
            type="button"
            onClick={() =>
              setMobileOpen((open) => !open)
            }
            className="
              ml-auto inline-flex h-10 w-10
              items-center justify-center rounded-lg
              border border-gold-border
              bg-gold/5 text-gold-light
              transition-all duration-200
              hover:border-gold hover:bg-gold/15
              focus:outline-none
              focus:ring-2 focus:ring-gold/30
              md:hidden
            "
            aria-label={
              mobileOpen
                ? "Close navigation menu"
                : "Open navigation menu"
            }
            aria-expanded={mobileOpen}
          >
            <MenuIcon open={mobileOpen} />
          </button>
        </div>
      </nav>

      {/* Mobile navigation panel */}
      <div
        className={`
          fixed inset-0 z-40 md:hidden
          transition-all duration-300
          ${
            mobileOpen
              ? "visible opacity-100"
              : "invisible opacity-0"
          }
        `}
      >
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => setMobileOpen(false)}
          className="
            absolute inset-0 bg-black/55
            backdrop-blur-sm
          "
        />

        <div
          className={`
            absolute right-0 top-16
            h-[calc(100dvh-4rem)] w-full
            max-w-sm overflow-y-auto
            border-l border-gold-border
            bg-navy-light px-5 py-6
            shadow-2xl shadow-black/40
            transition-transform duration-300
            ${
              mobileOpen
                ? "translate-x-0"
                : "translate-x-full"
            }
          `}
        >
          <div className="space-y-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `
                flex items-center justify-between
                rounded-xl border px-4 py-3
                font-display text-lg font-bold
                transition-colors
                ${
                  isActive
                    ? `
                      border-gold/50
                      bg-gold/15 text-gold-light
                    `
                    : `
                      border-transparent
                      text-cream
                      hover:border-gold-border
                      hover:bg-gold/10
                    `
                }
              `}
            >
              Home
            </NavLink>

            <div className="rounded-xl border border-gold-border">
              <button
                type="button"
                onClick={() =>
                  setMobileLearnOpen((open) => !open)
                }
                className={`
                  flex w-full items-center justify-between
                  rounded-xl px-4 py-3 text-left
                  font-display text-lg font-bold
                  transition-colors
                  ${
                    learnActive
                      ? "text-gold-light"
                      : "text-cream"
                  }
                `}
                aria-expanded={mobileLearnOpen}
              >
                Learn
                <ChevronIcon open={mobileLearnOpen} />
              </button>

              <div
                className={`
                  grid overflow-hidden
                  transition-all duration-300
                  ${
                    mobileLearnOpen
                      ? "grid-rows-[1fr]"
                      : "grid-rows-[0fr]"
                  }
                `}
              >
                <div className="min-h-0">
                  <div className="space-y-1 border-t border-gold-border p-2">
                    {LEARN_LINKS.map(
                      ({ to, label, description }) => (
                        <NavLink
                          key={to}
                          to={to}
                          className={({ isActive }) => `
                            block rounded-lg px-3 py-3
                            transition-colors
                            ${
                              isActive
                                ? "bg-gold/15"
                                : "hover:bg-gold/10"
                            }
                          `}
                        >
                          {({ isActive }) => (
                            <>
                              <div
                                className={`
                                  font-body font-semibold
                                  ${
                                    isActive
                                      ? "text-gold-light"
                                      : "text-cream/85"
                                  }
                                `}
                              >
                                {label}
                              </div>

                              <div className="mt-0.5 text-sm text-cream/40">
                                {description}
                              </div>
                            </>
                          )}
                        </NavLink>
                      ),
                    )}
                  </div>
                </div>
              </div>
            </div>

            <ThemeToggle mobile />
            {authenticated ? (
              <>
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `
                    flex items-center justify-between
                    rounded-xl border px-4 py-3
                    font-display text-lg font-bold
                    transition-colors
                    ${
                      isActive
                        ? `
                          border-gold/50
                          bg-gold/15 text-gold-light
                        `
                        : `
                          border-transparent text-cream
                          hover:border-gold-border
                          hover:bg-gold/10
                        `
                    }
                  `}
                >
                  Admin
                </NavLink>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="
                    mt-4 flex w-full items-center
                    justify-center rounded-xl
                    border border-red-400/40
                    bg-red-500/10 px-4 py-3
                    font-body font-semibold text-red-300
                    transition-colors
                    hover:border-red-400/70
                    hover:bg-red-500/20
                    hover:text-red-200
                  "
                >
                  Logout
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className={({ isActive }) => `
                  mt-4 flex items-center justify-center
                  rounded-xl border px-4 py-3
                  font-body font-semibold
                  transition-colors
                  ${
                    isActive
                      ? `
                        border-gold bg-gold
                        text-navy
                      `
                      : `
                        border-gold/60
                        bg-gold/10 text-gold-light
                        hover:border-gold
                        hover:bg-gold/20
                      `
                  }
                `}
              >
                Login
              </NavLink>
            )}
          </div>
        </div>
      </div>
    </>
  );
}