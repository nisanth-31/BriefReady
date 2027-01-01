import { useCallback, useEffect, useState } from "react";
import { RotateCcw, History, LogOut, BarChart3, Gauge } from "lucide-react";
import AuthPage from "./components/AuthPage";
import InputBar from "./components/InputBar";
import RequestPane from "./components/RequestPane";
import ReviewPane from "./components/ReviewPane";
import BriefPane from "./components/BriefPane";
import HistoryDrawer from "./components/HistoryDrawer";
import TeamHandoffBar from "./components/TeamHandoffBar";
import ScopeAndActivityPanel from "./components/ScopeAndActivityPanel";
import ClientClarifyPage from "./components/ClientClarifyPage";
import AnalyticsModal from "./components/AnalyticsModal";
import DashboardHome from "./components/DashboardHome";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");
const TOKEN_KEY = "briefready_token";

function computeEstimate(result) {
  const c = result?.confirmed?.length || 0;
  const u = result?.unclear?.length || 0;
  const m = result?.missing?.length || 0;
  const p1 = (result?.questions || []).filter((q) => q.priority === "P1 HIGH").length;
  const score = c + u + m;

  if (score <= 5 && m <= 2) {
    return { size: "Small", sprints: "1–2 sprints", risk: p1 >= 2 ? "Medium" : "Low" };
  }
  if (score <= 10 && m <= 5) {
    return { size: "Medium", sprints: "2–4 sprints", risk: p1 >= 2 ? "High" : "Medium" };
  }
  return { size: "Large", sprints: "4+ sprints", risk: "High" };
}

