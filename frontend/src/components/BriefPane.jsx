import { useState } from "react";
import { Copy, Check, Download, Printer, Share2, Loader2, Link2 } from "lucide-react";

const TEMPLATES = [
  { id: "proposal", label: "Proposal" },
  { id: "dev_spec", label: "Dev Spec" },
  { id: "sign_off", label: "Sign-Off" },
];

async function copyTextSafely(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to legacy copy method
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  return ok;
}

export default function BriefPane({
  brief,
  setBrief,
  onBriefChange,
  checklist = [],
  clarifyToken,
  clarifyUrl,
  onSaveShare,
  onSave,
  saving = false,
  shareNotice,
  onNotify,
}) {
  const updateBrief = setBrief || onBriefChange;
  const saveHandler = onSaveShare || onSave;
  const resolvedClarifyUrl =
    clarifyUrl ||
    (clarifyToken
      ? `${window.location.origin}${window.location.pathname}?clarify=${clarifyToken}`
      : "");

  const [template, setTemplate] = useState("proposal");
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const safeSummary = brief?.summary || "";
  const safeFields = Array.isArray(brief?.fields) ? brief.fields : [];
  const safeChecklist = Array.isArray(checklist) ? checklist : [];

  const handleFieldChange = (index, value) => {
    if (!updateBrief || !brief) return;
    const updated = safeFields.map((f, i) => (i === index ? { ...f, value } : f));
    updateBrief({ ...brief, fields: updated });
  };

  const formatMarkdown = () => {
    if (template === "dev_spec") {
      return [
        "# Internal Dev Specification",
        "",
        "## Scope Summary",
        safeSummary,
        "",
        "## Confirmed & Open Parameters",
        ...safeFields.map((f) => `- \`${f.label}\`: ${f.value}`),
        "",
        "## Engineering Checklist",
        ...safeChecklist.map(
          (item) =>
            `- [${item.checked ? "x" : " "}] ${item.label}${
              item.status === "tbd" && !item.checked ? " *(Blocked: TBD)*" : ""
            }`
        ),
      ].join("\n");
    }

    if (template === "sign_off") {
      return [
        "# Client Scope Sign-Off Sheet",
        "",
        `> ${safeSummary}`,
        "",
        "## Agreed Scope & Open Items",
        ...safeFields.map((f) => `- **${f.label}:** ${f.value}`),
        "",
        "## Deliverables Confirmation",
        ...safeChecklist.map((item) => `- [${item.checked ? "x" : " "}] ${item.label}`),
        "",
        "**Client Approval:** ______________________  **Date:** ____________",
      ].join("\n");
    }

    return [
      "# Project Proposal Brief",
      "",
      "## Summary",
      safeSummary,
      "",
      "## Project Details",
      ...safeFields.map((f) => `- **${f.label}:** ${f.value}`),
      "",
      "## Deliverables Checklist",
      ...safeChecklist.map(
        (item) =>
          `- [${item.checked ? "x" : " "}] ${item.label}${
            item.status === "tbd" && !item.checked ? " *(TBD)*" : ""
          }`
      ),
      "",
      "*Prepared with BriefReady — evidence-backed requirements review.*",
    ].join("\n");
  };

  const handleCopyBrief = async () => {
    const ok = await copyTextSafely(formatMarkdown());
    if (ok) {
      setCopied(true);
      if (onNotify) onNotify("Brief copied to clipboard!", "success");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadMd = () => {
    const blob = new Blob([formatMarkdown()], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `briefready-${template}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyClarifyLink = async () => {
    if (!resolvedClarifyUrl) return;
    const ok = await copyTextSafely(resolvedClarifyUrl);
    if (ok) {
      setCopiedLink(true);
      if (onNotify) onNotify("Client clarification link copied!", "success");
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-bold tracking-widest uppercase text-slate-500">
          3. Editable Project Brief
        </h2>
        <button
          type="button"
          onClick={handleCopyBrief}
          className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition cursor-pointer print:hidden"
        >
          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied!" : "Copy Brief"}
        </button>
      </div>

      {/* Template Switcher */}
      <div className="grid grid-cols-3 bg-slate-100 rounded-xl p-1 print:hidden">
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTemplate(t.id)}
            className={`text-[11px] font-semibold py-1.5 rounded-lg transition cursor-pointer ${
              template === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 mb-1">Summary</label>
        <textarea
          value={safeSummary}
          onChange={(e) => updateBrief && updateBrief({ ...brief, summary: e.target.value })}
          rows={3}
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 resize-y"
        />
      </div>

      <div className="space-y-3">
        {safeFields.map((field, idx) => {
          const isTbd = (field.value || "").trim().toLowerCase().includes("to be confirmed");
          return (
            <div key={idx}>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {field.label}
              </label>
              <input
                type="text"
                value={field.value || ""}
                onChange={(e) => handleFieldChange(idx, e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/30 transition ${
                  isTbd
                    ? "border-red-200 bg-red-50/40 text-red-700 focus:border-red-400"
                    : "border-slate-300 bg-white text-slate-900 focus:border-blue-600"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Public Client Clarification Link */}
      {resolvedClarifyUrl && (
        <button
          type="button"
          onClick={handleCopyClarifyLink}
          className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 transition cursor-pointer print:hidden"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5" />}
          {copiedLink ? "Client Clarification Link Copied!" : "Copy Client Clarification Link (No Login)"}
        </button>
      )}

      {/* Export & Save Bar */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          onClick={handleDownloadMd}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          .md File
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          Print / PDF
        </button>
        <button
          type="button"
          onClick={() => saveHandler && saveHandler()}
          disabled={saving}
          className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 text-white transition cursor-pointer ml-auto"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Share2 className="w-3.5 h-3.5" />}
          {saving ? "Saving..." : "Save & Share"}
        </button>
      </div>

      {shareNotice && (
        <div
          className={`text-xs rounded-lg px-3 py-2 border print:hidden ${
            shareNotice.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-amber-50 border-amber-200 text-amber-800"
          }`}
        >
          {shareNotice.text}
        </div>
      )}
    </section>
  );
}
