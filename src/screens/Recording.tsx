import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  CircleHelp,
  CheckCircle2,
  Check,
  Calendar,
  Info,
  MessageSquareText,
  Sun,
  Ban,
  Moon,
  Leaf,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import StatusBar from "../components/StatusBar";
import RecordingBar from "../components/RecordingBar";
import { getPatient } from "../data/patients";
import { checklistQuestions, type VisitDetail, type RecapPoint } from "../data/script";
import { KIT_ITEMS, KIT_ADVICE, type AdviceIcon } from "../data/kitItems";
import { useMicLevels } from "../lib/useMicLevels";
import { useAudioChunks } from "../lib/useAudioChunks";
import { useOnline } from "../lib/useOnline";
import {
  classifyAudioChunk,
  classifyConsent,
  classifyPhoto,
  type ReadingId,
  type KitItemId,
  type AdviceResult,
} from "../lib/contextClassifier";
import { fade, revealUp } from "../lib/motion";
import checklistIcon from "../assets/icons/checklist.svg";
import CameraCapture, { type MediaItem } from "../components/CameraCapture";

type Phase = "consent" | "checklist";
// An interrupt can fire at any point during "checklist" (i.e. once consent
// is past) and takes over the centre of the screen; dismissing it returns
// to whatever the checklist was showing, rather than ending the visit or
// forcing a fixed linear order. Exactly one can be up at a time.
// "medicineAdvice" only ever follows "medicine" (for items with real
// follow-up guidance, per KIT_ADVICE) — "advice" is the general case,
// AI-authored from whatever the ASHA just said (never a dose or schedule).
type Interrupt = "medicine" | "medicineAdvice" | "advice" | "visit" | "visitConfirmed" | null;

const ADVICE_ICONS: Record<AdviceIcon, LucideIcon> = { sun: Sun, ban: Ban, check: CheckCircle2, moon: Moon, leaf: Leaf };

// How long the booking confirmation stays up before the checklist resumes
// on its own — long enough to read, short enough not to stall the visit.
const VISIT_CONFIRMED_MS = 2000;

const READING_LABELS: Record<ReadingId, string> = {
  weight: "Weight",
  bp: "Blood pressure",
  td: "Td injection",
};

function formatSeconds(total: number) {
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Real calendar dates relative to today, not placeholders — so the date
// picker is correct whenever a visit actually happens, demo or otherwise.
function upcomingDates(count: number) {
  const out: { day: string; date: string; month: string }[] = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    out.push({ day: DAY_NAMES[d.getDay()], date: String(d.getDate()), month: MONTH_NAMES[d.getMonth()] });
  }
  return out;
}

// Reveals a line word by word. `startIndex` lets a second line continue the
// same stagger count as the first, so two separate <p> tags still read as
// one continuous reveal; `perWordDelay` is sized so the whole message (all
// lines combined) finishes within the requested time budget.
function AnimatedWords({ text, startIndex, perWordDelay }: { text: string; startIndex: number; perWordDelay: number }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <motion.span
          key={i}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: "easeOut", delay: (startIndex + i) * perWordDelay }}
          className="inline-block mr-[0.3em]"
        >
          {word}
        </motion.span>
      ))}
    </>
  );
}

