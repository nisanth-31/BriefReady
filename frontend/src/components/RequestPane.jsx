import { CheckSquare, Square, HelpCircle } from "lucide-react";

function highlightText(rawText, confirmed, unclear) {
  const matches = [];

  for (const item of confirmed) {
    if (item.verified && item.evidence) {
      const idx = rawText.toLowerCase().indexOf(item.evidence.toLowerCase());
      if (idx !== -1) {
        matches.push({ start: idx, end: idx + item.evidence.length, type: "confirmed" });
      }
    }
  }

  for (const item of unclear) {
    if (item.verified && item.evidence) {
      const idx = rawText.toLowerCase().indexOf(item.evidence.toLowerCase());
      if (idx !== -1) {
        matches.push({ start: idx, end: idx + item.evidence.length, type: "unclear" });
      }
    }
  }

  // Sort by start position; prefer shorter 'unclear' highlights inside 'confirmed' spans
  matches.sort((a, b) => a.start - b.start || (a.end - a.start) - (b.end - b.start));

  // Build non-overlapping character map so nested unclear phrases stay visible
  const charType = new Array(rawText.length).fill(null);
  for (const m of matches.filter((x) => x.type === "confirmed")) {
    for (let i = m.start; i < m.end; i++) charType[i] = "confirmed";
  }
  for (const m of matches.filter((x) => x.type === "unclear")) {
    for (let i = m.start; i < m.end; i++) charType[i] = "unclear";
  }

  const segments = [];
  let start = 0;
  for (let i = 1; i <= rawText.length; i++) {
    if (i === rawText.length || charType[i] !== charType[start]) {
      segments.push({ text: rawText.slice(start, i), type: charType[start] });
      start = i;
    }
  }

  return segments;
}

export default function RequestPane({
  rawText = "",
  confirmed = [],
  unclear = [],
  checklist = [],
  onToggleChecklist,
  onChecklistChange,
}) {
  const toggleHandler = onToggleChecklist || onChecklistChange;
  const safeConfirmed = Array.isArray(confirmed) ? confirmed : [];
  const safeUnclear = Array.isArray(unclear) ? unclear : [];
  const safeChecklist = Array.isArray(checklist) ? checklist : [];
  const segments = highlightText(String(rawText || ''), safeConfirmed, safeUnclear);

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col gap-6">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-bold tracking-wider uppercase text-slate-500">
            1. Original Request (Read-Only)
          </h2>
          <div className="flex items-center gap-2 text-[11px] font-medium">
            <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">Confirmed</span>
            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">Unclear</span>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
          {segments.map((seg, idx) => {
            if (seg.type === "confirmed") {
              return (
                <mark key={idx} className="bg-emerald-100 text-emerald-950 rounded px-0.5">
                  {seg.text}
                </mark>
              );
            }
            if (seg.type === "unclear") {
              return (
                <mark key={idx} className="bg-amber-200 text-amber-950 rounded px-0.5 font-medium">
                  {seg.text}
                </mark>
              );
            }
            return <span key={idx}>{seg.text}</span>;
          })}
        </p>
      </div>

      <div>
        <h3 className="text-xs font-bold tracking-wider uppercase text-slate-500 mb-3">
          Deliverables Checklist
        </h3>
        <ul className="space-y-2">
          {safeChecklist.map((item, idx) => (
            <li key={idx}>
              <button
                type="button"
                onClick={() => toggleHandler && toggleHandler(idx)}
                className="w-full flex items-start gap-2.5 text-left p-2 rounded-lg hover:bg-slate-50 transition cursor-pointer"
              >
                {item.checked ? (
                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : item.status === "unclear" ? (
                  <HelpCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                )}
                <span className="flex-1 text-sm text-slate-800">
                  {item.label}
                  {item.status === "tbd" && (
                    <span className="ml-1.5 text-[11px] font-medium text-red-600">(TBD)</span>
                  )}
                  {item.status === "unclear" && (
                    <span className="ml-1.5 text-[11px] font-medium text-amber-600">(Unclear)</span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
