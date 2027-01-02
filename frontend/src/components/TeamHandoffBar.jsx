import { useState } from "react";
import { User, MessageSquarePlus, Send, ChevronDown, ChevronUp } from "lucide-react";

const STATUS_OPTIONS = [
  { id: "draft", label: "Draft", active: "bg-slate-900 text-white border-slate-900" },
  {
    id: "awaiting_client",
    label: "Awaiting Client",
    active: "bg-amber-500 text-white border-amber-500",
  },
  {
    id: "ready_for_dev",
    label: "Ready for Dev",
    active: "bg-emerald-600 text-white border-emerald-600",
  },
];

export default function TeamHandoffBar({
  status = "draft",
  onStatusChange,
  assignee = "",
  onAssigneeChange,
  teamNotes = [],
  onAddNote,
  canSaveNotes,
  isSaved,
}) {
  const allowNotes = typeof canSaveNotes === "boolean" ? canSaveNotes : Boolean(isSaved);
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleNoteSubmit = async (e) => {
    e.preventDefault();
    if (!noteText.trim() || !onAddNote) return;
    setSubmitting(true);
    const ok = await onAddNote(noteText.trim());
    if (ok) setNoteText("");
    setSubmitting(false);
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl px-5 py-3.5 shadow-sm print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Status Pipeline */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            Handoff Status:
          </span>
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => onStatusChange && onStatusChange(opt.id)}
              className={`text-xs font-semibold px-3 py-1 rounded-full border transition cursor-pointer ${
                status === opt.id
                  ? opt.active
                  : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {/* Assignee + Notes toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5" />
            <input
              type="text"
              value={assignee}
              onChange={(e) => onAssigneeChange && onAssigneeChange(e.target.value)}
              placeholder="Assign owner..."
              aria-label="Assign owner"
              className="pl-8 pr-3 py-1 text-xs rounded-lg border border-slate-300 bg-slate-50/50 text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 w-40"
            />
          </div>

          <button
            type="button"
            onClick={() => setNotesOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            Team Notes ({teamNotes.length})
            {notesOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Collapsible Internal Dev Notes */}
      {notesOpen && (
        <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
          {teamNotes.length === 0 ? (
            <p className="text-xs text-slate-400">
              No internal notes yet. Add handoff reminders for your dev team below.
            </p>
          ) : (
            <ul className="space-y-1.5 max-h-40 overflow-y-auto">
              {teamNotes.map((n, i) => (
                <li
                  key={n._id || i}
                  className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 flex items-start justify-between gap-3"
                >
                  <div>
                    <span className="font-semibold text-slate-800">{n.author}: </span>
                    <span className="text-slate-700">{n.text}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {new Date(n.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={handleNoteSubmit} className="flex gap-2">
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              disabled={!allowNotes || submitting}
              placeholder={
                allowNotes
                  ? "Add an internal note (e.g. Confirm Razorpay vs Stripe before sprint)..."
                  : "Save this brief to MongoDB first to add team notes"
              }
              className="flex-1 text-xs rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 disabled:bg-slate-100"
            />
            <button
              type="submit"
              disabled={!allowNotes || submitting || !noteText.trim()}
              className="inline-flex items-center gap-1 text-xs font-semibold px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Post
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
