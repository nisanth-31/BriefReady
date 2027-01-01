import { useState } from "react";
import {
  Search,
  FolderCheck,
  Clock,
  CheckCircle2,
  BarChart3,
  ArrowUpRight,
  Trash2,
  Users,
  ShieldCheck,
  ClipboardCheck,
} from "lucide-react";

const STATUS_BADGE = {
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  awaiting_client: "bg-amber-50 text-amber-800 border-amber-200",
  ready_for_dev: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

const STATUS_LABEL = {
  draft: "Draft",
  awaiting_client: "Awaiting Client",
  ready_for_dev: "Ready for Dev",
};

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "awaiting_client", label: "Awaiting Client" },
  { id: "ready_for_dev", label: "Ready for Dev" },
];

export default function DashboardHome({
  user,
  briefs,
  loading,
  scope,
  onScopeChange,
  onOpenBrief,
  onDeleteBrief,
  onOpenAnalytics,
}) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const readyCount = briefs.filter((b) => b.status === "ready_for_dev").length;
  const awaitingCount = briefs.filter((b) => b.status === "awaiting_client").length;
  const avgCompleteness =
    briefs.length > 0
      ? Math.round(briefs.reduce((sum, b) => sum + (b.completeness || 0), 0) / briefs.length)
      : 0;

  const filtered = briefs.filter((b) => {
    const matchesStatus = statusFilter === "all" || b.status === statusFilter;
    const matchesQuery = `${b.summary} ${b.createdByName || ""} ${b.assignee || ""}`
      .toLowerCase()
      .includes(query.toLowerCase());
    return matchesStatus && matchesQuery;
  });

  return (
    <section className="space-y-5 animate-fade-up print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
            Welcome back, {user?.name || "Developer"}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Track requirements, monitor client replies, and ship briefs with zero guesswork.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAnalytics}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 hover:shadow-md text-slate-700 shadow-sm transition cursor-pointer"
        >
          <BarChart3 className="w-3.5 h-3.5 text-blue-600" />
          View Full Analytics
        </button>
      </div>

      {/* 4 Premium KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-500 to-indigo-500" />
          <div className="flex items-center gap-3 pt-1">
            <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 shrink-0">
              <FolderCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Total Briefs</p>
              <p className="text-2xl font-extrabold text-slate-900">{briefs.length}</p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
          <div className="flex items-center gap-3 pt-1">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600 shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Ready for Dev</p>
              <p className="text-2xl font-extrabold text-emerald-700">{readyCount}</p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-400 to-orange-500" />
          <div className="flex items-center gap-3 pt-1">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600 shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Awaiting Client</p>
              <p className="text-2xl font-extrabold text-amber-700">{awaitingCount}</p>
            </div>
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-slate-700 to-slate-900" />
          <div className="flex items-center gap-3 pt-1">
            <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-medium text-slate-500">Avg Completeness</p>
              <p className="text-2xl font-extrabold text-slate-900">{avgCompleteness}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Cards */}
      <div className="bg-white/90 backdrop-blur border border-slate-200/90 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex bg-slate-100 rounded-xl p-1">
            <button
              type="button"
              onClick={() => onScopeChange("mine")}
              className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                scope === "mine" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              My Briefs
            </button>
            <button
              type="button"
              onClick={() => onScopeChange("team")}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition cursor-pointer ${
                scope === "team" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Team Briefs
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search briefs, author, or owner..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 transition"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`text-[11px] font-semibold px-3 py-1 rounded-full border transition cursor-pointer ${
                statusFilter === f.id
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 text-center py-10">Loading your dashboard...</p>
        ) : filtered.length === 0 ? (
          <div className="text-center py-12 px-4 border border-dashed border-slate-200 rounded-2xl bg-slate-50/60">
            <ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-700">
              {briefs.length === 0 ? "No briefs yet" : "No briefs match your filter"}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {scope === "team" && !user?.teamCode
                ? "Open Briefs in the top bar to enter a Team Code and view shared briefs."
                : "Paste or dictate a client request above to create your first evidence-backed brief."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-slate-200/90 hover:border-blue-300 hover:shadow-lg hover:-translate-y-0.5 transition p-4 flex flex-col justify-between bg-white group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                        STATUS_BADGE[item.status] || STATUS_BADGE.draft
                      }`}
                    >
                      {STATUS_LABEL[item.status] || "Draft"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      {item.verifiedCount}/{item.totalChecked}
                    </span>
                  </div>

                  <p className="text-sm font-semibold text-slate-900 line-clamp-2 group-hover:text-blue-700 transition leading-snug">
                    {item.summary}
                  </p>

                  <div className="mt-3.5">
                    <div className="flex justify-between text-[10px] font-medium text-slate-500 mb-1">
                      <span>Completeness</span>
                      <span className="text-slate-900 font-bold">{item.completeness}%</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.completeness >= 75
                            ? "bg-gradient-to-r from-emerald-500 to-teal-500"
                            : item.completeness >= 40
                            ? "bg-gradient-to-r from-amber-400 to-orange-500"
                            : "bg-gradient-to-r from-red-500 to-rose-500"
                        }`}
                        style={{ width: `${item.completeness}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 truncate">
                    {item.createdByName || "You"} · {new Date(item.createdAt).toLocaleDateString()}
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {scope === "mine" && (
                      <button
                        type="button"
                        onClick={() => onDeleteBrief(item.id)}
                        title="Delete brief"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenBrief(item.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-blue-600 text-white transition cursor-pointer"
                    >
                      Open
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
