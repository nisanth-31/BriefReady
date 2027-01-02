import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  LayoutDashboard,
  FilePlus2,
  BarChart3,
  FolderOpen,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

import AuthPage from "./components/AuthPage";
import DashboardHome from "./components/DashboardHome";
import InputBar from "./components/InputBar";
import RequestPane from "./components/RequestPane";
import ReviewPane from "./components/ReviewPane";
import BriefPane from "./components/BriefPane";
import TeamHandoffBar from "./components/TeamHandoffBar";
import ScopeAndActivityPanel from "./components/ScopeAndActivityPanel";
import HistoryDrawer from "./components/HistoryDrawer";
import ClientClarifyPage from "./components/ClientClarifyPage";
import AnalyticsModal from "./components/AnalyticsModal";
import ProfileModal from "./components/ProfileModal";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(
  /\/+$/,
  ""
);
const TOKEN_KEY = "briefready_token";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function unwrapBriefDoc(data) {
  if (!data) return null;
  if (data._id || data.id || data.rawText !== undefined || Array.isArray(data.confirmed)) {
    return data;
  }
  if (data.brief && (data.brief._id || data.brief.id || data.brief.rawText !== undefined)) {
    return data.brief;
  }
  return data;
}

export default function App() {
  // Check for public zero-login client clarification route (?clarify=<token>)
  const clarifyToken = new URLSearchParams(window.location.search).get("clarify");

  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(() =>
    Boolean(localStorage.getItem(TOKEN_KEY))
  );

  // Navigation & modals
  const [view, setView] = useState("dashboard"); // "dashboard" | "workspace"
  const [historyOpen, setHistoryOpen] = useState(false);
  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [historyScope, setHistoryScope] = useState("mine"); // "mine" | "team"

  // Brief library
  const [briefs, setBriefs] = useState([]);
  const [briefsLoading, setBriefsLoading] = useState(false);

  // Analytics modal state
  const [analyticsScope, setAnalyticsScope] = useState("mine"); // "mine" | "team"
  const [analyticsStats, setAnalyticsStats] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Active brief workspace state
  const [activeBriefId, setActiveBriefId] = useState(null);
  const [clarifyLinkToken, setClarifyLinkToken] = useState("");
  const [rawText, setRawText] = useState("");
  const [projectType, setProjectType] = useState("auto");
  const [analysis, setAnalysis] = useState(null);
  const [status, setStatus] = useState("draft");
  const [assignee, setAssignee] = useState("");
  const [teamNotes, setTeamNotes] = useState([]);
  const [scopeChecks, setScopeChecks] = useState([]);
  const [activityLog, setActivityLog] = useState([]);
  const [activeQuote, setActiveQuote] = useState("");

  // Request statuses & feedback
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null); // { type: "success" | "error", message: string }

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type });
    window.clearTimeout(window.__briefreadyToastTimer);
    window.__briefreadyToastTimer = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  const authHeaders = useCallback(
    (extra = {}) => ({
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...extra,
    }),
    [token]
  );

  // Verify existing token on mount
  useEffect(() => {
    if (clarifyToken) return;
    if (!token) {
      setAuthChecking(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Session expired");
        const data = await res.json();
        if (!cancelled) {
          setUser(data.user || data);
        }
      } catch {
        if (!cancelled) {
          localStorage.removeItem(TOKEN_KEY);
          setToken("");
          setUser(null);
        }
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [token, clarifyToken]);

  // Fetch briefs library (mine or team)
  const fetchBriefs = useCallback(
    async (scope = historyScope) => {
      if (!token) return;
      setBriefsLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/briefs?scope=${scope}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to load briefs");
        const data = await res.json();
        setBriefs(Array.isArray(data) ? data : Array.isArray(data.briefs) ? data.briefs : []);
      } catch (err) {
        console.error("Failed to fetch briefs:", err);
      } finally {
        setBriefsLoading(false);
      }
    },
    [token, historyScope]
  );

  // Fetch analytics stats (mine or team)
  const fetchAnalytics = useCallback(
    async (scope = analyticsScope) => {
      if (!token) return;
      setAnalyticsLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/briefs/stats?scope=${scope}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error("Failed to load analytics");
        const data = await res.json();
        setAnalyticsStats(data);
      } catch (err) {
        console.error("Failed to fetch analytics:", err);
        setAnalyticsStats(null);
      } finally {
        setAnalyticsLoading(false);
      }
    },
    [token, analyticsScope]
  );

  useEffect(() => {
    if (clarifyToken) return;
    if (user && token) {
      fetchBriefs(historyScope);
    }
  }, [user, token, historyScope, fetchBriefs, clarifyToken]);

  useEffect(() => {
    if (clarifyToken) return;
    if (analyticsOpen && user && token) {
      fetchAnalytics(analyticsScope);
    }
  }, [analyticsOpen, analyticsScope, user, token, fetchAnalytics, clarifyToken]);

  // Public client clarification link bypasses login completely
  if (clarifyToken) {
    return <ClientClarifyPage clarifyToken={clarifyToken} apiBase={API_BASE} />;
  }

  // Auth handlers
  const handleAuthSuccess = (newToken, newUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(newUser);
    setView("dashboard");
    setError("");
    showToast(`Welcome back, ${newUser.name || "there"}!`);
  };

  const resetWorkspace = () => {
    setActiveBriefId(null);
    setClarifyLinkToken("");
    setRawText("");
    setProjectType("auto");
    setAnalysis(null);
    setStatus("draft");
    setAssignee("");
    setTeamNotes([]);
    setScopeChecks([]);
    setActivityLog([]);
    setActiveQuote("");
    setError("");
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
    setBriefs([]);
    setAnalyticsStats(null);
    resetWorkspace();
    setProfileOpen(false);
    setAnalyticsOpen(false);
    setHistoryOpen(false);
    setView("dashboard");
  };

  // Profile update handler (PUT /api/auth/profile)
  const handleSaveProfile = async ({ name, jobTitle, teamCode }) => {
    const res = await fetch(`${API_BASE}/api/auth/profile`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ name, jobTitle, teamCode }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || data.message || "Failed to update profile");
    }

    const updatedUser = data.user || data;
    const prevTeam = (user?.teamCode || "").toUpperCase();
    const nextTeam = (updatedUser?.teamCode || "").toUpperCase();

    setUser(updatedUser);
    showToast("Profile updated!");

    if (prevTeam !== nextTeam) {
      await fetchBriefs(historyScope);
    }

    return updatedUser;
  };

  // Team code quick-update (used by HistoryDrawer)
  const handleUpdateTeamCode = async (newTeamCode) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/team`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ teamCode: newTeamCode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Could not update team code");
      setUser(data.user || data);
      showToast("Team code updated!");
      await fetchBriefs("team");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  const hydrateBrief = (rawData) => {
    const doc = unwrapBriefDoc(rawData);
    if (!doc) return;

    setActiveBriefId(doc._id || doc.id || null);
    setClarifyLinkToken(doc.clarifyToken || "");
    setRawText(doc.rawText || "");
    setProjectType(doc.projectType || "auto");
    setStatus(doc.status || "draft");
    setAssignee(doc.assignee || "");
    setTeamNotes(Array.isArray(doc.teamNotes) ? doc.teamNotes : []);
    setScopeChecks(Array.isArray(doc.scopeChecks) ? doc.scopeChecks : []);
    setActivityLog(Array.isArray(doc.activityLog) ? doc.activityLog : []);
    setActiveQuote("");
    setAnalysis({
      confirmed: Array.isArray(doc.confirmed) ? doc.confirmed : [],
      unclear: Array.isArray(doc.unclear) ? doc.unclear : [],
      missing: Array.isArray(doc.missing) ? doc.missing : [],
      questions: Array.isArray(doc.questions) ? doc.questions : [],
      checklist: Array.isArray(doc.checklist) ? doc.checklist : [],
      brief: {
        summary: doc.brief?.summary || "",
        fields: Array.isArray(doc.brief?.fields) ? doc.brief.fields : [],
      },
      verificationSummary: doc.verificationSummary || null,
    });
  };

  // Analyze raw client request via backend Gemini + evidence check pipeline
  const handleAnalyze = async (textArg, selectedProjectType) => {
    const cleanText = (typeof textArg === "string" ? textArg : rawText).trim();
    if (cleanText.length < 10) {
      setError("Please paste at least 10 characters of the client request.");
      return;
    }

    setAnalyzing(true);
    setError("");
    setActiveQuote("");

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          rawText: cleanText,
          projectType: selectedProjectType || projectType,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Analysis failed. Please try again.");
      }

      setRawText(cleanText);
      setProjectType(selectedProjectType || projectType);
      setActiveBriefId(null);
      setClarifyLinkToken("");
      setStatus("draft");
      setTeamNotes([]);
      setScopeChecks([]);
      setActivityLog([]);
      setAnalysis({
        confirmed: Array.isArray(data.confirmed) ? data.confirmed : [],
        unclear: Array.isArray(data.unclear) ? data.unclear : [],
        missing: Array.isArray(data.missing) ? data.missing : [],
        questions: Array.isArray(data.questions) ? data.questions : [],
        checklist: Array.isArray(data.checklist) ? data.checklist : [],
        brief: {
          summary: data.brief?.summary || "",
          fields: Array.isArray(data.brief?.fields) ? data.brief.fields : [],
        },
        verificationSummary: data.verificationSummary || null,
      });
      setView("workspace");
      showToast("Brief analyzed & quotes verified!");
    } catch (err) {
      setError(err.message || "Failed to analyze request.");
      showToast(err.message || "Analysis failed", "error");
    } finally {
      setAnalyzing(false);
    }
  };

  // Save current brief (create new or update existing)
  const handleSaveBrief = async (overrides = {}) => {
    if (!analysis) return null;
    setSaving(true);
    setError("");

    const payload = {
      rawText,
      projectType,
      status: overrides.status ?? status,
      assignee: overrides.assignee ?? assignee,
      confirmed: overrides.confirmed ?? analysis.confirmed,
      unclear: overrides.unclear ?? analysis.unclear,
      missing: overrides.missing ?? analysis.missing,
      questions: overrides.questions ?? analysis.questions,
      checklist: overrides.checklist ?? analysis.checklist,
      brief: overrides.brief ?? analysis.brief,
      verificationSummary:
        overrides.verificationSummary ?? analysis.verificationSummary,
    };

    try {
      const isExisting = Boolean(activeBriefId);
      const url = isExisting
        ? `${API_BASE}/api/briefs/${activeBriefId}`
        : `${API_BASE}/api/briefs`;
      const res = await fetch(url, {
        method: isExisting ? "PUT" : "POST",
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save brief");

      const saved = unwrapBriefDoc(data);
      hydrateBrief(saved);
      if (saved?.clarifyToken) {
        setClarifyLinkToken(saved.clarifyToken);
      }
      await fetchBriefs(historyScope);
      showToast(isExisting ? "Changes saved!" : "Brief saved! Client link ready.");
      return saved;
    } catch (err) {
      setError(err.message);
      showToast(err.message, "error");
      return null;
    } finally {
      setSaving(false);
    }
  };

  // Open existing brief from dashboard or library drawer
  const handleOpenBrief = async (briefOrId) => {
    const id =
      typeof briefOrId === "string" ? briefOrId : briefOrId?._id || briefOrId?.id;
    if (!id) return;

    try {
      const res = await fetch(`${API_BASE}/api/briefs/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to load brief");
      hydrateBrief(data);
      setHistoryOpen(false);
      setView("workspace");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Delete brief
  const handleDeleteBrief = async (id) => {
    try {
      const res = await fetch(`${API_BASE}/api/briefs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to delete brief");

      setBriefs((prev) => prev.filter((b) => (b._id || b.id) !== id));
      if (activeBriefId === id) {
        resetWorkspace();
        setView("dashboard");
      }
      showToast("Brief deleted");
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Update checklist (supports index number OR updated array)
  const handleChecklistToggle = async (nextOrIndex) => {
    const current = Array.isArray(analysis?.checklist) ? analysis.checklist : [];
    const nextChecklist =
      typeof nextOrIndex === "number"
        ? current.map((item, idx) =>
            idx === nextOrIndex ? { ...item, checked: !item.checked } : item
          )
        : Array.isArray(nextOrIndex)
          ? nextOrIndex
          : current;
    setAnalysis((prev) => (prev ? { ...prev, checklist: nextChecklist } : prev));
    if (activeBriefId) {
      await handleSaveBrief({ checklist: nextChecklist });
    }
  };

  // Update brief locally while typing (click "Save & Share" to persist to MongoDB)
  const handleBriefUpdate = (nextBrief) => {
    setAnalysis((prev) => (prev ? { ...prev, brief: nextBrief } : prev));
  };

  const handleStatusChange = async (nextStatus) => {
    setStatus(nextStatus);
    if (activeBriefId) {
      await handleSaveBrief({ status: nextStatus });
    }
  };

  const handleAssigneeChange = (nextAssignee) => {
    setAssignee(nextAssignee);
  };

  // Client Response Tracker (PUT /api/briefs/:id/questions/:index)
  const handleSaveQuestionAnswer = async (index, answer) => {
    if (!analysis) return false;

    const updatedQuestions = (analysis.questions || []).map((q, i) =>
      i === index
        ? {
            ...q,
            answer,
            answeredBy: user?.name || "Team",
            answeredAt: new Date().toISOString(),
          }
        : q
    );
    setAnalysis((prev) => ({ ...prev, questions: updatedQuestions }));

    if (!activeBriefId) {
      showToast("Save brief first to persist replies", "error");
      return false;
    }

    try {
      const res = await fetch(
        `${API_BASE}/api/briefs/${activeBriefId}/questions/${index}`,
        {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ answer }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to save answer");
      hydrateBrief(data);
      showToast("Client answer saved!");
      return true;
    } catch (err) {
      showToast(err.message, "error");
      return false;
    }
  };

  // Team note (POST /api/briefs/:id/notes)
  const handleAddTeamNote = async (text) => {
    if (!activeBriefId || !text.trim()) return false;
    try {
      const res = await fetch(`${API_BASE}/api/briefs/${activeBriefId}/notes`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ text: text.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to add note");
      hydrateBrief(data);
      showToast("Note added");
      return true;
    } catch (err) {
      showToast(err.message, "error");
      return false;
    }
  };

  // Scope Change Detector (POST /api/briefs/:id/scope-check)
  // Returns "" on success, or an error string on failure
  const handleRunScopeCheck = async (followUpText) => {
    if (!activeBriefId) {
      const msg = "Save the brief first to run scope checks";
      showToast(msg, "error");
      return msg;
    }
    try {
      const res = await fetch(
        `${API_BASE}/api/briefs/${activeBriefId}/scope-check`,
        {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({ followUpText }),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = data.error || "Scope check failed";
        showToast(msg, "error");
        return msg;
      }
      hydrateBrief(data);
      showToast("Scope check complete!");
      return "";
    } catch (err) {
      const msg = err.message || "Scope check failed";
      showToast(msg, "error");
      return msg;
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-blue-400" />
        <p className="text-sm">Loading BriefReady...</p>
      </div>
    );
  }

  if (!user || !token) {
    return <AuthPage apiBase={API_BASE} onAuthSuccess={handleAuthSuccess} />;
  }

  const clarifyUrl = clarifyLinkToken
    ? `${window.location.origin}?clarify=${clarifyLinkToken}`
    : "";

  return (
    <div className="min-h-screen text-slate-100 flex flex-col">
      {/* Sticky SaaS Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setView("dashboard")}
            className="flex items-center gap-2.5 group text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-emerald-500 flex items-center justify-center shadow-lg shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white leading-none">
                BriefReady
              </div>
              <div className="text-[11px] text-slate-400 leading-tight mt-0.5 hidden sm:block">
                Clarity Before Development
              </div>
            </div>
          </button>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setView("dashboard")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                view === "dashboard"
                  ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                  : "text-slate-300 hover:bg-slate-800/80 border border-transparent"
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Dashboard</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (view !== "workspace") setView("workspace");
                else {
                  resetWorkspace();
                }
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                view === "workspace"
                  ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  : "text-slate-300 hover:bg-slate-800/80 border border-transparent"
              }`}
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {view === "workspace" && analysis ? "New Brief" : "Workspace"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setAnalyticsScope(historyScope);
                setAnalyticsOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/80 border border-transparent transition-colors"
              title="Analytics"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Analytics</span>
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800/80 border border-transparent transition-colors"
              title="Brief Library"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Library</span>
            </button>

            <div className="h-5 w-px bg-slate-800 mx-1 hidden sm:block" />

            {/* Clickable User Profile Badge */}
            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full bg-slate-900/90 hover:bg-slate-800 border border-slate-700/80 transition-colors"
              title="Open Profile"
            >
              <span className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-emerald-500 text-[11px] font-bold text-white flex items-center justify-center">
                {getInitials(user.name)}
              </span>
              <span className="text-xs font-medium text-slate-200 max-w-[110px] truncate hidden sm:inline">
                {user.name || user.email}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {view === "dashboard" ? (
          <DashboardHome
            user={user}
            briefs={briefs}
            loading={briefsLoading}
            scope={historyScope}
            onScopeChange={setHistoryScope}
            onOpenBrief={handleOpenBrief}
            onDeleteBrief={handleDeleteBrief}
            onNewBrief={() => {
              resetWorkspace();
              setView("workspace");
            }}
            onOpenAnalytics={() => {
              setAnalyticsScope(historyScope);
              setAnalyticsOpen(true);
            }}
            onOpenProfile={() => setProfileOpen(true)}
          />
        ) : (
          <div className="space-y-5 animate-fade-up">
            {/* Input Bar */}
            <InputBar
              rawText={rawText}
              setRawText={setRawText}
              onRawTextChange={setRawText}
              projectType={projectType}
              setProjectType={setProjectType}
              onProjectTypeChange={setProjectType}
              onAnalyze={handleAnalyze}
              loading={analyzing}
              error={error}
            />

            {/* Team Handoff Bar */}
            {analysis && (
              <TeamHandoffBar
                status={status}
                assignee={assignee}
                teamNotes={teamNotes}
                saving={saving}
                isSaved={Boolean(activeBriefId)}
                canSaveNotes={Boolean(activeBriefId)}
                onStatusChange={handleStatusChange}
                onAssigneeChange={handleAssigneeChange}
                onAddNote={handleAddTeamNote}
                onSaveBrief={() => handleSaveBrief()}
              />
            )}

            {/* 3-Pane Workspace */}
            {analysis && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                <div className="lg:col-span-4">
                  <RequestPane
                    rawText={rawText}
                    confirmed={analysis.confirmed}
                    unclear={analysis.unclear}
                    activeQuote={activeQuote}
                    checklist={analysis.checklist}
                    onToggleChecklist={handleChecklistToggle}
                  />
                </div>

                <div className="lg:col-span-4">
                  <ReviewPane
                    confirmed={analysis.confirmed}
                    unclear={analysis.unclear}
                    missing={analysis.missing}
                    questions={analysis.questions}
                    verificationSummary={analysis.verificationSummary}
                    activeQuote={activeQuote}
                    onSelectQuote={setActiveQuote}
                    onSaveAnswer={handleSaveQuestionAnswer}
                    canSaveAnswers={Boolean(activeBriefId)}
                    onApplyToBrief={(qOrText) => {
                      const replyText =
                        typeof qOrText === "string"
                          ? qOrText
                          : qOrText?.answer || qOrText?.text || "";
                      if (!replyText.trim()) return;
                      const updated = {
                        ...analysis.brief,
                        summary: `${analysis.brief?.summary || ""}\n\nClient Clarification: ${replyText}`.trim(),
                      };
                      handleBriefUpdate(updated);
                      showToast("Reply applied to brief! Click Save & Share to persist.");
                    }}
                  />
                </div>

                <div className="lg:col-span-4">
                  <BriefPane
                    brief={analysis.brief}
                    confirmed={analysis.confirmed}
                    unclear={analysis.unclear}
                    missing={analysis.missing}
                    questions={analysis.questions}
                    projectType={projectType}
                    clarifyUrl={clarifyUrl}
                    saving={saving}
                    isSaved={Boolean(activeBriefId)}
                    onBriefChange={handleBriefUpdate}
                    setBrief={handleBriefUpdate}
                    checklist={analysis.checklist}
                    clarifyToken={clarifyLinkToken}
                    onSaveShare={() => handleSaveBrief()}
                    onSave={() => handleSaveBrief()}
                    onNotify={showToast}
                  />
                </div>
              </div>
            )}

            {/* Scope Change Detector & Activity History */}
            {analysis && (
              <ScopeAndActivityPanel
                briefId={activeBriefId}
                canUseServer={Boolean(activeBriefId)}
                scopeChecks={scopeChecks}
                activityLog={activityLog}
                onRunScopeCheck={handleRunScopeCheck}
              />
            )}
          </div>
        )}
      </main>

      {/* Slide-over Library Drawer */}
      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        briefs={briefs}
        loading={briefsLoading}
        scope={historyScope}
        onScopeChange={setHistoryScope}
        teamCode={user.teamCode || ""}
        onSaveTeamCode={handleUpdateTeamCode}
        onUpdateTeamCode={handleUpdateTeamCode}
        onLoadBrief={handleOpenBrief}
        onDeleteBrief={handleDeleteBrief}
        activeBriefId={activeBriefId}
      />

      {/* Analytics Modal */}
      <AnalyticsModal
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        stats={analyticsStats}
        loading={analyticsLoading}
        scope={analyticsScope}
        onScopeChange={setAnalyticsScope}
      />

      {/* Profile Modal */}
      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        user={user}
        briefsCount={briefs.length}
        onSaveProfile={handleSaveProfile}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-2xl backdrop-blur-md print:hidden ${
            toast.type === "error"
              ? "bg-rose-950/90 border-rose-500/40 text-rose-200"
              : "bg-emerald-950/90 border-emerald-500/40 text-emerald-200"
          }`}
        >
          {toast.type === "error" ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