export default function App() {
  const clarifyParam = new URLSearchParams(window.location.search).get("clarify");
  if (clarifyParam) {
    return <ClientClarifyPage apiBase={API_BASE} clarifyToken={clarifyParam} />;
  }
  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [authChecking, setAuthChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const [rawText, setRawText] = useState("");
  const [projectType, setProjectType] = useState("auto");
  const [currentBriefId, setCurrentBriefId] = useState(null);
  const [clarifyToken, setClarifyToken] = useState("");
  const [handoffStatus, setHandoffStatus] = useState("draft");
  const [assignee, setAssignee] = useState("");
  const [teamNotes, setTeamNotes] = useState([]);
  const [scopeChecks, setScopeChecks] = useState([]);
  const [activityLog, setActivityLog] = useState([]);

  const [result, setResult] = useState(null);
  const [brief, setBrief] = useState(null);
  const [checklist, setChecklist] = useState([]);
  const [activeQuote, setActiveQuote] = useState(null);
  const [loading, setLoading] = useState(false);
  const [slowWarning, setSlowWarning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [shareNotice, setShareNotice] = useState(null);
  const [error, setError] = useState("");
  const [serverHealth, setServerHealth] = useState({ status: "checking", database: "disabled" });

  const [historyOpen, setHistoryOpen] = useState(false);
  const [briefScope, setBriefScope] = useState("mine");
  const [myBriefsCount, setMyBriefsCount] = useState(0);
  const [historyBriefs, setHistoryBriefs] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [analyticsOpen, setAnalyticsOpen] = useState(false);
  const [analyticsScope, setAnalyticsScope] = useState("mine");
  const [analyticsStats, setAnalyticsStats] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const authHeaders = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  });

  const fetchHistory = useCallback(
    async (activeToken, activeScope = briefScope) => {
      const t = activeToken || token;
      if (!t) return;
      setHistoryLoading(true);
      try {
        const res = await fetch(`${API_BASE}/api/briefs?scope=${activeScope}`, {
          headers: { Authorization: `Bearer ${t}` },
        });
        if (res.ok) {
          const data = await res.json();
          setHistoryBriefs(data);
          if (activeScope === "mine") setMyBriefsCount(data.length);
        }
      } catch {
        // Keep current list on transient error
      } finally {
        setHistoryLoading(false);
      }
    },
    [token, briefScope]
  );

  const fetchAnalytics = async (nextScope = analyticsScope) => {
    setAnalyticsScope(nextScope);
    setAnalyticsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/briefs/stats?scope=${nextScope}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setAnalyticsStats(await res.json());
    } finally {
      setAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    fetch(`${API_BASE}/api/health`)
      .then((res) => res.json())
      .then((data) => setServerHealth({ status: "ok", database: data.database || "disabled" }))
      .catch(() => setServerHealth({ status: "offline", database: "disabled" }));
  }, []);

  useEffect(() => {
    if (!token) {
      setAuthChecking(false);
      return;
    }
    fetch(`${API_BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error("Invalid session");
        const data = await res.json();
        setUser(data.user);
      })
      .catch(() => {
        localStorage.removeItem(TOKEN_KEY);
        setToken("");
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, [token]);

  const hydrateBrief = (data) => {
    setCurrentBriefId(data.id);
    setClarifyToken(data.clarifyToken || "");
    setRawText(data.rawText || "");
    setProjectType(data.projectType || "auto");
    setHandoffStatus(data.status || "draft");
    setAssignee(data.assignee || "");
    setTeamNotes(data.teamNotes || []);
    setScopeChecks(data.scopeChecks || []);
    setActivityLog(data.activityLog || []);
    setResult(data);
    setBrief(data.brief);
    setChecklist(data.checklist || []);
  };

  useEffect(() => {
    if (!user || !token) return;
    fetchHistory(token, "mine");

    const params = new URLSearchParams(window.location.search);
    const briefId = params.get("brief");
    if (!briefId) return;

    setLoading(true);
    fetch(`${API_BASE}/api/briefs/${briefId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load brief.");
        hydrateBrief(data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, token]);

  const handleAuthSuccess = (newToken, loggedInUser) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    setToken(newToken);
    setUser(loggedInUser);
    setBriefScope("mine");
    setError("");
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setUser(null);
    setCurrentBriefId(null);
    setClarifyToken("");
    setHandoffStatus("draft");
    setAssignee("");
    setTeamNotes([]);
    setScopeChecks([]);
    setActivityLog([]);
    setResult(null);
    setBrief(null);
    setChecklist([]);
    setHistoryBriefs([]);
    setMyBriefsCount(0);
    setBriefScope("mine");
    setHistoryOpen(false);
    setRawText("");
    window.history.replaceState({}, "", window.location.pathname);
  };

  const handleScopeChange = (nextScope) => {
    setBriefScope(nextScope);
    fetchHistory(token, nextScope);
  };

  const handleSaveTeamCode = async (newCode) => {
    try {
      const res = await fetch(`${API_BASE}/api/auth/team`, {
        method: "PUT",
        headers: authHeaders(),
        body: JSON.stringify({ teamCode: newCode }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setUser(data.user);
      if (briefScope === "team") fetchHistory(token, "team");
    } catch {
      // Keep existing code
    }
  };

  const handleAnalyze = async () => {
    setError("");
    setShareNotice(null);
    setActiveQuote(null);
    setLoading(true);
    setSlowWarning(false);
    const timer = setTimeout(() => setSlowWarning(true), 5000);

    try {
      const res = await fetch(`${API_BASE}/api/analyze`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ rawText, projectType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to analyze request.");

      const initialChecklist = (data.checklist || []).map((item) => ({
        ...item,
        checked: item.status === "confirmed",
      }));

      setResult(data);
      setBrief(data.brief);
      setChecklist(initialChecklist);
      setCurrentBriefId(null);
      setClarifyToken("");
      setHandoffStatus("draft");
      setAssignee(user?.name || "");
      setTeamNotes([]);
      setScopeChecks([]);
      setActivityLog([]);

      if (serverHealth.database === "connected") {
        try {
          const saveRes = await fetch(`${API_BASE}/api/briefs`, {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
              rawText: data.rawText,
              projectType,
              status: "draft",
              assignee: user?.name || "",
              confirmed: data.confirmed,
              unclear: data.unclear,
              missing: data.missing,
              questions: data.questions,
              checklist: initialChecklist,
              brief: data.brief,
              verificationSummary: data.verificationSummary,
            }),
          });
          if (saveRes.ok) {
            const saved = await saveRes.json();
            setCurrentBriefId(saved.id);
            setClarifyToken(saved.clarifyToken || "");
            setActivityLog(saved.activityLog || []);
            setShareNotice({
              type: "success",
              text: user?.teamCode
                ? `Auto-saved & shared with team ${user.teamCode}.`
                : "Auto-saved to My Briefs in MongoDB Atlas.",
            });
            window.history.replaceState({}, "", `${window.location.pathname}?brief=${saved.id}`);
            fetchHistory(token, briefScope);
            if (briefScope !== "mine") setMyBriefsCount((c) => c + 1);
          }
        } catch {
          // Analysis still displays if auto-save fails
        }
      }
    } catch (err) {
      setError(err.message || "Could not connect to backend.");
    } finally {
      clearTimeout(timer);
      setLoading(false);
      setSlowWarning(false);
    }
  };

  const handleToggleChecklist = (index) => {
    setChecklist((prev) =>
      prev.map((item, i) => (i === index ? { ...item, checked: !item.checked } : item))
    );
  };

  const handleApplyToBrief = (question) => {
    if (!brief || !question?.answer?.trim()) return;
    const keywords = `${question.gap} ${question.text}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 3);

    let bestIdx = -1;
    let bestScore = 0;

    brief.fields.forEach((field, idx) => {
      const labelLower = field.label.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (labelLower.includes(kw)) score += 2;
      }
      if (field.value.toLowerCase().includes("to be confirmed") && score > 0) score += 1;
      if (score > bestScore) {
        bestScore = score;
        bestIdx = idx;
      }
    });

    if (bestIdx !== -1) {
      setBrief({
        ...brief,
        fields: brief.fields.map((f, i) =>
          i === bestIdx ? { ...f, value: question.answer.trim() } : f
        ),
      });
    } else {
      const label = (question.gap || "Client Clarification").replace(/\.$/, "");
      setBrief({
        ...brief,
        fields: [...brief.fields, { label, value: question.answer.trim() }],
      });
    }

    setShareNotice({
      type: "success",
      text: "Client reply applied to your brief! Click Save & Share to save changes.",
    });
  };

  const handleStatusChange = async (nextStatus) => {
    setHandoffStatus(nextStatus);
    if (!currentBriefId) return;
    const res = await fetch(`${API_BASE}/api/briefs/${currentBriefId}`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = await res.json();
      setActivityLog(data.activityLog || []);
      fetchHistory(token, briefScope);
    }
  };

  const handleAddNote = async (text) => {
    if (!currentBriefId) return false;
    const res = await fetch(`${API_BASE}/api/briefs/${currentBriefId}/notes`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ text }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setTeamNotes(data.teamNotes || []);
    setActivityLog(data.activityLog || []);
    return true;
  };

  const handleSaveAnswer = async (index, answer) => {
    if (!currentBriefId) return false;
    const res = await fetch(`${API_BASE}/api/briefs/${currentBriefId}/questions/${index}`, {
      method: "PUT",
      headers: authHeaders(),
      body: JSON.stringify({ answer }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setResult((prev) => (prev ? { ...prev, questions: data.questions } : prev));
    setActivityLog(data.activityLog || []);
    return true;
  };

  const handleRunScopeCheck = async (newMessage) => {
    if (!currentBriefId) return "Save this brief first.";
    const res = await fetch(`${API_BASE}/api/briefs/${currentBriefId}/scope-check`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ newMessage }),
    });
    const data = await res.json();
    if (!res.ok) return data.error || "Could not check scope changes.";
    setScopeChecks(data.scopeChecks || []);
    setActivityLog(data.activityLog || []);
    return null;
  };

  const handleSaveShare = async () => {
    if (!result || !brief) return;
    setSaving(true);
    setShareNotice(null);

    try {
      let id = currentBriefId;
      if (id) {
        const res = await fetch(`${API_BASE}/api/briefs/${id}`, {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ checklist, brief, status: handoffStatus, assignee }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not update brief.");
        setActivityLog(data.activityLog || []);
      } else {
        const res = await fetch(`${API_BASE}/api/briefs`, {
          method: "POST",
          headers: authHeaders(),
          body: JSON.stringify({
            rawText: result.rawText,
            projectType,
            status: handoffStatus,
            assignee,
            confirmed: result.confirmed,
            unclear: result.unclear,
            missing: result.missing,
            questions: result.questions,
            checklist,
            brief,
            verificationSummary: result.verificationSummary,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not save brief.");
        id = data.id;
        setCurrentBriefId(id);
        setClarifyToken(data.clarifyToken || "");
        setActivityLog(data.activityLog || []);
      }

      const shareUrl = `${window.location.origin}${window.location.pathname}?brief=${id}`;
      window.history.replaceState({}, "", shareUrl);
      await navigator.clipboard?.writeText(shareUrl).catch(() => {});
      fetchHistory(token, briefScope);
      setShareNotice({ type: "success", text: "Changes saved! Link copied to your clipboard." });
    } catch (err) {
      setShareNotice({ type: "info", text: err.message || "Could not save right now." });
    } finally {
      setSaving(false);
    }
  };

  const openHistory = () => {
    setHistoryOpen(true);
    fetchHistory(token, briefScope);
  };

  const loadFromHistory = async (id) => {
    setError("");
    setShareNotice(null);
    setActiveQuote(null);
    setHistoryOpen(false);
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/briefs/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not load brief.");
      hydrateBrief(data);
      window.history.replaceState({}, "", `${window.location.pathname}?brief=${id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteFromHistory = async (id) => {
    const res = await fetch(`${API_BASE}/api/briefs/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      setHistoryBriefs((prev) => prev.filter((b) => b.id !== id));
      setMyBriefsCount((c) => Math.max(0, c - 1));
      if (currentBriefId === id) setCurrentBriefId(null);
    }
  };

  const handleReset = () => {
    setCurrentBriefId(null);
    setClarifyToken("");
    setHandoffStatus("draft");
    setAssignee("");
    setTeamNotes([]);
    setScopeChecks([]);
    setActivityLog([]);
    setRawText("");
    setProjectType("auto");
    setResult(null);
    setBrief(null);
    setChecklist([]);
    setActiveQuote(null);
    setError("");
    setShareNotice(null);
    window.history.replaceState({}, "", window.location.pathname);
    fetchHistory(token, briefScope);
  };

  if (authChecking) {
    return (
      <div className="min-h-screen bg-[#0B1221] flex items-center justify-center text-white text-sm">
        Loading BriefReady...
      </div>
    );
  }

  if (!user) {
    return <AuthPage apiBase={API_BASE} onAuthSuccess={handleAuthSuccess} />;
  }

  const totalItems =
    (result?.confirmed?.length || 0) +
    (result?.unclear?.length || 0) +
    (result?.missing?.length || 0);
  const completeness =
    totalItems > 0 ? Math.round(((result?.confirmed?.length || 0) / totalItems) * 100) : 0;
  const estimate = result ? computeEstimate(result) : null;

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-[#0B1221] text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={handleReset} className="text-left cursor-pointer">
            <p className="text-[10px] font-bold tracking-widest uppercase text-blue-400">
              Clarity Before Development
            </p>
            <h1 className="text-xl font-bold tracking-tight">BriefReady</h1>
          </button>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
              <span
                className={`w-2 h-2 rounded-full ${
                  serverHealth.status === "ok" ? "bg-emerald-400" : "bg-red-400"
                }`}
              />
              {serverHealth.status === "ok"
                ? `${user.name}${user.teamCode ? ` · ${user.teamCode}` : ""}`
                : "API Offline"}
            </span>

            <button
              type="button"
              onClick={() => {
                setAnalyticsOpen(true);
                fetchAnalytics(analyticsScope);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 text-blue-400" />
              Analytics
            </button>

            <button
              type="button"
              onClick={openHistory}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition cursor-pointer"
            >
              <History className="w-3.5 h-3.5" />
              Briefs
              <span className="ml-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-blue-600 text-white">
                {myBriefsCount}
              </span>
            </button>

            {result && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Dashboard
              </button>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-200 border border-red-500/30 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5 flex-1">
        <InputBar
          rawText={rawText}
          setRawText={setRawText}
          projectType={projectType}
          setProjectType={setProjectType}
          onAnalyze={handleAnalyze}
          loading={loading}
          slowWarning={slowWarning}
          error={error}
        />

        {!result && !loading && (
          <DashboardHome
            user={user}
            briefs={historyBriefs}
            loading={historyLoading}
            scope={briefScope}
            onScopeChange={handleScopeChange}
            onOpenBrief={loadFromHistory}
            onDeleteBrief={deleteFromHistory}
            onOpenAnalytics={() => {
              setAnalyticsOpen(true);
              fetchAnalytics(analyticsScope);
            }}
          />
        )}

        {result && brief && (
          <TeamHandoffBar
            status={handoffStatus}
            onStatusChange={handleStatusChange}
            assignee={assignee}
            onAssigneeChange={setAssignee}
            teamNotes={teamNotes}
            onAddNote={handleAddNote}
            canSaveNotes={Boolean(currentBriefId)}
          />
        )}

        {result && brief && estimate && (
          <div className="bg-white border border-slate-200/90 rounded-2xl px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-semibold mb-1.5">
                <span className="text-slate-600">Requirement Completeness</span>
                <span className="text-slate-900">{completeness}%</span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    completeness >= 75 ? "bg-emerald-500" : completeness >= 40 ? "bg-amber-500" : "bg-red-500"
                  }`}
                  style={{ width: `${completeness}%` }}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 font-semibold">
                <Gauge className="w-3.5 h-3.5 text-blue-600" />
                {estimate.size} · {estimate.sprints}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full font-semibold ${
                  estimate.risk === "High"
                    ? "bg-red-100 text-red-800"
                    : estimate.risk === "Medium"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {estimate.risk} Scope Risk
              </span>
            </div>
          </div>
        )}

        {result && brief && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
            <RequestPane
              rawText={result.rawText}
              confirmed={result.confirmed}
              unclear={result.unclear}
              checklist={checklist}
              activeQuote={activeQuote}
              onToggleChecklist={handleToggleChecklist}
            />
            <ReviewPane
              confirmed={result.confirmed}
              unclear={result.unclear}
              missing={result.missing}
              questions={result.questions}
              verificationSummary={result.verificationSummary}
              activeQuote={activeQuote}
              onSelectQuote={setActiveQuote}
              onSaveAnswer={handleSaveAnswer}
              onApplyToBrief={handleApplyToBrief}
              canSaveAnswers={Boolean(currentBriefId)}
            />
            <BriefPane
              brief={brief}
              setBrief={setBrief}
              checklist={checklist}
              clarifyToken={clarifyToken}
              onSaveShare={handleSaveShare}
              saving={saving}
              shareNotice={shareNotice}
            />
          </div>
        )}

        {result && brief && (
          <ScopeAndActivityPanel
            scopeChecks={scopeChecks}
            activityLog={activityLog}
            onRunScopeCheck={handleRunScopeCheck}
            canUseServer={Boolean(currentBriefId)}
          />
        )}
      </main>

      <HistoryDrawer
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        briefs={historyBriefs}
        loading={historyLoading}
        scope={briefScope}
        onScopeChange={handleScopeChange}
        teamCode={user.teamCode || ""}
        onSaveTeamCode={handleSaveTeamCode}
        onLoadBrief={loadFromHistory}
        onDeleteBrief={deleteFromHistory}
      />

      <AnalyticsModal
        open={analyticsOpen}
        onClose={() => setAnalyticsOpen(false)}
        stats={analyticsStats}
        loading={analyticsLoading}
        scope={analyticsScope}
        onScopeChange={fetchAnalytics}
      />
    </div>
  );
}
