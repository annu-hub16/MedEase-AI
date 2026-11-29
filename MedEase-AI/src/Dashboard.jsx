import { useEffect, useState } from "react";
import {
  HeartPulse, LayoutDashboard, FileUp, Bell,
  History, Settings, Languages, LogOut,
  FileText, Clock, CheckCircle2, Upload,
  Menu, X, ArrowUpRight, UserRound, Download,
  Trash2, RefreshCw,
} from "lucide-react";
import { api, apiBlob } from "./api";
import "./Dashboard.css";

function Dashboard({ user, onLogout }) {
  const [activePage, setActivePage] = useState("Overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [reminders, setReminders] = useState([]);
  const [language, setLanguage] = useState("English");
  const [newReminder, setNewReminder] = useState("");
  const [newTime, setNewTime] = useState("");
  const [notifications, setNotifications] = useState(true);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "Upload Documents", icon: FileUp },
    { name: "Reminders", icon: Bell },
    { name: "Document History", icon: History },
    { name: "Language", icon: Languages },
    { name: "Settings", icon: Settings },
  ];

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setErrorMessage("");
      try {
        const data = await api("/dashboard");
        if (!active) return;
        setDocuments(data.documents || []);
        setReminders(data.reminders || []);
        setLanguage(data.preferences?.language || "English");
        setNotifications(data.preferences?.notificationsEnabled ?? true);
      } catch (error) {
        if (active) setErrorMessage(error.message || "Could not load your dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => { active = false; };
  }, [reloadKey]);

  function notifyError(error) {
    setSuccessMessage("");
    setErrorMessage(error.message || "The request failed. Please try again.");
  }

  function clearMessages() {
    setErrorMessage("");
    setSuccessMessage("");
  }

  async function toggleReminder(id) {
    clearMessages();
    const current = reminders.find((item) => item.id === id);
    if (!current) return;

    try {
      const result = await api(`/reminders/${id}`, {
        method: "PATCH",
        body: { done: !current.done },
      });
      setReminders((previous) => previous.map((item) => item.id === id ? result.reminder : item));
      setSuccessMessage(result.reminder.done ? "Reminder marked as completed." : "Reminder marked as pending.");
    } catch (error) {
      notifyError(error);
    }
  }

  async function addReminder(event) {
    event?.preventDefault();
    if (!newReminder.trim() || !newTime) {
      setErrorMessage("Enter a reminder name and time.");
      return;
    }

    clearMessages();
    setBusy(true);
    try {
      const result = await api("/reminders", {
        method: "POST",
        body: { name: newReminder.trim(), time: newTime },
      });
      setReminders((previous) => [...previous, result.reminder].sort((a, b) => a.time24.localeCompare(b.time24)));
      setNewReminder("");
      setNewTime("");
      setSuccessMessage("Reminder saved.");
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(false);
    }
  }

  async function deleteReminder(id) {
    if (!window.confirm("Delete this reminder?")) return;
    clearMessages();
    try {
      await api(`/reminders/${id}`, { method: "DELETE" });
      setReminders((previous) => previous.filter((item) => item.id !== id));
      setSuccessMessage("Reminder deleted.");
    } catch (error) {
      notifyError(error);
    }
  }

  async function handleFileUpload() {
    if (!selectedFile) return;

    if (selectedFile.size > 10 * 1024 * 1024) {
      setErrorMessage("The file is too large. Maximum size is 10 MB.");
      return;
    }

    const formData = new FormData();
    formData.append("file", selectedFile);
    clearMessages();
    setBusy(true);

    try {
      const result = await api("/documents", { method: "POST", body: formData });
      setDocuments((previous) => [result.document, ...previous]);
      setSelectedFile(null);
      setActivePage("Document History");
      setSuccessMessage("Document uploaded securely.");
    } catch (error) {
      notifyError(error);
    } finally {
      setBusy(false);
    }
  }

  async function downloadDocument(document) {
    clearMessages();
    try {
      const blob = await apiBlob(`/documents/${document.id}/download`);
      const objectUrl = window.URL.createObjectURL(blob);
      const link = window.document.createElement("a");
      link.href = objectUrl;
      link.download = document.name || "medical-document";
      window.document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);
    } catch (error) {
      notifyError(error);
    }
  }

  async function deleteDocument(document) {
    if (!window.confirm(`Delete "${document.name}"? This cannot be undone.`)) return;
    clearMessages();
    try {
      await api(`/documents/${document.id}`, { method: "DELETE" });
      setDocuments((previous) => previous.filter((item) => item.id !== document.id));
      setSuccessMessage("Document deleted.");
    } catch (error) {
      notifyError(error);
    }
  }

  async function updateLanguage(nextLanguage) {
    clearMessages();
    setLanguage(nextLanguage);
    try {
      const result = await api("/preferences", {
        method: "PATCH",
        body: { language: nextLanguage },
      });
      setLanguage(result.preferences.language);
      setSuccessMessage("Language preference saved.");
    } catch (error) {
      notifyError(error);
      setReloadKey((value) => value + 1);
    }
  }

  async function updateNotifications(enabled) {
    clearMessages();
    setNotifications(enabled);
    try {
      const result = await api("/preferences", {
        method: "PATCH",
        body: { notificationsEnabled: enabled },
      });
      setNotifications(result.preferences.notificationsEnabled);
      setSuccessMessage("Notification preference saved.");
    } catch (error) {
      notifyError(error);
      setNotifications(!enabled);
    }
  }

  function renderDocumentRow(doc) {
    return (
      <div className="document-row" key={doc.id}>
        <div className="document-icon"><FileText /></div>
        <div className="document-info">
          <strong title={doc.name}>{doc.name}</strong>
          <span>{doc.date} · {doc.type || "Medical document"}</span>
        </div>
        <div className="document-actions">
          <button className="icon-action" type="button" title="Download document" aria-label={`Download ${doc.name}`} onClick={() => downloadDocument(doc)}>
            <Download size={17} />
          </button>
          <button className="icon-action danger" type="button" title="Delete document" aria-label={`Delete ${doc.name}`} onClick={() => deleteDocument(doc)}>
            <Trash2 size={17} />
          </button>
        </div>
      </div>
    );
  }

  function renderOverview() {
    return (
      <>
        <div className="welcome-banner">
          <div>
            <p className="welcome-small">PATIENT DASHBOARD</p>
            <h2>Welcome, {user?.displayName || "Patient"}!</h2>
            <p>Your healthcare information, all in one place.</p>
          </div>
          <div className="welcome-icon"><HeartPulse size={55} /></div>
        </div>

        <div className="dashboard-stats">
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-blue"><FileText size={22} /></div>
            <p>Total Documents</p>
            <h3>{documents.length.toString().padStart(2, "0")}</h3>
            <span>Uploaded documents</span>
          </div>
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-purple"><Bell size={22} /></div>
            <p>Total Reminders</p>
            <h3>{reminders.length.toString().padStart(2, "0")}</h3>
            <span>Scheduled reminders</span>
          </div>
          <div className="dashboard-stat">
            <div className="dashboard-stat-icon stat-green"><CheckCircle2 size={22} /></div>
            <p>Completed Today</p>
            <h3>{reminders.filter((item) => item.done && item.completedAt && new Date(item.completedAt).toDateString() === new Date().toDateString()).length.toString().padStart(2, "0")}</h3>
            <span>Completed reminders</span>
          </div>
        </div>

        <div className="dashboard-columns">
          <div className="dashboard-panel">
            <div className="panel-heading">
              <div><h3>Recent Documents</h3><p>Your uploaded medical files</p></div>
              <button className="text-button" onClick={() => setActivePage("Document History")}>View all <ArrowUpRight size={15} /></button>
            </div>
            {documents.length === 0 ? (
              <div className="empty-state">
                <FileText size={32} />
                <p>No documents uploaded yet.</p>
                <button onClick={() => setActivePage("Upload Documents")}>Upload your first document</button>
              </div>
            ) : documents.slice(0, 3).map(renderDocumentRow)}
          </div>

          <div className="dashboard-panel">
            <div className="panel-heading">
              <div><h3>Medication Reminders</h3><p>Your daily schedule</p></div>
              <Clock size={20} className="panel-blue-icon" />
            </div>
            {reminders.length === 0 ? (
              <div className="empty-state compact-empty"><Bell size={28} /><p>No reminders yet.</p><button onClick={() => setActivePage("Reminders")}>Add a reminder</button></div>
            ) : reminders.slice(0, 4).map((item) => (
              <div className="reminder-row" key={item.id}>
                <div><strong>{item.name}</strong><span>{item.time}</span></div>
                <button className={item.done ? "done-button" : "mark-button"} onClick={() => toggleReminder(item.id)}>
                  {item.done ? "Done" : "Mark done"}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="quick-actions">
          <h3>Quick Actions</h3>
          <div className="quick-action-grid">
            <button onClick={() => setActivePage("Upload Documents")}><FileUp size={22} /><span>Upload Document</span></button>
            <button onClick={() => setActivePage("Reminders")}><Bell size={22} /><span>View Reminders</span></button>
            <button onClick={() => setActivePage("Language")}><Languages size={22} /><span>Change Language</span></button>
          </div>
        </div>
      </>
    );
  }

  function renderUpload() {
    return (
      <div className="content-panel">
        <div className="page-heading"><h2>Upload Medical Documents</h2><p>Upload your prescriptions and medical reports.</p></div>
        <div className="upload-area">
          <div className="upload-large-icon"><Upload size={36} /></div>
          <h3>Upload your medical document</h3>
          <p>Choose a PDF or image from your computer.</p>
          <label className="choose-file-button">
            Choose File
            <input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" onChange={(event) => setSelectedFile(event.target.files?.[0] || null)} hidden />
          </label>
          {selectedFile && <div className="selected-file"><FileText size={18} /><span>{selectedFile.name}</span></div>}
          <button className="dashboard-primary-button" disabled={!selectedFile || busy} onClick={handleFileUpload}>
            {busy ? "Uploading..." : "Upload Document"}
          </button>
          <small>PDF, JPG, JPEG or PNG · Maximum 10 MB</small>
        </div>
        <div className="notice-box">
          <ShieldIcon />
          <p>Documents are uploaded to private backend storage and can only be accessed by your account. AI document analysis is not enabled yet.</p>
        </div>
      </div>
    );
  }

  function renderReminders() {
    return (
      <div className="content-panel">
        <div className="page-heading"><h2>Medication Reminders</h2><p>Keep track of your daily medication schedule.</p></div>
        <form className="add-reminder-form" onSubmit={addReminder}>
          <h3>Add a New Reminder</h3>
          <input type="text" placeholder="Enter reminder name" value={newReminder} onChange={(event) => setNewReminder(event.target.value)} maxLength={120} required />
          <input type="time" value={newTime} onChange={(event) => setNewTime(event.target.value)} required />
          <button className="dashboard-primary-button" type="submit" disabled={busy}>{busy ? "Saving..." : "+ Add Reminder"}</button>
        </form>

        <div className="reminder-list-panel">
          {reminders.length === 0 ? (
            <div className="empty-state"><Bell size={32} /><p>You haven't added any reminders yet.</p></div>
          ) : reminders.map((item) => (
            <div className="large-reminder-row" key={item.id}>
              <div className="reminder-clock"><Clock size={22} /></div>
              <div className="reminder-details"><h3>{item.name}</h3><p>{item.time}</p></div>
              <button className={item.done ? "done-button" : "mark-button"} onClick={() => toggleReminder(item.id)}>
                {item.done ? "Completed" : "Mark as done"}
              </button>
              <button className="icon-action danger" type="button" title="Delete reminder" aria-label={`Delete ${item.name}`} onClick={() => deleteReminder(item.id)}><Trash2 size={17} /></button>
            </div>
          ))}
        </div>
        <p className="helper-text">Reminders help you organize your schedule. They do not send push notifications or replace your clinician's instructions.</p>
      </div>
    );
  }

  function renderHistory() {
    return (
      <div className="content-panel">
        <div className="page-heading"><h2>Document History</h2><p>Your uploaded documents, saved to your account.</p></div>
        {documents.length === 0 ? (
          <div className="empty-state history-empty">
            <History size={38} /><h3>No document history</h3><p>Your uploaded documents will appear here.</p>
            <button onClick={() => setActivePage("Upload Documents")}>Upload a document</button>
          </div>
        ) : <div className="history-table">{documents.map(renderDocumentRow)}</div>}
      </div>
    );
  }

  function renderLanguage() {
    return (
      <div className="content-panel">
        <div className="page-heading"><h2>Language Preferences</h2><p>Select your preferred language.</p></div>
        <div className="settings-card">
          <Languages size={28} className="panel-blue-icon" />
          <h3>Choose your language</h3>
          <p>Your preference will be saved to your account.</p>
          <select value={language} onChange={(event) => updateLanguage(event.target.value)} className="language-select">
            <option>English</option><option>Hindi</option><option>Odia</option><option>Bengali</option><option>Tamil</option><option>Telugu</option>
          </select>
          <div className="preference-message">Selected language: <strong>{language}</strong></div>
        </div>
      </div>
    );
  }

  function renderSettings() {
    return (
      <div className="content-panel">
        <div className="page-heading"><h2>Settings</h2><p>Manage your account and application preferences.</p></div>
        <div className="settings-card">
          <div className="settings-profile-icon"><UserRound size={28} /></div>
          <h3>{user?.displayName || "Patient"}</h3>
          <p>{user?.email}</p>

          <div className="setting-row">
            <div><strong>Notifications</strong><p>Save whether you would like application notifications enabled.</p></div>
            <input type="checkbox" checked={notifications} onChange={(event) => updateNotifications(event.target.checked)} />
          </div>
          <div className="setting-row">
            <div><strong>Preferred Language</strong><p>{language}</p></div>
            <button onClick={() => setActivePage("Language")}>Change</button>
          </div>
          <div className="setting-row">
            <div><strong>Account email</strong><p>{user?.email}</p></div>
            <span className="version-label">Account</span>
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
      {mobileOpen && <button className="mobile-overlay" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}

      <aside className={`dashboard-sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-logo">
          <HeartPulse size={27} /><span>MedEase <b>AI</b></span>
          <button className="close-sidebar" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X /></button>
        </div>
        <p className="sidebar-label">MAIN MENU</p>
        <div className="sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button key={item.name} className={`sidebar-link ${activePage === item.name ? "active" : ""}`} onClick={() => { setActivePage(item.name); setMobileOpen(false); clearMessages(); }}>
                <Icon size={19} /><span>{item.name}</span>
              </button>
            );
          })}
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><HeartPulse size={23} /><strong>MedEase AI</strong><p>Your health, made simpler.</p></div>
          <button className="sidebar-logout" onClick={onLogout}><LogOut size={18} /> Sign out</button>
        </div>
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <button className="menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu /></button>
          <div><span className="topbar-label">MEDEASE AI /</span><strong>{activePage}</strong></div>
          <div className="topbar-user">
            <div className="topbar-avatar">{(user?.displayName || "P").charAt(0).toUpperCase()}</div>
            <div><strong>{user?.displayName || "Patient"}</strong><span>{user?.email || "Signed in"}</span></div>
          </div>
        </header>

        <section className="dashboard-content">
          {(errorMessage || successMessage) && (
            <div className={`dashboard-message ${errorMessage ? "error" : "success"}`} role={errorMessage ? "alert" : "status"}>
              <span>{errorMessage || successMessage}</span>
              <button type="button" onClick={clearMessages} aria-label="Dismiss message"><X size={16} /></button>
            </div>
          )}
          {loading ? (
            <div className="dashboard-loading"><RefreshCw size={21} className="spin-icon" /><span>Loading your saved information...</span></div>
          ) : (
            <>
              {errorMessage && (
                <div className="dashboard-retry-row"><button type="button" className="text-button" onClick={() => setReloadKey((value) => value + 1)}><RefreshCw size={15} /> Retry loading</button></div>
              )}
              {renderPage()}
            </>
          )}
        </section>

        <footer className="dashboard-footer">© 2026 MedEase AI. All rights reserved.</footer>
      </main>
    </div>
  );
}

function ShieldIcon() {
  return <CheckCircle2 size={22} />;
}

export default Dashboard;
