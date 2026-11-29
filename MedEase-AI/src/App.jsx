import { useEffect, useState } from "react";
import Dashboard from "./Dashboard";
import AuthPage from "./AuthPage";
import { api, ApiError } from "./api";
import {
  Activity,
  ArrowRight,
  ShieldCheck,
  FileText,
  Clock,
  Languages,
  HeartPulse,
  Upload,
  Bell,
  CheckCircle2,
  Menu,
  X,
} from "lucide-react";
import "./App.css";

function App() {
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [authServiceError, setAuthServiceError] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    function handleExpiredSession() {
      setUser(null);
      setAuthMode("login");
    }

    window.addEventListener("medease:unauthorized", handleExpiredSession);
    return () => window.removeEventListener("medease:unauthorized", handleExpiredSession);
  }, []);

  useEffect(() => {
    let active = true;

    async function restoreSession() {
      try {
        const result = await api("/auth/me");
        if (active) setUser(result.user);
      } catch (error) {
        if (active && error instanceof ApiError && error.status !== 401) {
          setAuthServiceError(error.message);
        } else if (active && error.status === undefined) {
          setAuthServiceError("Could not reach the MedEase API. Make sure the backend is running.");
        }
      } finally {
        if (active) setAuthChecking(false);
      }
    }

    restoreSession();
    return () => { active = false; };
  }, []);

  function openAuth(mode) {
    setAuthServiceError("");
    setAuthMode(mode);
    setMobileMenuOpen(false);
  }

  async function handleLogout() {
    try {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
      setAuthMode(null);
      setAuthServiceError("");
    } catch (error) {
      setAuthServiceError(error.message || "Could not sign out. Please try again.");
    }
  }

  if (authChecking) {
    return (
      <div className="app-loading-screen">
        <HeartPulse size={30} />
        <span>Loading MedEase AI...</span>
      </div>
    );
  }

  if (user) {
    return <Dashboard user={user} onLogout={handleLogout} />;
  }

  if (authMode) {
    return (
      <AuthPage
        initialMode={authMode}
        onSuccess={(authenticatedUser) => {
          setUser(authenticatedUser);
          setAuthMode(null);
        }}
        onBack={() => setAuthMode(null)}
      />
    );
  }

  return (
    <div className="website">
      <nav className="navbar">
        <a href="#home" className="logo">
          <span className="logo-icon"><HeartPulse size={25} /></span>
          <span>MedEase <b>AI</b></span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <button type="button" onClick={() => openAuth("login")} className="login-link">Log in</button>
          <button type="button" onClick={() => openAuth("register")} className="nav-button">
            Get Started <ArrowRight size={16} />
          </button>
        </div>

        <button
          className="mobile-menu"
          type="button"
          aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((open) => !open)}
        >
          {mobileMenuOpen ? <X /> : <Menu />}
        </button>
      </nav>

      {mobileMenuOpen && (
        <div className="mobile-nav-panel">
          <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
          <a href="#features" onClick={() => setMobileMenuOpen(false)}>Features</a>
          <a href="#about" onClick={() => setMobileMenuOpen(false)}>About</a>
          <button type="button" onClick={() => openAuth("login")}>Log in</button>
          <button type="button" onClick={() => openAuth("register")}>Create account</button>
        </div>
      )}

      {authServiceError && (
        <div className="api-status-banner" role="alert">
          Backend connection issue: {authServiceError}
        </div>
      )}

      <main id="home">
        <section className="hero">
          <div className="hero-content">
            <div className="announcement">
              <Activity size={15} />
              <span>Your personal AI healthcare companion</span>
            </div>

            <h1>Your health instructions,<span> simplified.</span></h1>
            <p className="hero-description">
              Understand your prescriptions, simplify medical instructions and stay on top of your health.
              All in one place, powered by AI.
            </p>

            <div className="hero-buttons">
              <button type="button" onClick={() => openAuth("register")} className="primary-button">
                Get Started <ArrowRight size={18} />
              </button>
              <a href="#features" className="secondary-button">Explore features</a>
            </div>

            <div className="trust-note">
              <ShieldCheck size={18} />
              <span>Designed to make healthcare easier to understand</span>
            </div>
          </div>

          <div className="hero-visual">
            <div className="preview-window">
              <div className="preview-header">
                <div className="preview-brand"><HeartPulse size={19} /><span>MedEase AI</span></div>
                <div className="profile-circle">A</div>
              </div>
              <div className="preview-body">
                <p className="preview-greeting">Good morning!</p>
                <h2>Your health overview</h2>
                <p className="preview-subtitle">Here's your health activity at a glance.</p>
                <div className="stats-grid">
                  <div className="stat-card">
                    <span className="stat-icon blue"><FileText size={20} /></span>
                    <p>Documents</p><h3>--</h3>
                  </div>
                  <div className="stat-card">
                    <span className="stat-icon purple"><Clock size={20} /></span>
                    <p>Reminders</p><h3>--</h3>
                  </div>
                </div>
                <div className="summary-card">
                  <div className="summary-heading">
                    <span className="summary-icon"><HeartPulse size={19} /></span>
                    <div><h3>Health Summary</h3><p>Your latest overview</p></div>
                  </div>
                  <div className="summary-line"><CheckCircle2 size={16} /> Your documents in one place.</div>
                  <div className="summary-line"><CheckCircle2 size={16} /> Your reminders in one place.</div>
                </div>
                <div className="upload-card">
                  <Upload size={19} />
                  <div><h4>Upload a document</h4><p>Keep your records organized</p></div>
                  <ArrowRight size={18} />
                </div>
              </div>
            </div>

            <div className="floating-card">
              <span className="floating-icon"><Languages size={21} /></span>
              <div><strong>Easy to understand</strong><p>Healthcare in your language</p></div>
            </div>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-heading">
            <span className="section-label">WHAT WE OFFER</span>
            <h2>Healthcare, made simpler.</h2>
            <p>Everything you need to understand and manage your medical information.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon blue"><FileText size={24} /></div>
              <h3>Smart Document Analysis</h3>
              <p>Upload medical documents and get easy-to-understand summaries.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon purple"><Bell size={24} /></div>
              <h3>Medication Reminders</h3>
              <p>Keep track of your medication schedules and daily reminders.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon green"><Languages size={24} /></div>
              <h3>Language Support</h3>
              <p>Understand medical information in a language you prefer.</p>
            </div>
          </div>
        </section>

        <section className="about-section" id="about">
          <div>
            <span className="section-label">ABOUT MEDEASE AI</span>
            <h2>Making medical information easier for everyone.</h2>
            <p>MedEase AI helps people understand complex healthcare information through simple, accessible and intelligent tools.</p>
          </div>
          <div className="about-icon"><HeartPulse size={70} /></div>
        </section>

        <footer className="footer">
          <a href="#home" className="logo">
            <span className="logo-icon"><HeartPulse size={22} /></span>
            <span>MedEase <b>AI</b></span>
          </a>
          <p>Making healthcare easier to understand.</p>
          <span>© 2026 MedEase AI. All rights reserved.</span>
        </footer>
      </main>
    </div>
  );
}

export default App;
