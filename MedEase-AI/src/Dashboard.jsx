
import { useState } from "react";
import {
  HeartPulse, LayoutDashboard, FileUp, Bell,
  History, Settings, Languages, LogOut,
  FileText, Clock, CheckCircle2, Upload,
  Menu, X, ArrowUpRight, UserRound
} from "lucide-react";

import "./Dashboard.css";

function Dashboard({ onBack }) {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [reminders, setReminders] = useState([
    { id: 1, name: "Morning medication", time: "8:00 AM", done: false },
    { id: 2, name: "Afternoon medication", time: "2:00 PM", done: false },
    { id: 3, name: "Evening medication", time: "8:00 PM", done: false }
  ]);
  const [language, setLanguage] = useState("English");
  const [newReminder, setNewReminder] = useState("");
  const [newTime, setNewTime] = useState("");
  const [notifications, setNotifications] = useState(true);

  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Upload Documents", icon: FileUp },
    { name: "Reminders", icon: Bell },
    { name: "Document History", icon: History },
    { name: "Language", icon: Languages },
    { name: "Settings", icon: Settings }
  ];

  function toggleReminder(id) {
    setReminders(prev =>
      prev.map(item =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  }
  function addReminder() {
  if (!newReminder.trim() || !newTime) {
    alert("Please enter a reminder name and time.");
    return;
  }

  const formattedTime = new Date(
    `2000-01-01T${newTime}`
  ).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit"
  });

  setReminders(prev => [
    ...prev,
    {
      id: Date.now(),
      name: newReminder.trim(),
      time: formattedTime,
      done: false
    }
  ]);

  setNewReminder("");
  setNewTime("");
}

  function handleFileUpload() {
    if (!selectedFile) return;

    const newDocument = {
      id: Date.now(),
      name: selectedFile.name,
      date: new Date().toLocaleDateString(),
      type: selectedFile.type || "Medical document"
    };

    setDocuments(prev => [newDocument, ...prev]);
    setSelectedFile(null);
    setActivePage("Document History");
  }

  function renderOverview() {
    return (
      <>
        <div className="welcome-banner">
          <div>
            <p className="welcome-small">PATIENT DASHBOARD</p>
            <h2>Welcome to MedEase AI!</h2>
            <p>Your healthcare information, all in one place.</p>
          </div>
          <div className="welcome-icon">
            <HeartPulse size={55} />
          </div>
        </div>

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-blue">
              <FileText size={22} />
            </div>
            <p>Total Documents</p>
            <h3>{documents.length.toString().padStart(2, "0")}</h3>
            <span>Uploaded documents</span>
          </div>

          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-purple">
              <Bell size={22} />
            </div>
            <p>Total Reminders</p>
            <h3>{reminders.length.toString().padStart(2, "0")}</h3>
            <span>Scheduled reminders</span>
          </div>

          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-green">
              <CheckCircle2 size={22} />
            </div>
            <p>Completed Today</p>
            <h3>{reminders.filter(r => r.done).length.toString().padStart(2, "0")}</h3>
            <span>Completed reminders</span>
          </div>
        </div>

        <div className="dashboard-columns">
          <div className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h3>Recent Documents</h3>
                <p>Your uploaded medical files</p>
              </div>
              <button
                className="text-button"
                onClick={() => setActivePage("Document History")}
              >
                View all <ArrowUpRight size={15} />
              </button>
            </div>

            {documents.length === 0 ? (
              <div className="empty-state">
                <FileText size={32} />
                <p>No documents uploaded yet.</p>
                <button onClick={() => setActivePage("Upload Documents")}>
                  Upload your first document
                </button>
              </div>
            ) : (
              documents.slice(0, 3).map(doc => (
                <div className="document-row" key={doc.id}>
                  <div className="document-icon"><FileText /></div>
                  <div className="document-info">
                    <strong>{doc.name}</strong>
                    <span>{doc.date}</span>
                  </div>
                  <CheckCircle2 className="success-icon" size={19} />
                </div>
              ))
            )}
          </div>

          <div className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h3>Medication Reminders</h3>
                <p>Your daily schedule</p>
              </div>
              <Clock size={20} className="panel-blue-icon" />
            </div>

            {reminders.map(item => (
              <div className="reminder-row" key={item.id}>
                <div>
                  <strong>{item.name}</strong>
                  <span>{item.time}</span>
                </div>
                <button
                  className={item.done ? "done-button" : "mark-button"}
                  onClick={() => toggleReminder(item.id)}
                >
                  {item.done ? "Done" : "Mark done"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="quick-action-grid">
            <button onClick={() => setActivePage("Upload Documents")}>
              <FileUp size={22} />
              <span>Upload Document</span>
            </button>
            <button onClick={() => setActivePage("Reminders")}>
              <Bell size={22} />
              <span>View Reminders</span>
            </button>
            <button onClick={() => setActivePage("Language")}>
              <Languages size={22} />
              <span>Change Language</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  function renderUpload() {
    return (
      <div className="content-panel">
        <div className="page-heading">
          <h2>Upload Medical Documents</h2>
          <p>Upload your prescriptions and medical reports.</p>
        </div>

        <div className="upload-area">
          <div className="upload-large-icon">
            <Upload size={36} />
          </div>
          <h3>Upload your medical document</h3>
          <p>Choose a PDF or image from your computer.</p>

          <label className="choose-file-button">
            Choose File
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={e => setSelectedFile(e.target.files?.[0] || null)}
              hidden
            />
          </label>

          {selectedFile && (
            <div className="selected-file">
              <FileText size={18} />
              <span>{selectedFile.name}</span>
            </div>
          )}

          <button
            className="dashboard-primary-button"
            disabled={!selectedFile}
            onClick={handleFileUpload}
          >
            Add Document
          </button>
          <small>Supported formats: PDF, JPG, JPEG and PNG</small>
        </div>

        <div className="notice-box">
          <ShieldIcon />
          <p>Your files are not sent to an AI service yet. Secure storage and document analysis will be added in a later development phase.</p>
        </div>
      </div>
    );
  }

  function renderReminders() {
    return (
      <div className="content-panel">
        <div className="page-heading">
          <h2>Medication Reminders</h2>
          <p>Keep track of your daily medication schedule.</p>
        </div>
        <div className="add-reminder-form">
  <h3>Add a New Reminder</h3>

  <input
    type="text"
    placeholder="Enter reminder name"
    value={newReminder}
    onChange={e => setNewReminder(e.target.value)}
  />

  <input
    type="time"
    value={newTime}
    onChange={e => setNewTime(e.target.value)}
  />

  <button
    className="dashboard-primary-button"
    onClick={addReminder}
  >
    + Add Reminder
  </button>
</div>

        <div className="reminder-list-panel">
          {reminders.map(item => (
            <div className="large-reminder-row" key={item.id}>
              <div className="reminder-clock"><Clock size={22} /></div>
              <div className="reminder-details">
                <h3>{item.name}</h3>
                <p>{item.time}</p>
              </div>
              <button
                className={item.done ? "done-button" : "mark-button"}
                onClick={() => toggleReminder(item.id)}
              >
                {item.done ? "Completed" : "Mark as done"}
              </button>
            </div>
          ))}
        </div>
        <p className="helper-text">
          These are sample reminders for demonstration. They are not real medication instructions.
        </p>
      </div>
    );
  }

  function renderHistory() {
    return (
      <div className="content-panel">
        <div className="page-heading">
          <h2>Document History</h2>
          <p>All the documents you've added to this session.</p>
        </div>

        {documents.length === 0 ? (
          <div className="empty-state history-empty">
            <History size={38} />
            <h3>No document history</h3>
            <p>Your uploaded documents will appear here.</p>
            <button onClick={() => setActivePage("Upload Documents")}>
              Upload a document
            </button>
          </div>
        ) : (
          <div className="history-table">
            {documents.map(doc => (
              <div className="document-row" key={doc.id}>
                <div className="document-icon"><FileText /></div>
                <div className="document-info">
                  <strong>{doc.name}</strong>
                  <span>Added on {doc.date}</span>
                </div>
                <span className="document-status">Added</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  function renderLanguage() {
    return (
      <div className="content-panel">
        <div className="page-heading">
          <h2>Language Preferences</h2>
          <p>Select your preferred language.</p>
        </div>

        <div className="settings-card">
          <Languages size={28} className="panel-blue-icon" />
          <h3>Choose your language</h3>
          <p>Your preference will be used for future language features.</p>
          <select
            value={language}
            onChange={e => setLanguage(e.target.value)}
            className="language-select"
          >
            <option>English</option>
            <option>Hindi</option>
            <option>Odia</option>
            <option>Bengali</option>
            <option>Tamil</option>
            <option>Telugu</option>
          </select>
          <div className="preference-message">
            Selected language: <strong>{language}</strong>
          </div>
        </div>
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="content-panel">
        <div className="page-heading">
          <h2>Settings</h2>
          <p>Manage your application preferences.</p>
        </div>

        <div className="settings-card">
          <div className="settings-profile-icon">
            <UserRound size={28} />
          </div>
          <h3>Application Preferences</h3>

          <div className="setting-row">
            <div>
              <strong>Notifications</strong>
              <p>Enable application notifications.</p>
            </div>
            <input
              type="checkbox"
              checked={notifications}
              onChange={e => setNotifications(e.target.checked)}
            />
          </div>

          <div className="setting-row">
            <div>
              <strong>Preferred Language</strong>
              <p>{language}</p>
            </div>
            <button onClick={() => setActivePage("Language")}>
              Change
            </button>
          </div>

          <div className="setting-row">
            <div>
              <strong>Application</strong>
              <p>MedEase AI</p>
            </div>
            <span className="version-label">Version 1.0</span>
          </div>
        </div>
      </div>
    );
  }

  function renderPage() {
    switch (activePage) {
      case "Upload Documents": return renderUpload();
      case "Reminders": return renderReminders();
      case "Document History": return renderHistory();
      case "Language": return renderLanguage();
      case "Settings": return renderSettings();
      default: return renderOverview();
    }
  }

  return (
    <div className="dashboard-layout">

      {mobileOpen && (
        <button
          className="mobile-overlay"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside className={`dashboard-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-logo">
          <HeartPulse size={27} />
          <span>MedEase <b>AI</b></span>
          <button
            className="close-sidebar"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
          >
            <X />
          </button>
        </div>

        <p className="sidebar-label">MAIN MENU</p>

        <div className="sidebar-menu">
          {menuItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.name}
                className={`sidebar-link ${activePage === item.name ? "active" : ""}`}
                onClick={() => {
                  setActivePage(item.name);
                  setMobileOpen(false);
                }}
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>

        <div className="sidebar-bottom">
          <div className="sidebar-help">
            <HeartPulse size={23} />
            <strong>MedEase AI</strong>
            <p>Your health, made simpler.</p>
          </div>

          <button className="sidebar-logout" onClick={onBack}>
            <LogOut size={18} />
            Back to Home
          </button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button
            className="menu-toggle"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
          >
            <Menu />
          </button>
          <div>
            <span className="topbar-label">MEDEASE AI /</span>
            <strong>{activePage}</strong>
          </div>
          <div className="topbar-user">
            <div className="topbar-avatar">A</div>
            <div>
              <strong>Patient</strong>
              <span>Welcome</span>
            </div>
          </div>
        </header>

        <section className="dashboard-content">
          {renderPage()}
        </section>

        <footer className="dashboard-footer">
          © 2026 MedEase AI. All rights reserved.
        </footer>
      </main>
    </div>
  );
}

function ShieldIcon() {
  return <CheckCircle2 size={22} />;
}

export default Dashboard;
