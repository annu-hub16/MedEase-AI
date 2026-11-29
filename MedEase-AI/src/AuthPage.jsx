import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  HeartPulse,
  ShieldCheck,
  LockKeyhole,
  Mail,
  UserRound,
} from "lucide-react";
import { api } from "./api";
import "./AuthPage.css";

function AuthPage({ initialMode = "login", onSuccess, onBack }) {
  const [mode, setMode] = useState(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isRegister = mode === "register";

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (isRegister && password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    if (isRegister && password.length < 10) {
      setError("Use a password with at least 10 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = isRegister
        ? { displayName: displayName.trim(), email: email.trim(), password }
        : { email: email.trim(), password };
      const result = await api(`/auth/${mode}`, { method: "POST", body: payload });
      onSuccess(result.user);
    } catch (requestError) {
      setError(requestError.message || "Unable to authenticate. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
  }

  return (
    <main className="auth-page">
      <div className="auth-topbar">
        <a className="auth-brand" href="#home" onClick={(event) => { event.preventDefault(); onBack(); }}>
          <span className="auth-brand-icon"><HeartPulse size={24} /></span>
          <span>MedEase <b>AI</b></span>
        </a>
        <button className="auth-back-button" type="button" onClick={onBack}>
          <ArrowLeft size={16} /> Back to home
        </button>
      </div>

      <div className="auth-main">
        <section className="auth-intro">
          <div className="auth-intro-badge"><ShieldCheck size={16} /> Your health, organized</div>
          <h1>{isRegister ? "A simpler way to manage your health." : "Welcome back to MedEase AI."}</h1>
          <p>
            Keep your medical documents, medication reminders and language preferences
            together in one private account.
          </p>
          <div className="auth-security-note">
            <LockKeyhole size={18} />
            <span>Your account is protected with password hashing and secure server-side sessions.</span>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-card-heading">
            <span className="auth-card-icon"><HeartPulse size={22} /></span>
            <div>
              <h2 id="auth-title">{isRegister ? "Create your account" : "Sign in"}</h2>
              <p>{isRegister ? "Get started with your personal health space." : "Enter your account details to continue."}</p>
            </div>
          </div>

          <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode">
            <button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? "selected" : ""} onClick={() => switchMode("login")}>Log in</button>
            <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? "selected" : ""} onClick={() => switchMode("register")}>Create account</button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && (
              <label>
                <span>Full name</span>
                <div className="auth-input-wrap">
                  <UserRound size={18} />
                  <input
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    value={displayName}
                    onChange={(event) => setDisplayName(event.target.value)}
                    maxLength={80}
                    required
                  />
                </div>
              </label>
            )}

            <label>
              <span>Email address</span>
              <div className="auth-input-wrap">
                <Mail size={18} />
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  maxLength={254}
                  required
                />
              </div>
            </label>

            <label>
              <span>Password</span>
              <div className="auth-input-wrap">
                <LockKeyhole size={18} />
                <input
                  type="password"
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  placeholder={isRegister ? "At least 10 characters" : "Your password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  maxLength={128}
                  required
                />
              </div>
            </label>

            {isRegister && (
              <label>
                <span>Confirm password</span>
                <div className="auth-input-wrap">
                  <LockKeyhole size={18} />
                  <input
                    type="password"
                    autoComplete="new-password"
                    placeholder="Enter your password again"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    maxLength={128}
                    required
                  />
                </div>
              </label>
            )}

            {error && <div className="auth-error" role="alert">{error}</div>}

            <button className="auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Please wait..." : isRegister ? "Create account" : "Log in"}
              {!submitting && <ArrowRight size={17} />}
            </button>
          </form>

          <p className="auth-switch-copy">
            {isRegister ? "Already have an account?" : "New to MedEase AI?"}{" "}
            <button type="button" onClick={() => switchMode(isRegister ? "login" : "register")}>
              {isRegister ? "Log in" : "Create an account"}
            </button>
          </p>
          <p className="auth-disclaimer">MedEase AI is a personal health organization tool, not a substitute for professional medical advice.</p>
        </section>
      </div>
    </main>
  );
}

export default AuthPage;
