import { useState } from "react";
import {
  ShieldCheck,
  Check,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Mail,
  MessageCircle,
  ArrowRightCircle,
} from "lucide-react";

const PRIORITY_STYLE = {
  "P1 HIGH": "bg-red-100 text-red-800 border border-red-200",
  "P2 MED": "bg-amber-100 text-amber-800 border border-amber-200",
  "P3 SCOPE": "bg-blue-100 text-blue-800 border border-blue-200",
};

export default function ReviewPane({
  confirmed = [],
  unclear = [],
  missing = [],
  questions = [],
  verificationSummary,
  activeQuote,
  onSelectQuote,
  onSaveAnswer,
  onApplyToBrief,
  onApplyReplyToBrief,
  canSaveAnswers,
}) {
  const applyHandler = onApplyToBrief || onApplyReplyToBrief;
  const allowSaveAnswers =
    typeof canSaveAnswers === "boolean" ? canSaveAnswers : Boolean(onSaveAnswer);

  const [copiedMode, setCopiedMode] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [draftAnswer, setDraftAnswer] = useState("");
  const [savingIdx, setSavingIdx] = useState(null);
  const [appliedIdx, setAppliedIdx] = useState(null);

  const safeConfirmed = Array.isArray(confirmed) ? confirmed : [];
  const safeUnclear = Array.isArray(unclear) ? unclear : [];
  const safeMissing = Array.isArray(missing) ? missing : [];
  const safeQuestions = Array.isArray(questions) ? questions : [];
  const pendingQuestions = safeQuestions.filter((q) => !q.answer?.trim());
  const answeredCount = safeQuestions.length - pendingQuestions.length;

  const copyFollowUp = async (mode) => {
    const list = pendingQuestions.length > 0 ? pendingQuestions : safeQuestions;
    const text =
      mode === "whatsapp"
        ? [
            "Hi! Quick check before we lock in the project scope:",
            ...list.map((q, i) => `${i + 1}) ${q.text}`),
            "Let us know when you get a minute — thanks!",
          ].join("\n")
        : [
            "Subject: Quick clarification before starting your project",
            "",
            "Hi,",
            "",
            "Thanks for sharing the project details! To make sure our timeline and deliverables match your expectations, could you confirm these open points?",
            "",
            ...list.map((q, i) => `${i + 1}. ${q.text} (${q.gap})`),
            "",
            "Once confirmed, we'll finalize the brief and get started.",
            "",
            "Best regards,",
          ].join("\n");

    await navigator.clipboard.writeText(text);
    setCopiedMode(mode);
    setTimeout(() => setCopiedMode(""), 2000);
  };

  const handleSave = async (idx) => {
    if (!onSaveAnswer) return;
    setSavingIdx(idx);
    const ok = await onSaveAnswer(idx, draftAnswer);
    setSavingIdx(null);
    if (ok) {
      setEditingIndex(null);
      setDraftAnswer("");
    }
  };

  const handleApply = (idx, q) => {
    if (!applyHandler) return;
    applyHandler(q);
    setAppliedIdx(idx);
    setTimeout(() => setAppliedIdx(null), 2000);
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold tracking-widest uppercase text-slate-500">
          2. Requirement Review
        </h2>
        {verificationSummary && (
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
              verificationSummary.flaggedCount === 0
                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                : "bg-amber-50 text-amber-700 border border-amber-200"
            }`}
          >
            {verificationSummary.flaggedCount === 0 ? (
              <ShieldCheck className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            {verificationSummary.verifiedCount}/{verificationSummary.totalChecked} Verified
          </span>
        )}
      </div>

      {/* Confirmed */}
      <div>
        <h3 className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-2">
          Confirmed ({safeConfirmed.length})
        </h3>
        <div className="space-y-2">
          {safeConfirmed.map((c, i) => {
            const isSelected = activeQuote === c.evidence;
            return (
              <button
                key={i}
                type="button"
                onClick={() => onSelectQuote && onSelectQuote(isSelected ? null : c.evidence)}
                className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20"
                    : "border-emerald-200 bg-emerald-50/50 hover:border-emerald-300"
                }`}
              >
                <p className="text-sm font-medium text-slate-900">{c.item}</p>
                <p className="text-xs text-emerald-800 mt-1 italic">“{c.evidence}”</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Unclear */}
      <div>
        <h3 className="text-[11px] font-bold text-amber-700 uppercase tracking-wider mb-2">
          Unclear ({safeUnclear.length})
        </h3>
        <div className="space-y-2">
          {safeUnclear.map((u, i) => {
            const isSelected = activeQuote === u.evidence;
            return (
              <button
                key={i}
                type="button"
                onClick={() => onSelectQuote && onSelectQuote(isSelected ? null : u.evidence)}
                className={`w-full text-left rounded-xl border p-3 transition cursor-pointer ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/40 ring-2 ring-blue-500/20"
                    : "border-amber-200 bg-amber-50/50 hover:border-amber-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-900">{u.item}</p>
                  {!u.verified && (
                    <span className="text-[10px] font-semibold bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                      Unverified
                    </span>
                  )}
                </div>
                <p className="text-xs text-amber-800 mt-1 italic">“{u.evidence}”</p>
                <p className="text-xs text-slate-600 mt-1">{u.reason}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Missing */}
      <div>
        <h3 className="text-[11px] font-bold text-red-700 uppercase tracking-wider mb-2">
          Missing ({safeMissing.length})
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {safeMissing.map((m, i) => (
            <span
              key={i}
              className="text-xs font-medium bg-red-50 border border-red-200 text-red-800 px-2.5 py-1 rounded-full"
            >
              {m.field}
            </span>
          ))}
        </div>
      </div>

      {/* Client Response Tracker + Follow-Up Draft Generator */}
      <div className="pt-3 border-t border-slate-100 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
            Client Response Tracker ({answeredCount}/{safeQuestions.length})
          </h3>
          <div className="flex gap-1.5 print:hidden">
            <button
              type="button"
              onClick={() => copyFollowUp("email")}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            >
              {copiedMode === "email" ? <Check className="w-3 h-3 text-emerald-600" /> : <Mail className="w-3 h-3" />}
              {copiedMode === "email" ? "Copied!" : "Email"}
            </button>
            <button
              type="button"
              onClick={() => copyFollowUp("whatsapp")}
              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 cursor-pointer"
            >
              {copiedMode === "whatsapp" ? <Check className="w-3 h-3" /> : <MessageCircle className="w-3 h-3" />}
              {copiedMode === "whatsapp" ? "Copied!" : "WhatsApp"}
            </button>
          </div>
        </div>

        <ol className="space-y-2.5">
          {safeQuestions.map((q, i) => {
            const hasAnswer = Boolean(q.answer?.trim());
            const isEditing = editingIndex === i;

            return (
              <li
                key={i}
                className={`rounded-xl border p-3 ${
                  hasAnswer ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5 mb-1">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      PRIORITY_STYLE[q.priority] || "bg-slate-100 text-slate-700"
                    }`}
                  >
                    Q{i + 1} · {q.priority}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                      hasAnswer ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {hasAnswer ? <><CheckCircle2 className="w-3 h-3" /> Answered</> : <><Clock className="w-3 h-3" /> Pending</>}
                  </span>
                </div>

                <p className="text-sm text-slate-900">{q.text}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{q.gap}</p>

                {hasAnswer && !isEditing && (
                  <div className="mt-2 rounded-lg bg-white border border-emerald-200 px-2.5 py-1.5 text-xs text-slate-800">
                    <span className="font-semibold text-emerald-700">Client reply: </span>
                    {q.answer}
                    {q.answeredBy && (
                      <span className="block text-[10px] text-slate-400 mt-0.5">
                        Logged by {q.answeredBy}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleApply(i, q)}
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 transition cursor-pointer print:hidden"
                    >
                      {appliedIdx === i ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Applied to Brief!
                        </>
                      ) : (
                        <>
                          <ArrowRightCircle className="w-3 h-3" /> Apply Reply to Brief
                        </>
                      )}
                    </button>
                  </div>
                )}

                {isEditing ? (
                  <div className="mt-2 space-y-2 print:hidden">
                    <input
                      type="text"
                      value={draftAnswer}
                      onChange={(e) => setDraftAnswer(e.target.value)}
                      placeholder="Type the client's reply..."
                      className="w-full text-xs rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
                    />
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        disabled={savingIdx === i}
                        onClick={() => handleSave(i)}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                      >
                        {savingIdx === i ? "Saving..." : "Save Reply"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingIndex(null);
                          setDraftAnswer("");
                        }}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  allowSaveAnswers && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingIndex(i);
                        setDraftAnswer(q.answer || "");
                      }}
                      className="mt-2 text-[11px] font-medium text-blue-700 hover:underline cursor-pointer print:hidden"
                    >
                      {hasAnswer ? "Edit client reply" : "+ Log client reply"}
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
