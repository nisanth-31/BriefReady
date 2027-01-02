import { useState } from "react";
import { GitCompare, Activity, Loader2, PlusCircle, MinusCircle, RefreshCw } from "lucide-react";

const IMPACT_STYLE = {
  HIGH: "bg-red-100 text-red-800 border-red-200",
  MEDIUM: "bg-amber-100 text-amber-800 border-amber-200",
  LOW: "bg-emerald-100 text-emerald-800 border-emerald-200",
};

export default function ScopeAndActivityPanel({
  scopeChecks = [],
  activityLog = [],
  onRunScopeCheck,
  canUseServer,
  briefId,
}) {
  const allowServer = typeof canUseServer === "boolean" ? canUseServer : Boolean(briefId);
  const [tab, setTab] = useState("scope");
  const [newMessage, setNewMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");

  const handleCheck = async (e) => {
    e.preventDefault();
    if (newMessage.trim().length < 10 || !onRunScopeCheck) return;
    setError("");
    setChecking(true);
    const err = await onRunScopeCheck(newMessage.trim());
    setChecking(false);
    if (err) {
      setError(err);
    } else {
      setNewMessage("");
    }
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="inline-flex bg-slate-100 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setTab("scope")}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              tab === "scope" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            <GitCompare className="w-3.5 h-3.5" />
            Scope Change Detector ({scopeChecks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("activity")}
            className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
              tab === "activity" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Activity History ({activityLog.length})
          </button>
        </div>
      </div>

      {tab === "scope" ? (
        <div className="space-y-4">
          <form onSubmit={handleCheck} className="space-y-2.5">
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              rows={2}
              disabled={!allowServer || checking}
              placeholder={
                allowServer
                  ? "Paste a new follow-up message from the client (e.g. 'Also add Razorpay payment, admin dashboard, and finish in 1 week')..."
                  : "Save this brief to MongoDB first to run scope checks"
              }
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 disabled:bg-slate-100"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] text-slate-500">
                Compares the follow-up message directly against your original client request.
              </span>
              <button
                type="submit"
                disabled={!allowServer || checking || newMessage.trim().length < 10}
                className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white transition cursor-pointer"
              >
                {checking ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <GitCompare className="w-3.5 h-3.5" />}
                {checking ? "Comparing Scope..." : "Detect Scope Changes"}
              </button>
            </div>
            {error && <p className="text-xs text-red-600 font-medium">{error}</p>}
          </form>

          {scopeChecks.length > 0 && (
            <div className="space-y-3 pt-2">
              {scopeChecks.map((sc, idx) => (
                <div key={sc._id || idx} className="rounded-xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        IMPACT_STYLE[sc.impactLevel] || IMPACT_STYLE.LOW
                      }`}
                    >
                      {sc.impactLevel} SCOPE IMPACT
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Checked by {sc.checkedBy} · {new Date(sc.checkedAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="text-sm font-medium text-slate-900">{sc.summary}</p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-lg bg-emerald-50/60 border border-emerald-200 p-2.5">
                      <p className="font-bold text-emerald-800 inline-flex items-center gap-1 mb-1">
                        <PlusCircle className="w-3.5 h-3.5" /> Added ({sc.added?.length || 0})
                      </p>
                      {(sc.added || []).length === 0 ? (
                        <p className="text-slate-500">None</p>
                      ) : (
                        <ul className="space-y-1 text-slate-800">
                          {sc.added.map((a, i) => (
                            <li key={i}>• {a.item}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg bg-red-50/60 border border-red-200 p-2.5">
                      <p className="font-bold text-red-800 inline-flex items-center gap-1 mb-1">
                        <MinusCircle className="w-3.5 h-3.5" /> Removed ({sc.removed?.length || 0})
                      </p>
                      {(sc.removed || []).length === 0 ? (
                        <p className="text-slate-500">None</p>
                      ) : (
                        <ul className="space-y-1 text-slate-800">
                          {sc.removed.map((r, i) => (
                            <li key={i}>• {r.item}</li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <div className="rounded-lg bg-amber-50/60 border border-amber-200 p-2.5">
                      <p className="font-bold text-amber-800 inline-flex items-center gap-1 mb-1">
                        <RefreshCw className="w-3.5 h-3.5" /> Changed ({sc.changed?.length || 0})
                      </p>
                      {(sc.changed || []).length === 0 ? (
                        <p className="text-slate-500">None</p>
                      ) : (
                        <ul className="space-y-1 text-slate-800">
                          {sc.changed.map((c, i) => (
                            <li key={i}>
                              • {c.item} <span className="text-slate-500">({c.before} → {c.after})</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2 max-h-72 overflow-y-auto">
          {activityLog.length === 0 ? (
            <p className="text-xs text-slate-400">No activity recorded yet.</p>
          ) : (
            [...activityLog].reverse().map((log, i) => (
              <div
                key={log._id || i}
                className="flex flex-wrap items-center justify-between gap-2 text-xs rounded-lg bg-slate-50 border border-slate-200 px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-slate-900">{log.action}</span>
                  <span className="text-slate-500"> by {log.actor}</span>
                  {log.detail && <span className="text-slate-700"> — {log.detail}</span>}
                </div>
                <span className="text-[10px] text-slate-400">
                  {new Date(log.createdAt).toLocaleString()}
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
