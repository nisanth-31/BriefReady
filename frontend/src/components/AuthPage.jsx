import { useState } from "react";
import { Loader2, ShieldCheck, ArrowRight, UserCheck } from "lucide-react";

const JUDGE_EMAIL = "judge@briefready.demo";
const JUDGE_PASS = "BriefReady@2027";

export default function AuthPage({ apiBase, onAuthSuccess }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [teamCode, setTeamCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submitAuth = async (endpoint, payload) => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed.");
      onAuthSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message || "Could not connect to server.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === "register") {
      submitAuth("register", { name, email, password, teamCode });
    } else {
      submitAuth("login", { email, password });
    }
  };

  const handleJudgeLogin = () => {
    setEmail(JUDGE_EMAIL);
    setPassword(JUDGE_PASS);
    submitAuth("login", { email: JUDGE_EMAIL, password: JUDGE_PASS });
  };

  return (
    <div className="min-h-screen bg-[#0B1221] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-slate-900 text-white px-6 py-5 border-b border-slate-800">
          <p className="text-[10px] font-bold tracking-widest uppercase text-blue-400">
            Clarity Before Development
          </p>
          <h1 className="text-2xl font-bold tracking-tight mt-0.5">BriefReady</h1>
          <p className="text-xs text-slate-300 mt-1">
            Sign in to analyze client requests and collaborate with your dev team.
          </p>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-2 bg-slate-100 rounded-xl p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`text-xs font-semibold py-2 rounded-lg transition cursor-pointer ${
                mode === "login"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
              }}
              className={`text-xs font-semibold py-2 rounded-lg transition cursor-pointer ${
                mode === "register"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "register" && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alagar Samy"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Team Code <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={teamCode}
                    onChange={(e) => setTeamCode(e.target.value.toUpperCase())}
                    placeholder="e.g. TEAM-BRIEF"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm uppercase font-mono focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Teammates using the same code can view & comment on each other's briefs.
                  </p>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === "register" ? "Minimum 6 characters" : "Enter password"}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold transition cursor-pointer"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  {mode === "login" ? "Sign In" : "Create Account"}
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 rounded-xl bg-blue-50 border border-blue-200 p-3.5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <UserCheck className="w-3.5 h-3.5" />
                Demo Account for Judges
              </span>
              <span className="text-[10px] font-semibold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                Team: JUDGE-TEAM
              </span>
            </div>
            <p className="text-[11px] text-blue-800 font-mono">
              Email: {JUDGE_EMAIL}
              <br />
              Pass: {JUDGE_PASS}
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={handleJudgeLogin}
              className="mt-2.5 w-full text-xs font-semibold py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white transition cursor-pointer"
            >
              Sign In as Judge (1-Click)
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 mt-4">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Passwords hashed with bcrypt · Isolated per user & team</span>
          </div>
        </div>
      </div>
    </div>
  );
}
