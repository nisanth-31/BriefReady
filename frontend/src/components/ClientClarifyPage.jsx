import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Send, ShieldCheck } from "lucide-react";

export default function ClientClarifyPage({ apiBase, clarifyToken, token }) {
  const resolvedToken = clarifyToken || token;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState("");
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState([]);
  const [clientName, setClientName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!resolvedToken) {
      setError("Invalid or missing clarification link.");
      setLoading(false);
      return;
    }

    fetch(`${apiBase}/api/public/clarify/${resolvedToken}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Invalid clarification link.");
        setSummary(data.summary);
        setQuestions(data.questions || []);
        setAnswers((data.questions || []).map((q) => q.answer || ""));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [apiBase, resolvedToken]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!resolvedToken) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`${apiBase}/api/public/clarify/${resolvedToken}/answers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientName, answers }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit responses.");
      setQuestions(data.questions || questions);
      setSubmitted(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f6fa] flex items-center justify-center text-sm text-slate-600">
        Loading project clarification questions...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f6fa] py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="bg-[#0B1221] text-white px-6 py-5">
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400">
            BriefReady · Client Clarification Form
          </p>
          <h1 className="text-xl font-bold mt-0.5">Quick Project Questions</h1>
          <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{summary}</p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {submitted ? (
            <div className="text-center py-8 space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h2 className="text-lg font-bold text-slate-900">Thank you! Replies Saved</h2>
              <p className="text-sm text-slate-600">
                Your answers have been sent directly to the development team’s project brief.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Name (optional)
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Priya"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                />
              </div>

              {questions.map((q, idx) => (
                <div key={idx} className="rounded-xl border border-slate-200 p-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                      Q{idx + 1} · {q.priority}
                    </span>
                    <span className="text-[11px] text-slate-500">{q.gap}</span>
                  </div>
                  <p className="text-sm font-medium text-slate-900">{q.text}</p>
                  <textarea
                    rows={2}
                    value={answers[idx] || ""}
                    onChange={(e) => {
                      const next = [...answers];
                      next[idx] = e.target.value;
                      setAnswers(next);
                    }}
                    placeholder="Type your answer here..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                  />
                </div>
              ))}

              <button
                type="submit"
                disabled={submitting || !resolvedToken}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white text-sm font-semibold transition cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                {submitting ? "Submitting..." : "Submit Clarifications"}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                No account required · Answers sync directly to the team brief
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
