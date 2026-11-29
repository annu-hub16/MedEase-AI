import { useState } from "react";
import Dashboard from "./Dashboard";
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
  Menu
} from "lucide-react";

import "./App.css";

function App() {
  const [showDashboard, setShowDashboard] = useState(false);

  if (showDashboard) {
    return <Dashboard onBack={() => setShowDashboard(false)} />;
  }

  return (
    <div className="website">

      {/* NAVIGATION */}
      <nav className="navbar">
        <a href="#" className="logo">
          <span className="logo-icon">
            <HeartPulse size={25} />
          </span>
          <span>MedEase <b>AI</b></span>
        </a>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <a href="#"
onClick={(e) => {
  e.preventDefault();
  setShowDashboard(true);
}} className="login-link">Log in</a>
          <a href="#"
onClick={(e) => {
  e.preventDefault();
  setShowDashboard(true);
}} className="nav-button">
            Get Started <ArrowRight size={16} />
          </a>
        </div>

        <button className="mobile-menu" aria-label="Menu">
          <Menu />
        </button>
      </nav>

      {/* HERO SECTION */}
      <main id="home">
        <section className="hero">

          <div className="hero-content">
            <div className="announcement">
              <Activity size={15} />
              <span>Your personal AI healthcare companion</span>
            </div>

            <h1>
              Your health instructions,
              <span> simplified.</span>
            </h1>

            <p className="hero-description">
              Understand your prescriptions, simplify medical
              instructions and stay on top of your health.
              All in one place, powered by AI.
            </p>

            <div className="hero-buttons">
              <a href="#"
onClick={(e) => {
  e.preventDefault();
  setShowDashboard(true);
}}className="primary-button">
                Get Started <ArrowRight size={18} />
              </a>

              <a href="#features" className="secondary-button">
                Try the demo
              </a>
            </div>

            <div className="trust-note">
              <ShieldCheck size={18} />
              <span>Designed to make healthcare easier to understand</span>
            </div>
          </div>

          {/* DASHBOARD PREVIEW */}
          <div className="hero-visual">
            <div className="preview-window">

              <div className="preview-header">
                <div className="preview-brand">
                  <HeartPulse size={19} />
                  <span>MedEase AI</span>
                </div>
                <div className="profile-circle">A</div>
              </div>

              <div className="preview-body">
                <p className="preview-greeting">Good morning!</p>
                <h2>Your health overview</h2>
                <p className="preview-subtitle">
                  Here's your health activity at a glance.
                </p>

                <div className="stats-grid">
                  <div className="stat-card">
                    <span className="stat-icon blue">
                      <FileText size={20} />
                    </span>
                    <p>Documents</p>
                    <h3>04</h3>
                  </div>

                  <div className="stat-card">
                    <span className="stat-icon purple">
                      <Clock size={20} />
                    </span>
                    <p>Reminders</p>
                    <h3>02</h3>
                  </div>
                </div>

                <div className="summary-card">
                  <div className="summary-heading">
                    <span className="summary-icon">
                      <HeartPulse size={19} />
                    </span>
                    <div>
                      <h3>Health Summary</h3>
                      <p>Your latest overview</p>
                    </div>
                  </div>

                  <div className="summary-line">
                    <CheckCircle2 size={16} />
                    Your documents are organized.
                  </div>
                  <div className="summary-line">
                    <CheckCircle2 size={16} />
                    Your reminders are ready.
                  </div>
                </div>

                <div className="upload-card">
                  <Upload size={19} />
                  <div>
                    <h4>Upload a document</h4>
                    <p>Get a simplified explanation</p>
                  </div>
                  <ArrowRight size={18} />
                </div>

              </div>
            </div>

            <div className="floating-card">
              <span className="floating-icon">
                <Languages size={21} />
              </span>
              <div>
                <strong>Easy to understand</strong>
                <p>Healthcare in your language</p>
              </div>
            </div>
          </div>

        </section>

        {/* FEATURES */}
        <section className="features-section" id="features">
          <div className="section-heading">
            <span className="section-label">WHAT WE OFFER</span>
            <h2>Healthcare, made simpler.</h2>
            <p>
              Everything you need to understand and manage
              your medical information.
            </p>
          </div>

          <div className="features-grid">

            <div className="feature-card">
              <div className="feature-icon blue">
                <FileText size={24} />
              </div>
              <h3>Smart Document Analysis</h3>
              <p>
                Upload medical documents and get
                easy-to-understand summaries.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon purple">
                <Bell size={24} />
              </div>
              <h3>Medication Reminders</h3>
              <p>
                Keep track of your medication schedules
                and daily reminders.
              </p>
            </div>

            <div className="feature-card">
              <div className="feature-icon green">
                <Languages size={24} />
              </div>
              <h3>Language Support</h3>
              <p>
                Understand medical information
                in a language you prefer.
              </p>
            </div>

          </div>
        </section>

        {/* ABOUT */}
        <section className="about-section" id="about">
          <div>
            <span className="section-label">ABOUT MEDEASE AI</span>
            <h2>Making medical information easier for everyone.</h2>
            <p>
              MedEase AI helps people understand complex
              healthcare information through simple,
              accessible and intelligent tools.
            </p>
          </div>
          <div className="about-icon">
            <HeartPulse size={70} />
          </div>
        </section>

        {/* FOOTER */}
        <footer className="footer">
          <a href="#" className="logo">
            <span className="logo-icon">
              <HeartPulse size={22} />
            </span>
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