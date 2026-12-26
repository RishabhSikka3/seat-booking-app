import { useId, useState, type FormEvent } from "react";
import { useAuth } from "./useAuth";
import type { UserRole } from "../../shared/types";

export function AuthScreen() {
  const { login, signUp } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [role, setRole] = useState<UserRole>("customer");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const headingId = useId();

  function changeRole(nextRole: UserRole) {
    setRole(nextRole);
    if (nextRole === "admin") setMode("signin");
    setError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "signup") {
        if (password.length < 8) {
          throw new Error("Use a password with at least 8 characters.");
        }
        if (password !== confirmPassword) {
          throw new Error("Those passwords do not match.");
        }
        await signUp(name, email, password);
      } else {
        await login(email, password, role);
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "We couldn't complete that request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page app-shell">
      <header className="topbar u-flex u-items-center u-between">
        <a
          className="brand type-brand u-flex u-items-center"
          href="#auth"
          aria-label="Wayfare home"
        >
          <span className="brand-mark" aria-hidden="true">
            W
          </span>
          <span>
            wayfare<span className="brand-period">.</span>
          </span>
        </a>
        <span className="auth-header-note type-small">
          YOUR JOURNEY STARTS HERE
        </span>
      </header>

      <section className="auth-layout" id="auth">
        <div className="auth-intro">
          <div className="eyebrow type-eyebrow">A BETTER WAY TO GET THERE</div>
          <h1 className="type-display">
            The good part starts before you arrive.
          </h1>
          <p className="auth-lede type-body">
            Find your next ride, choose your seat, and leave the little details
            to us.
          </p>
          <div className="auth-route-preview">
            <div className="section-kicker type-eyebrow">ON THE ROAD TODAY</div>
            <div className="auth-route u-flex u-items-center">
              <span className="type-label">Bengaluru</span>
              <span className="route-line" aria-hidden="true">
                <span>→</span>
              </span>
              <span className="type-label">Whitefield</span>
            </div>
            <div className="auth-route-meta type-small">
              Volvo 9400 <span>·</span> 9:30 PM <span>·</span> 40 seats
            </div>
          </div>
        </div>

        <section className="auth-panel panel" aria-labelledby={headingId}>
          <div className="auth-panel-heading">
            <div className="section-kicker type-eyebrow">WAYFARE ACCOUNT</div>
            <h2 className="type-heading" id={headingId}>
              {mode === "signin" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="type-small">
              {mode === "signin"
                ? "Sign in to choose your next seat."
                : "Join Wayfare and find your next ride."}
            </p>
          </div>

          <div className="auth-segments u-flex" aria-label="Account type">
            <button
              className={`auth-segment type-label${role === "customer" ? " is-active" : ""}`}
              type="button"
              onClick={() => changeRole("customer")}
              aria-pressed={role === "customer"}
            >
              Customer
            </button>
            <button
              className={`auth-segment type-label${role === "admin" ? " is-active" : ""}`}
              type="button"
              onClick={() => changeRole("admin")}
              aria-pressed={role === "admin"}
            >
              Admin
            </button>
          </div>

          <div className="auth-mode u-flex" aria-label="Sign-in mode">
            <button
              className={`auth-mode-button type-small${mode === "signin" ? " is-active" : ""}`}
              type="button"
              onClick={() => {
                setMode("signin");
                setError(null);
              }}
            >
              Sign in
            </button>
            <button
              className={`auth-mode-button type-small${mode === "signup" ? " is-active" : ""}`}
              type="button"
              onClick={() => {
                setRole("customer");
                setMode("signup");
                setError(null);
              }}
            >
              Sign up
            </button>
          </div>

          {role === "admin" && mode === "signin" && (
            <div className="demo-credentials type-caption">
              Admin accounts are provisioned on the server. Use your assigned
              administrator credentials.
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <label className="form-field type-small">
                Full name
                <input
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Your name"
                  required
                />
              </label>
            )}
            <label className="form-field type-small">
              Email address
              <input
                autoComplete="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
              />
            </label>
            <label className="form-field type-small">
              Password
              <input
                autoComplete={
                  mode === "signin" ? "current-password" : "new-password"
                }
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={
                  mode === "signup" ? "At least 8 characters" : "Your password"
                }
                minLength={mode === "signup" ? 8 : undefined}
                required
              />
            </label>
            {mode === "signup" && (
              <label className="form-field type-small">
                Confirm password
                <input
                  autoComplete="new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Enter it again"
                  minLength={8}
                  required
                />
              </label>
            )}
            {error && (
              <div className="auth-error type-small" role="alert">
                {error}
              </div>
            )}
            <button
              className="continue-button type-button auth-submit"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : "Create account"}
              <span aria-hidden="true">→</span>
            </button>
          </form>
          <p className="auth-demo-note type-caption">
            Your session is held in an HttpOnly cookie. Account credentials are
            verified by the server.
          </p>
        </section>
      </section>
    </main>
  );
}
