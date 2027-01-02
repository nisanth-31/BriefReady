import { useEffect, useState } from "react";
import { X, Save, Loader2, Check, Copy, ShieldCheck, Users, Mail } from "lucide-react";

export default function ProfileModal({ open, onClose, user, briefsCount, onSaveProfile }) {
  const [name, setName] = useState(user?.name || "");
  const [jobTitle, setJobTitle] = useState(user?.jobTitle || "Developer");
  const [teamCode, setTeamCode] = useState(user?.teamCode || "");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (open && user) {
      setName(user.name || "");
      setJobTitle(user.jobTitle || "Developer");
      setTeamCode(user.teamCode || "");
      setNotice(null);
    }
  }, [open, user]);

  if (!open || !user) return null;

  const initials = (user.name || "U")
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const err = await onSaveProfile({ name, jobTitle, teamCode });
    setSaving(false);
    if (err) {
      setNotice({ type: "error", text: err });
    } else {
      setNotice({ type: "success", text: "Profile saved to MongoDB Atlas." });
    }
  };

  const handleCopyTeamCode = async () => {
    if (!teamCode) return;
    await navigator.clipboard?.writeText(teamCode).catch(() => {});
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 print:hidden">
      <div className="fixed inset-0 bg-slate-900/55 backdrop-blur-sm" onClick={onClose} />

      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-fade-up">
        <div
          className="px-6 py-5 text-white flex items-center justify-between"
          style={{
            background: "linear-gradient(135deg, #0b1326 0%, #101c3a 65%, #0e243c 100%)",
          }}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-emerald-400 flex items-center justify-center text-base font-extrabold text-white shadow-lg">
              {initials}
            </div>
            <div>
              <h2 className="text-base font-bold leading-tight">{user.name}</h2>
              <p className="text-xs text-blue-200">{user.jobTitle || "Developer"}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <p className="text-slate-500 font-medium">My Briefs</p>
              <p className="text-lg font-extrabold text-slate-900 mt-0.5">{briefsCount}</p>
            </div>
            <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3">
              <p className="text-emerald-700 font-medium inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" /> Account Role
              </p>
              <p className="text-sm font-bold text-emerald-900 mt-1 capitalize">
                {user.role === "judge" ? "Hackathon Judge" : "Team Member"}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email (read-only)
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500">
              <Mail className="w-4 h-4 text-slate-400 shrink-0" />
              <span className="truncate">{user.email}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Job Role / Title
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="e.g. Full-Stack Developer, UI/UX Designer"
              className="w-full rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Team Workspace Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Users className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={teamCode}
                  onChange={(e) => setTeamCode(e.target.value.toUpperCase())}
                  placeholder="e.g. TEAM-BRIEF"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 font-mono text-sm uppercase focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                />
              </div>
              <button
                type="button"
                disabled={!teamCode}
                onClick={handleCopyTeamCode}
                className="px-3 rounded-xl border border-slate-300 hover:bg-slate-100 disabled:opacity-40 text-slate-700 cursor-pointer"
                title="Copy team code"
              >
                {copiedCode ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {notice && (
            <div
              className={`rounded-xl px-3.5 py-2 text-xs font-medium border ${
                notice.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-700"
              }`}
            >
              {notice.text}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-blue-600 disabled:bg-slate-300 text-white text-sm font-semibold transition cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