// Stays mounted across phase/interrupt changes so it never re-plays an
// entrance animation or flickers — only its text/style update in place.
// Only the full checklist view (its own, separate layout) doesn't use this.
function StatusPill({
  variant,
  doneCount,
  total,
  name,
  onClick,
}: {
  // "gradient" is the only state Figma actually uses while listening —
  // including while a medicine/visit artifact is up. "danger" is reserved
  // for a tier-3 sign (not wired up yet) and matches Figma's own red exactly.
  variant: "gradient" | "danger";
  doneCount: number;
  total: number;
  name?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-[24px] px-4 py-2 min-h-12 flex items-center gap-4 ${onClick ? "cursor-pointer" : ""} ${
        variant === "danger" ? "bg-danger-bg" : ""
      }`}
      style={
        variant === "gradient"
          ? {
              backgroundImage:
                "radial-gradient(120px 60px at 100% 0%, rgba(255,239,193,0.9), rgba(255,255,255,0) 70%), linear-gradient(178deg, rgb(205,242,255) 4.74%, rgb(220,228,255) 93.49%)",
            }
          : undefined
      }
    >
      <p className={`flex-1 text-[14px] ${variant === "danger" ? "text-danger" : "text-heading"}`}>
        <span className="font-semibold">{doneCount} out of {total}</span> checks done for {name}
      </p>
      <img src={checklistIcon} className="size-6 shrink-0" alt="" />
    </div>
  );
}

// Shared look for both the fixed, Figma-verified per-item advice
// (medicineAdvice) and the general AI-authored advice artifact — a
// headline over a warm card of short, icon-led points.
function AdviceCard({
  headline,
  points,
  children,
}: {
  headline: string;
  points: { icon: LucideIcon; text: string; emphasis?: boolean }[];
  children?: ReactNode;
}) {
  return (
    <div className="flex-1 flex flex-col gap-6 justify-center py-6">
      <p className="text-[20px] font-semibold text-heading tracking-tight px-4">{headline}</p>
      <div
        className="rounded-2xl p-3 flex flex-col gap-3 mx-4"
        style={{ background: "linear-gradient(90deg, #FFE0C2 0%, #FEF6DF 55%, #FBF7EB 100%)" }}
      >
        {points.map((p, i) => (
          <div key={i} className="flex flex-col gap-3">
            {i > 0 && <div className="h-px bg-white/70 w-full" />}
            <div className="flex items-start gap-2">
              <p.icon size={20} className="text-heading shrink-0" />
              <p className={`flex-1 text-[14px] text-heading ${p.emphasis ? "font-semibold" : ""}`}>{p.text}</p>
            </div>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}

// The intro reveals in three beats rather than all at once:
// "bare"    — just the morphed-in shell, a static 00:00 timer and Help.
// "chrome"  — everything else that *isn't* the prompt fades/wipes in:
//             Stop & save, Add photos, Pause, the waveform, the checklist pill.
// "message" — once the chrome has settled, the prompt itself appears.
const BARE_TO_CHROME_MS = 1300;
const CHROME_TO_MESSAGE_MS = 450;

export default function Recording() {
  const { id } = useParams();
  const navigate = useNavigate();
  const patient = getPatient(id);

  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState<Phase>("consent");
  // Closed by default: the ASHA sees one prompt at a time, not the full list.
  // Opened manually (tap) or automatically when proactive classification can't run.
  const [checklistCollapsed, setChecklistCollapsed] = useState(true);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [interrupt, setInterrupt] = useState<Interrupt>(null);
  const [interruptKitItem, setInterruptKitItem] = useState<KitItemId | null>(null);
  // The real clip from the moment an interrupt fired — carried from
  // "medicine"/"visit" into the detail record handleStop builds, so its
  // card can actually play back that moment (not just show a timestamp).
  const [interruptClipUrl, setInterruptClipUrl] = useState<string | undefined>(undefined);
  const [adviceContent, setAdviceContent] = useState<AdviceResult | null>(null);
  const [medicinesGiven, setMedicinesGiven] = useState<{ id: KitItemId; atSeconds: number; clipUrl?: string }[]>([]);
  const [visitBooked, setVisitBooked] = useState<{ dateIndex: number; atSeconds: number; clipUrl?: string } | null>(null);
  const [selectedDate, setSelectedDate] = useState(0);
  const [photos, setPhotos] = useState<MediaItem[]>([]);
  const [showCamera, setShowCamera] = useState(false);
  const [classifyFailures, setClassifyFailures] = useState(0);
  const [introStage, setIntroStage] = useState<"bare" | "chrome" | "message">("bare");

  // Readings (weight/BP/Td), flagged observations and summary points are
  // never pre-filled — they only appear once the live classifier (or a
  // photo scan) actually surfaces them during this recording.
  const [readings, setReadings] = useState<{ id: ReadingId; value: string; heardAs: string; atSeconds: number; clipUrl?: string }[]>(
    []
  );
  const [observations, setObservations] = useState<RecapPoint[]>([]);
  const [summaryPoints, setSummaryPoints] = useState<RecapPoint[]>([]);
  // The real, live transcript of this visit — built from what the
  // classifier actually heard in each chunk, timestamped and clip-backed.
  // Also fed back to the classifier as rolling context (see transcriptRef).
  const [transcript, setTranscript] = useState<RecapPoint[]>([]);

  const dates = useMemo(() => upcomingDates(3), []);

  // Kept fresh every render so the async classify callback can read current
  // values without a stale closure — same pattern for all of these.
  const secondsRef = useRef(0);
  secondsRef.current = seconds;
  const interruptRef = useRef<Interrupt>(null);
  interruptRef.current = interrupt;
  const medicinesGivenRef = useRef<KitItemId[]>([]);
  medicinesGivenRef.current = medicinesGiven.map((m) => m.id);
  const visitBookedRef = useRef(false);
  visitBookedRef.current = visitBooked !== null;
  // Every kept chunk, in order — not just the useful ones — so the main
  // Recording play button can play back something close to the real session.
  const allClipUrlsRef = useRef<string[]>([]);
  // Plain text of every transcript line so far, for rolling classifier
  // context — kept separately from `transcript` state so the in-flight
  // classify call always reads the latest value, not a stale closure.
  const transcriptTextRef = useRef<string[]>([]);

  useEffect(() => {
    const t = setTimeout(() => setIntroStage("chrome"), BARE_TO_CHROME_MS);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (introStage !== "chrome") return;
    const t = setTimeout(() => setIntroStage("message"), CHROME_TO_MESSAGE_MS);
    return () => clearTimeout(t);
  }, [introStage]);

  const introStarted = introStage !== "bare";
  const { levels } = useMicLevels(introStarted && !paused);
  const online = useOnline();
  // Repeated classification failures mean the proactive features can't work
  // right now (bad connectivity, quota, etc.) — fall back to manual checklist.
  const offlineFallback = !online || classifyFailures >= 2;
  const checklistOpen = !checklistCollapsed || offlineFallback;

  // Consent: every ~6s while on the consent screen, Gemini listens for a
  // clear "yes" from the patient and auto-advances — tapping the screen
  // remains the manual fallback if it's missed or there's no connectivity.
  // The clip is kept from the first chunk regardless of the classification
  // result, so the consent exchange is part of the final recording — not
  // just detected and discarded — in case it's ever contested later.
  useAudioChunks(!paused && introStarted && phase === "consent", 6000, (base64, mimeType, blob) => {
    const atSeconds = secondsRef.current;
    const clipUrl = URL.createObjectURL(blob);
    allClipUrlsRef.current.push(clipUrl);

    classifyConsent(base64, mimeType)
      .then(({ consented, transcript_text }) => {
        setClassifyFailures(0);
        if (transcript_text.trim()) {
          transcriptTextRef.current.push(transcript_text);
          setTranscript((t) => [...t, { time: formatSeconds(atSeconds), text: transcript_text, clipUrl }]);
        }
        if (consented) {
          setSummaryPoints((o) => [
            ...o,
            { time: formatSeconds(atSeconds), text: `${patient?.name ?? "She"} gave verbal consent to be recorded.`, clipUrl },
          ]);
          setPhase("checklist");
        }
      })
      .catch(() => {
        setClassifyFailures((n) => n + 1);
      });
  });

  // Live context classification: every ~8s of real speech, Gemini decides
  // which checklist items were just covered, any clinical readings or kit
  // items given, anything worth flagging to the ANM or noting in the recap,
  // and whether a follow-up visit is being booked — all driving state
  // automatically, with manual taps always left as the fallback. A new
  // medicine/visit interrupt only fires if nothing is already showing, and
  // never for a kit item already given or a visit already booked.
  useAudioChunks(!paused && introStarted && phase !== "consent", 8000, (base64, mimeType, blob) => {
    const atSeconds = secondsRef.current;
    const clipUrl = URL.createObjectURL(blob);
    allClipUrlsRef.current.push(clipUrl);
    // Everything heard so far this visit, so the model doesn't judge this
    // clip in a vacuum — without it, a topic spanning two chunks (e.g. the
    // ASHA explaining a tablet side effect, then handing it over) can leave
    // the UI showing nothing relevant until the final chunk lands.
    const priorContext = transcriptTextRef.current.join("\n");

    classifyAudioChunk(base64, mimeType, priorContext || undefined)
      .then((result) => {
        setClassifyFailures(0);
        if (result.transcript_text.trim()) {
          transcriptTextRef.current.push(result.transcript_text);
          setTranscript((t) => [...t, { time: formatSeconds(atSeconds), text: result.transcript_text, clipUrl }]);
        }
        if (result.checked_symptoms.length > 0) {
          setChecked((c) => {
            const next = { ...c };
            for (const id of result.checked_symptoms) next[id] = true;
            return next;
          });
        }
        if (result.readings.length > 0) {
          setReadings((rs) => {
            let next = rs;
            for (const r of result.readings) {
              next = [
                ...next.filter((x) => x.id !== r.id),
                { id: r.id, value: r.value, heardAs: r.heard_as, atSeconds, clipUrl },
              ];
            }
            return next;
          });
        }
        if (result.flagged_observation) {
          setObservations((o) => [...o, { time: formatSeconds(atSeconds), text: result.flagged_observation!, clipUrl }]);
        }
        if (result.summary_point) {
          setSummaryPoints((o) => [...o, { time: formatSeconds(atSeconds), text: result.summary_point!, clipUrl }]);
        }
        if (result.kit_item_given && interruptRef.current === null && !medicinesGivenRef.current.includes(result.kit_item_given)) {
          setInterrupt("medicine");
          setInterruptKitItem(result.kit_item_given);
          setInterruptClipUrl(clipUrl);
        } else if (result.advice && interruptRef.current === null) {
          setInterrupt("advice");
          setAdviceContent(result.advice);
          setObservations((o) => [
            ...o,
            { time: formatSeconds(atSeconds), text: `${result.advice!.headline}: ${result.advice!.tips.join(" ")}`, clipUrl },
          ]);
        } else if (result.advance_phase === "action" && interruptRef.current === null && !visitBookedRef.current) {
          setInterrupt("visit");
          setInterruptClipUrl(clipUrl);
        }
      })
      .catch(() => {
        setClassifyFailures((n) => n + 1);
      });
  });

  useEffect(() => {
    if (paused || !introStarted) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [paused, introStarted]);

  const doneCount = Object.values(checked).filter(Boolean).length;
  const firstName = patient?.name.split(" ")[0];
  const nextQuestion = checklistQuestions.find((q) => !checked[q.id]);
  // Word-by-word reveal of the consent message: both lines share one
  // continuous stagger so they read as a single typed-out message, sized to
  // finish within 1.5s total regardless of the patient's name length.
  const consentLine1 = `Inform ${firstName} that your conversation is being recorded.`;
  const consentLine2 = "Ask if she's okay with it.";
  const consentWords1 = consentLine1.split(" ").length;
  const consentWords2 = consentLine2.split(" ").length;
  const consentPerWordDelay = 1.3 / (consentWords1 + consentWords2);
  const promptText =
    doneCount === 0
      ? `Ask ${firstName} how she's been feeling the past few days.`
      : nextQuestion?.label ?? "All checks done for now.";

  function handleMedicineDone() {
    if (!interruptKitItem) return;
    setMedicinesGiven((m) => [...m, { id: interruptKitItem, atSeconds: seconds, clipUrl: interruptClipUrl }]);
    // Items with real, Figma-verified follow-up guidance get a second step
    // before returning to the checklist; others go straight back.
    if (KIT_ADVICE[interruptKitItem]) {
      setInterrupt("medicineAdvice");
    } else {
      setInterrupt(null);
      setInterruptKitItem(null);
      setInterruptClipUrl(undefined);
    }
  }

  function handleMedicineAdviceDone() {
    setInterrupt(null);
    setInterruptKitItem(null);
    setInterruptClipUrl(undefined);
  }

  function handleAdviceDone() {
    setInterrupt(null);
    setAdviceContent(null);
  }

  function handleVisitDone() {
    setVisitBooked({ dateIndex: selectedDate, atSeconds: seconds, clipUrl: interruptClipUrl });
    setInterrupt("visitConfirmed");
  }

  // The booking confirmation is brief and dismisses itself — the ASHA
  // doesn't need to tap anything to get back to the conversation.
  useEffect(() => {
    if (interrupt !== "visitConfirmed") return;
    const t = setTimeout(() => setInterrupt(null), VISIT_CONFIRMED_MS);
    return () => clearTimeout(t);
  }, [interrupt]);

  // A photo is scanned once, in the background — never blocks the capture
  // flow, and silently does nothing if it fails or finds nothing worth noting.
  function handleCapturePhoto(item: MediaItem) {
    setPhotos((p) => [...p, item]);
    const match = item.url.match(/^data:([^;]+);base64,(.*)$/);
    if (!match) return;
    const [, mimeType, base64] = match;
    classifyPhoto(base64, mimeType)
      .then((result) => {
        if (result.relevant && result.caption) {
          setSummaryPoints((o) => [...o, { time: formatSeconds(secondsRef.current), text: `Photo: ${result.caption}` }]);
        }
      })
      .catch(() => {});
  }

  function handleStop() {
    const liveVisitDetails: VisitDetail[] = readings.map((r) => ({
      id: r.id,
      label: READING_LABELS[r.id],
      value: r.value,
      time: formatSeconds(r.atSeconds),
      heardAs: r.heardAs,
      clipUrl: r.clipUrl,
    }));

    const dangerSignIds = ["bleeding", "headache", "swelling"];
    if (dangerSignIds.some((d) => checked[d])) {
      liveVisitDetails.push({
        id: "danger",
        label: "Danger signs",
        value: "Discussed — see summary for details",
        time: formatSeconds(seconds),
      });
    }

    for (const m of medicinesGiven) {
      const item = KIT_ITEMS[m.id];
      liveVisitDetails.push({
        id: `medicine-${m.id}`,
        label: `${item.name} given`,
        value: item.schedule,
        time: formatSeconds(m.atSeconds),
        clipUrl: m.clipUrl,
      });
    }

    if (visitBooked) {
      const d = dates[visitBooked.dateIndex];
      liveVisitDetails.push({
        id: "next",
        label: "Next visit",
        value: `${d.day}, ${d.date} ${d.month}`,
        time: formatSeconds(visitBooked.atSeconds),
        clipUrl: visitBooked.clipUrl,
      });
    }

    navigate(`/patient/${id}/summary`, {
      state: {
        seconds,
        checklistDone: doneCount,
        photos: photos.map((p) => p.url),
        visitDetails: liveVisitDetails,
        aiSuggestions: observations,
        discussionHighlights: summaryPoints,
        recordingClipUrls: allClipUrlsRef.current,
        transcript,
      },
    });
  }

  if (!patient) return null;

  return (
    <motion.div
      className="bg-primary-extralight flex flex-col w-full absolute inset-0"
      initial={false}
      exit={fade.exit}
      transition={fade.transition}
    >
      {!showCamera && <StatusBar />}
      <div className="bg-white flex-1 flex flex-col justify-between min-h-0">
        {showCamera ? (
          <CameraCapture
            photos={photos}
            onCapture={handleCapturePhoto}
            onClose={() => setShowCamera(false)}
          />
        ) : (
          <>
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer">
              <CircleHelp size={16} /> Help
            </button>
            {/* Dev-only manual triggers: never shipped in a production build
                (import.meta.env.DEV is inlined to false and dead-code
                eliminated) — a safety net for rehearsing/recording the demo
                without depending on live classification catching every cue. */}
            {import.meta.env.DEV && introStarted && !interrupt && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setInterrupt("medicine");
                    setInterruptKitItem("iron_folic_acid");
                  }}
                  className="text-[10px] text-body underline cursor-pointer"
                >
                  +Rx
                </button>
                <button onClick={() => setInterrupt("visit")} className="text-[10px] text-body underline cursor-pointer">
                  +Visit
                </button>
                <button
                  onClick={() => {
                    setInterrupt("advice");
                    setAdviceContent({
                      headline: `Rest advice for ${firstName}`,
                      tips: [
                        "Get someone else to fetch the water for now.",
                        "Lie down for two hours during the day.",
                        "On her left side, with a cloth under her knees.",
                      ],
                    });
                  }}
                  className="text-[10px] text-body underline cursor-pointer"
                >
                  +Advice
                </button>
              </div>
            )}
          </div>
          {introStarted && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.12 }}
              onClick={handleStop}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-primary cursor-pointer"
            >
              <CheckCircle2 size={16} /> Stop & save
            </motion.button>
          )}
        </div>

        <div className="flex-1 flex flex-col gap-4 p-4 min-h-0 overflow-y-auto">
          {!interrupt && phase === "checklist" && checklistOpen ? (
            <motion.div
              {...revealUp(1)}
              className="rounded-[24px] py-4 flex flex-col gap-6"
              style={{
                backgroundImage:
                  "radial-gradient(650px 480px at 100% 24%, rgba(255,239,193,0.9), rgba(255,255,255,0) 75%), linear-gradient(161.56deg, rgb(205,242,255) 4.74%, rgb(220,228,255) 93.49%)",
              }}
            >
              <button
                onClick={() => setChecklistCollapsed((c) => !c)}
                className="px-4 flex items-center justify-between gap-4 text-[14px] text-heading text-left cursor-pointer"
              >
                <span>
                  <span className="font-semibold">{doneCount} out of {checklistQuestions.length}</span> checks done for{" "}
                  {firstName}
                </span>
                <img src={checklistIcon} className="size-6 shrink-0" alt="" />
              </button>
              {offlineFallback && (
                <p className="px-4 -mt-3 text-[12px] font-semibold text-heading/60">
                  No connection — check these manually for now.
                </p>
              )}
              <motion.div
                className="flex flex-col gap-3"
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.03 } } }}
              >
                {checklistQuestions.map((q, i) => (
                  <motion.div
                    key={q.id}
                    variants={{ hidden: { opacity: 0, y: 8 }, visible: { opacity: 1, y: 0 } }}
                    transition={{ duration: 0.12, ease: "easeOut" }}
                  >
                    <div className="flex items-center gap-2.5 px-4">
                      <img src={q.icon} className="size-16 shrink-0 bg-white rounded-2xl" alt="" />
                      <p className="flex-1 text-[16px] font-semibold text-heading">{q.label}</p>
                      <button
                        onClick={() => setChecked((c) => ({ ...c, [q.id]: !c[q.id] }))}
                        className={`size-10 rounded-full flex items-center justify-center shrink-0 border cursor-pointer ${
                          checked[q.id] ? "bg-white border-primary" : "bg-white border-divider"
                        }`}
                      >
                        {checked[q.id] && <Check size={24} className="text-primary" />}
                      </button>
                    </div>
                    {i < checklistQuestions.length - 1 && <div className="h-px bg-white mt-3 mx-4" />}
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          ) : (
            <>
              {/* Persists across phase/interrupt changes — mounted once, so
                  it never re-plays its entrance or flickers when the centre
                  content below changes. */}
              {introStarted && (
                <motion.div
                  initial={{ clipPath: "inset(0 100% 0 0)" }}
                  animate={{ clipPath: "inset(0 0% 0 0)" }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                >
                  <StatusPill
                    variant="gradient"
                    doneCount={doneCount}
                    total={checklistQuestions.length}
                    name={firstName}
                    onClick={
                      interrupt
                        ? undefined
                        : phase === "consent"
                          ? () => setPhase("checklist")
                          : () => setChecklistCollapsed(false)
                    }
                  />
                </motion.div>
              )}

              {/* Only this part — the prompt, or whichever artifact is
                  interrupting — transitions; everything above and below it
                  (the pill, the header, the recorder bar) stays put. */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={interrupt ?? phase}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-1 flex flex-col"
                >
                  {interrupt === "medicine" && interruptKitItem && (
                    <div className="flex-1 flex flex-col gap-6 justify-center py-6">
                      <div className="flex flex-col gap-3 px-4 text-left">
                        <p className="text-[20px] font-semibold text-heading tracking-tight">
                          Give {KIT_ITEMS[interruptKitItem].name} to {firstName}.
                        </p>
                        <p className="text-[16px] text-heading">{KIT_ITEMS[interruptKitItem].useFor}</p>
                      </div>
                      <div
                        className="rounded-2xl p-3 flex flex-col gap-2 mx-4"
                        style={{ background: "linear-gradient(135deg, #FFF3E0 0%, #FBF7EB 60%, #FDF6E3 100%)" }}
                      >
                        <p className="text-[16px] font-semibold text-heading">{KIT_ITEMS[interruptKitItem].name}</p>
                        <p className="text-[14px] text-heading">{KIT_ITEMS[interruptKitItem].schedule}</p>
                      </div>
                      <button
                        onClick={handleMedicineDone}
                        className="bg-white h-12 rounded-[10px] flex items-center justify-center text-[14px] font-semibold text-primary mx-4 cursor-pointer"
                      >
                        Mark as done
                      </button>
                    </div>
                  )}

                  {interrupt === "medicineAdvice" && interruptKitItem && KIT_ADVICE[interruptKitItem] && (
                    <AdviceCard
                      headline={KIT_ADVICE[interruptKitItem]!.headline.replace("{name}", firstName ?? "her")}
                      points={KIT_ADVICE[interruptKitItem]!.points.map((p) => ({
                        icon: ADVICE_ICONS[p.icon],
                        text: p.text,
                        emphasis: p.emphasis,
                      }))}
                    >
                      <button
                        onClick={handleMedicineAdviceDone}
                        className="bg-white h-12 rounded-[10px] flex items-center justify-center text-[14px] font-semibold text-primary mx-4 cursor-pointer"
                      >
                        Mark as done
                      </button>
                    </AdviceCard>
                  )}

                  {interrupt === "advice" && adviceContent && (
                    <AdviceCard headline={adviceContent.headline} points={adviceContent.tips.map((text) => ({ icon: Sparkles, text }))}>
                      <button
                        onClick={handleAdviceDone}
                        className="bg-white h-12 rounded-[10px] flex items-center justify-center text-[14px] font-semibold text-primary mx-4 cursor-pointer"
                      >
                        Mark as done
                      </button>
                    </AdviceCard>
                  )}

                  {interrupt === "visit" && (
                    <div className="flex-1 flex flex-col gap-6 justify-center py-6">
                      <p className="text-[20px] font-semibold text-heading tracking-tight text-left px-4">
                        Ask {firstName} to visit the CHC for a checkup.
                      </p>
                      <div className="bg-primary-light rounded-2xl p-3 flex flex-col gap-4 mx-4">
                        <div className="flex flex-col gap-3 items-center">
                          <p className="text-[16px] font-semibold text-heading">Select date</p>
                          <div className="flex gap-2 w-full">
                            {dates.map((d, i) => (
                              <button
                                key={i}
                                onClick={() => setSelectedDate(i)}
                                className={`flex-1 rounded-2xl py-3 flex flex-col items-center cursor-pointer ${
                                  selectedDate === i ? "bg-primary text-white" : "bg-white text-heading"
                                }`}
                              >
                                <span className="text-[12px]">{d.day}</span>
                                <span className="text-[18px]">{d.date}</span>
                                <span className="text-[12px] font-semibold">{d.month}</span>
                              </button>
                            ))}
                          </div>
                          <button className="flex items-center gap-2 text-[14px] font-semibold text-primary pt-1 cursor-pointer">
                            <Calendar size={24} /> Pick a date
                          </button>
                        </div>
                        <button
                          onClick={handleVisitDone}
                          className="bg-white h-12 rounded-[10px] flex items-center justify-center text-[14px] font-semibold text-primary cursor-pointer"
                        >
                          Mark as done
                        </button>
                      </div>
                    </div>
                  )}

                  {interrupt === "visitConfirmed" && visitBooked && (
                    <div className="flex-1 flex flex-col items-center justify-center gap-3 px-4 text-center">
                      <motion.div
                        initial={{ scale: 0, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: "spring", stiffness: 320, damping: 16 }}
                      >
                        <CheckCircle2 size={48} className="text-success" />
                      </motion.div>
                      <motion.p
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: 0.1 }}
                        className="text-[20px] font-semibold text-heading tracking-tight"
                      >
                        Visit booked for {dates[visitBooked.dateIndex].day}, {dates[visitBooked.dateIndex].date}{" "}
                        {dates[visitBooked.dateIndex].month}.
                      </motion.p>
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, delay: 0.2 }}
                        className="bg-neutral-light rounded-[10px] px-3 py-2 flex items-start gap-2.5 w-full text-left"
                      >
                        <MessageSquareText size={16} className="text-body shrink-0 mt-0.5" />
                        <p className="flex-1 text-[12px] text-body">
                          {firstName} will get the date and details over a text message.
                        </p>
                      </motion.div>
                    </div>
                  )}

                  {!interrupt && phase === "consent" && introStage === "message" && (
                    <div
                      onClick={() => setPhase("checklist")}
                      className="flex-1 flex flex-col items-start justify-center text-left px-4 cursor-pointer"
                    >
                      <p className="text-[20px] font-semibold text-heading tracking-tight leading-7 mb-5">
                        <AnimatedWords text={consentLine1} startIndex={0} perWordDelay={consentPerWordDelay} />
                      </p>
                      <p className="text-[20px] font-semibold text-heading tracking-tight leading-7">
                        <AnimatedWords text={consentLine2} startIndex={consentWords1} perWordDelay={consentPerWordDelay} />
                      </p>
                      <button
                        onClick={() => setPhase("checklist")}
                        className="mt-5 flex items-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer"
                      >
                        <Check size={16} /> Mark as done
                      </button>
                    </div>
                  )}

                  {!interrupt && phase === "checklist" && (
                    <div className="flex-1 flex flex-col justify-center gap-4 px-4 py-6">
                      <p className="text-[20px] font-semibold text-heading tracking-tight leading-7">{promptText}</p>
                      <div className="flex flex-col items-center gap-3">
                        <div className="bg-neutral-light rounded-[10px] px-3 py-2 flex items-start gap-2.5 w-full">
                          <Info size={16} className="text-body shrink-0 mt-0.5" />
                          <p className="flex-1 text-[12px] text-body">
                            The conversation will be saved automatically once heard and transcribed.
                          </p>
                        </div>
                        <button
                          onClick={() => nextQuestion && setChecked((c) => ({ ...c, [nextQuestion.id]: true }))}
                          className="flex items-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer"
                        >
                          <Check size={16} /> Mark as done
                        </button>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </>
          )}
        </div>
          </>
        )}

        <motion.div
          initial={{ opacity: 0, scale: 1.15 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          <RecordingBar
            seconds={seconds}
            levels={levels}
            paused={paused}
            onTogglePause={() => setPaused((p) => !p)}
            onAddPhotos={() => setShowCamera(true)}
            photoCount={photos.length}
            hideAddPhotos={showCamera}
            showContent={introStarted}
          />
        </motion.div>
      </div>
    </motion.div>
  );
}
