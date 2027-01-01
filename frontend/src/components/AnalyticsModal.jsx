import { X, BarChart3, ShieldCheck, AlertCircle } from "lucide-react";

export default function AnalyticsModal({ open, onClose, stats, loading, scope, onScopeChange }) {
  if (!open) return null;

  const total = stats?.totalBriefs || 0;
  const pct = (n) => (total > 0 ? Math.round((n / total) * 100) : 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
      <div className="fixed inset-0 bg-slate-900/50" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-[#0B1221] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-400" />
            <div>
              <h2 className="text-sm font-bold">Team Analytics Dashboard</h2>
              <p className="text-[11px] text-slate-300">Live MongoDB Atlas aggregation</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="inline-flex bg-slate-100 rounded-xl p-1">
            {["mine", "team"].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onScopeChange(s)}
                className={`text-xs font-semibold px-4 py-1.5 rounded-lg transition cursor-pointer ${
                  scope === s ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
                }`}
              >
                {s === "mine" ? "My Briefs" : "Team Briefs"}
              </button>
            ))}
          </div>

          {loading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading analytics...</p>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                  <p className="text-[11px] font-medium text-slate-500">Total Briefs</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">{total}</p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                  <p className="text-[11px] font-medium text-slate-500">Avg Completeness</p>
                  <p className="text-2xl font-bold text-amber-600 mt-1">
                    {stats?.avgCompleteness || 0}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
                  <p className="text-[11px] font-medium text-slate-500 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Quotes
                  </p>
                  <p className="text-2xl font-bold text-emerald-600 mt-1">
                    {stats?.verificationRate ?? 100}%
                  </p>
                </div>
              </div>

              {/* Status Breakdown */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Briefs by Handoff Status
                </h3>
                {[
                  { key: "draft", label: "Draft", color: "bg-slate-600" },
                  { key: "awaiting_client", label: "Awaiting Client", color: "bg-amber-500" },
                  { key: "ready_for_dev", label: "Ready for Dev", color: "bg-emerald-600" },
                ].map((row) => {
                  const count = stats?.byStatus?.[row.key] || 0;
                  return (
                    <div key={row.key}>
                      <div className="flex justify-between text-xs font-medium mb-1">
                        <span className="text-slate-700">{row.label}</span>
                        <span className="text-slate-500">
                          {count} ({pct(count)}%)
                        </span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${row.color}`}
                          style={{ width: `${pct(count)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Top Missing Requirements */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Most Common Missing Requirements
                </h3>
                {(stats?.topMissing || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No missing fields tracked yet.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {stats.topMissing.map((item) => (
                      <span
                        key={item.field}
                        className="inline-flex items-center gap-1.5 text-xs font-medium bg-red-50 border border-red-200 text-red-800 px-3 py-1 rounded-full"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                        {item.field}
                        <span className="text-[10px] font-bold bg-red-100 px-1.5 py-0.5 rounded-full">
                          {item.count}
                        </span>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
