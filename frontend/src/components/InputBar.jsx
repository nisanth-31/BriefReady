import { useRef, useState } from "react";
import { Sparkles, FileText, Loader2, ShieldCheck, Mic, MicOff, Languages } from "lucide-react";

const SAMPLES = [
  {
    label: "Clothing Store",
    type: "ecommerce",
    text: "Build a modern e-commerce website for my clothing business so customers can browse and order online. Complete it ASAP.",
  },
  {
    label: "Dental App",
    type: "mobile_app",
    text: "I need a simple mobile app for my dental clinic where patients can book appointments. Make it clean and user friendly. Need it before next month.",
  },
  {
    label: "Tamil Sample",
    type: "website",
    text: "எனது கடைக்கு ஒரு modern website வேண்டும். வாடிக்கையாளர்கள் products பார்க்கவும் order செய்யவும் வேண்டும். ASAP முடித்து கொடுங்கள்.",
  },
];

const VOICE_LANGS = [
  { code: "en-IN", label: "English" },
  { code: "ta-IN", label: "தமிழ் (Tamil)" },
  { code: "hi-IN", label: "हिन्दी (Hindi)" },
];

export default function InputBar({
  rawText = "",
  setRawText,
  onRawTextChange,
  projectType = "auto",
  setProjectType,
  onProjectTypeChange,
  onAnalyze,
  loading = false,
  slowWarning = false,
  error = "",
}) {
  const updateRawText = setRawText || onRawTextChange;
  const updateProjectType = setProjectType || onProjectTypeChange;

  const [voiceLang, setVoiceLang] = useState("en-IN");
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const recognitionRef = useRef(null);

  const applyRawText = (next) => {
    if (!updateRawText) return;
    if (typeof next === "function") {
      updateRawText(next(rawText));
    } else {
      updateRawText(next);
    }
  };

  const toggleVoice = () => {
    setVoiceError("");
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceError("Voice dictation is not supported in this browser. Try Chrome or Edge.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = voiceLang;
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        if (event.results[i].isFinal) {
          transcript += `${event.results[i][0].transcript} `;
        }
      }
      if (transcript.trim()) {
        applyRawText((prev) => (prev ? `${prev.trim()} ${transcript.trim()}` : transcript.trim()));
      }
    };

    recognition.onerror = (event) => {
      setVoiceError(`Voice error: ${event.error}`);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  };

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <FileText className="w-4 h-4 text-blue-600" />
          <span>Client Project Request</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
            <Languages className="w-3 h-3" /> EN / தமிழ் / हिन्दी
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-slate-500 mr-1">Try sample:</span>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => {
                applyRawText(s.text);
                if (updateProjectType) updateProjectType(s.type);
              }}
              className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-700 transition cursor-pointer"
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <textarea
          value={rawText}
          onChange={(e) => applyRawText(e.target.value)}
          rows={3}
          placeholder="Paste a client message (English, Tamil, Hindi) or click the Mic button to dictate call notes..."
          className="w-full rounded-xl border border-slate-300 bg-slate-50/40 pl-4 pr-14 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 focus:bg-white transition resize-y"
        />

        <button
          type="button"
          onClick={toggleVoice}
          title={listening ? "Stop voice dictation" : "Start voice dictation"}
          className={`absolute right-3 top-3 p-2 rounded-lg border transition cursor-pointer ${
            listening
              ? "bg-red-600 border-red-600 text-white animate-pulse"
              : "bg-white border-slate-300 text-slate-600 hover:bg-slate-100"
          }`}
        >
          {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={projectType}
            onChange={(e) => updateProjectType && updateProjectType(e.target.value)}
            aria-label="Project type"
            className="text-xs font-medium rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 cursor-pointer"
          >
            <option value="auto">Type: Auto-Detect</option>
            <option value="website">Business Website</option>
            <option value="ecommerce">E-commerce Store</option>
            <option value="mobile_app">Mobile App</option>
            <option value="web_app">Web App / SaaS</option>
          </select>

          <select
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value)}
            aria-label="Voice dictation language"
            className="text-xs font-medium rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600 cursor-pointer"
          >
            {VOICE_LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                Mic: {l.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {listening ? "Listening..." : `${rawText.length.toLocaleString()} chars`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onAnalyze && onAnalyze(rawText)}
          disabled={loading || rawText.trim().length < 10}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white text-sm font-semibold shadow-sm transition cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {slowWarning ? "Waking server & verifying..." : "Analyzing & Verifying..."}
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Analyze Request
            </>
          )}
        </button>
      </div>

      {voiceError && (
        <div className="mt-2.5 rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-800">
          {voiceError}
        </div>
      )}

      {error && (
        <div className="mt-3 rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
