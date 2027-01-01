import { useEffect, useState } from "react";
import { X, Trash2, Clock, Search, FolderOpen, Users } from "lucide-react";

const STATUS_BADGE = {
  draft: "bg-slate-100 text-slate-700",
  awaiting_client: "bg-amber-100 text-amber-800",
  ready_for_dev: "bg-emerald-100 text-emerald-800",
};

const STATUS_LABEL = {
  draft: "Draft",
  awaiting_client: "Awaiting Client",
  ready_for_dev: "Ready for Dev",
};

export default function HistoryDrawer({
  open,
  onClose,
  briefs,
  loading,
  scope,
  onScopeChange,
  teamCode,
  onSaveTeamCode,
  onLoadBrief,
  onDeleteBrief,
}) {
  const [query, setQuery] = useState("");
  const [draftTeamCode, setDraftTeamCode] = useState(teamCode || "");
  const [savingCode, setSavingCode] = useState(false);

  useEffect(() => {
    setDraftTeamCode(teamCode || "");
  }, [teamCode]);

  if (!open) return null;

  const filtered = briefs.filter((b) =>
    `${b.summary} ${b.createdByName || ""} ${b.assignee || ""}`
      .toLowerCase()
      .includes(query.toLowerCase())
  );

  const handleJoinTeam = async (e) => {
    e.preventDefault();
    setSavingCode(true);
    await onSaveTeamCode(draftTeamCode.trim().toUpperCase());
    setSavingCode(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end print:hidden">
      <div className="fixed inset-0 bg-slate-900/40" onClick={onClose} />

      <aside className="relative w-full max-w-md bg-white h-full shadow-2xl flex flex-col border-l border-slate-200">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Briefs Library</h2>
            <p className="text-xs text-slate-500">
              {teamCode ? `Team Code: ${teamCode}` : "No team joined yet"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scope Tabs */}
        <div className="px-4 pt-3">
          <div className="grid grid-cols-2 bg-slate-100 rounded-xl p-1">
            <button
              type="button"
              onClick={() => onScopeChange("mine")}
              className={`text-xs font-semibold py-1.5 rounded-lg transition cursor-pointer ${
                scope === "mine" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              My Briefs
            </button>
            <button
              type="button"
              onClick={() => onScopeChange("team")}
              className={`text-xs font-semibold py-1.5 rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1 ${
                scope === "team" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Team Briefs
            </button>
          </div>
        </div>

        {/* Team Code Join Bar */}
        <form onSubmit={handleJoinTeam} className="px-4 py-3 border-b border-slate-100 flex gap-2">
          <input
            type="text"
            value={draftTeamCode}
            onChange={(e) => setDraftTeamCode(e.target.value.toUpperCase())}
            placeholder="Enter Team Code (e.g. TEAM-BRIEF)"
            className="flex-1 text-xs font-mono uppercase rounded-lg border border-slate-300 px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
          />
          <button
            type="submit"
            disabled={savingCode}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
          >
            {savingCode ? "..." : "Set Team"}
          </button>
        </form>

        {/* Search */}
        <div className="px-4 py-2.5 border-b border-slate-100">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search summary, author, or owner..."
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {loading && (
            <p className="text-xs text-slate-500 text-center py-8">Loading briefs...</p>
          )}

          {!loading && scope === "team" && !teamCode && (
            <div className="text-center py-10 px-4">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">Join a Team First</p>
              <p className="text-xs text-slate-500 mt-1">
                Enter a shared Team Code above (like <span className="font-mono">JUDGE-TEAM</span>)
                to see your teammates' briefs.
              </p>
            </div>
          )}

          {!loading && (scope === "mine" || teamCode) && filtered.length === 0 && (
            <div className="text-center py-12 px-4">
              <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-700">No briefs found</p>
              <p className="text-xs text-slate-500 mt-1">
                Analyze a request to save it here automatically.
              </p>
            </div>
          )}

          {!loading &&
            filtered.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 hover:border-blue-300 p-3.5 transition group bg-white"
              >
                <button
                  type="button"
                  onClick={() => onLoadBrief(item.id)}
                  className="w-full text-left cursor-pointer"
                >
                  <p className="text-sm font-medium text-slate-900 line-clamp-2 group-hover:text-blue-700 transition">
                    {item.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2 text-[10px] font-semibold">
                    <span
                      className={`px-2 py-0.5 rounded-full ${
                        STATUS_BADGE[item.status] || STATUS_BADGE.draft
                      }`}
                    >
                      {STATUS_LABEL[item.status] || "Draft"}
                    </span>
                    <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                      {item.completeness}% Complete
                    </span>
                    {item.createdByName && (
                      <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                        By {item.createdByName}
                      </span>
                    )}
                  </div>
                </button>

                <div className="flex items-center justify-between mt-2.5 pt-2 border-t border-slate-100">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                    <Clock className="w-3 h-3" />
                    {new Date(item.createdAt).toLocaleDateString()}
                    {item.assignee ? ` · Owner: ${item.assignee}` : ""}
                  </span>
                  {scope === "mine" && (
                    <button
                      type="button"
                      onClick={() => onDeleteBrief(item.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:bg-red-50 px-2 py-1 rounded-md transition cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
        </div>
      </aside>
    </div>
  );
}
