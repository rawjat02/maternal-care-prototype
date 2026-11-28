import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { Camera, CircleHelp, Check, Clock, Apple, Calendar } from "lucide-react";
import StatusBar from "../components/StatusBar";
import RecordingBar from "../components/RecordingBar";
import { getPatient } from "../data/patients";
import { checklistQuestions, getScript } from "../data/script";
import { useMicLevels } from "../lib/useMicLevels";
import { fade, revealUp } from "../lib/motion";

type Phase = "checklist" | "suggestion" | "artifact";

const CHECKLIST_END = 8;
const SUGGESTION_END = 20;

export default function Recording() {
  const { id } = useParams();
  const navigate = useNavigate();
  const patient = getPatient(id);
  const script = useMemo(() => getScript(id ?? ""), [id]);

  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [suggestionDone, setSuggestionDone] = useState(false);
  const [actionDone, setActionDone] = useState(false);
  const [selectedDate, setSelectedDate] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { levels } = useMicLevels(!paused);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [paused]);

  // Scripted "AI" effect: progressively tick off checklist items as if detected live.
  useEffect(() => {
    const perItem = CHECKLIST_END / checklistQuestions.length;
    const target = Math.min(checklistQuestions.length, Math.floor(seconds / perItem) + (seconds > 0 ? 1 : 0));
    setChecked((prev) => {
      const next = { ...prev };
      checklistQuestions.slice(0, target).forEach((q) => {
        if (!(q.id in next)) next[q.id] = true;
      });
      return next;
    });
  }, [seconds]);

  const phase: Phase = seconds < CHECKLIST_END ? "checklist" : seconds < SUGGESTION_END ? "suggestion" : "artifact";
  const doneCount = Object.values(checked).filter(Boolean).length;

  function handleStop() {
    navigate(`/patient/${id}/summary`, {
      state: {
        seconds,
        checklistDone: doneCount,
        suggestionDone,
        actionDone,
        photos,
      },
    });
  }

  function handlePhotos(files: FileList | null) {
    if (!files) return;
    setPhotos((p) => [...p, ...Array.from(files).map((f) => URL.createObjectURL(f))]);
  }

  if (!patient) return null;

  return (
    <motion.div
      className="bg-primary-extralight flex flex-col w-full absolute inset-0"
      initial={false}
      exit={fade.exit}
      transition={fade.transition}
    >
      <StatusBar />
      <div className="bg-white flex-1 flex flex-col justify-between min-h-0">
        <motion.div {...revealUp(0)} className="flex items-center justify-between p-4">
          <button className="flex items-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer">
            <CircleHelp size={16} /> Help
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-primary cursor-pointer"
          >
            <Camera size={16} /> Add photos {photos.length > 0 && `(${photos.length})`}
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => handlePhotos(e.target.files)} />
        </motion.div>

        <div className="flex-1 flex flex-col gap-4 p-4 min-h-0 overflow-y-auto">
          {phase === "checklist" ? (
            <motion.div {...revealUp(1)} className="bg-success-bg rounded-[24px] py-4 flex flex-col gap-6">
              <p className="px-4 text-[14px] text-heading">
                <span className="font-semibold">{doneCount} out of {checklistQuestions.length}</span> checks done for{" "}
                {patient.name.split(" ")[0]}
              </p>
              <div className="flex flex-col gap-3">
                {checklistQuestions.map((q, i) => (
                  <div key={q.id}>
                    <div className="flex items-center gap-2.5 px-4">
                      <img src={q.icon} className="size-16 shrink-0" alt="" />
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
                  </div>
                ))}
              </div>
            </motion.div>
          ) : (
            <>
              <div className="bg-success-bg rounded-[24px] px-4 py-2 flex items-center gap-4">
                <p className="flex-1 text-[14px] text-heading">
                  <span className="font-semibold">{doneCount} out of {checklistQuestions.length}</span> checks done
                  for {patient.name.split(" ")[0]}
                </p>
                <Check size={24} className="text-heading" />
              </div>

              <div className="flex-1 flex flex-col gap-6 justify-center py-6">
                {phase === "suggestion" && (
                  <>
                    <div className="flex flex-col gap-3 px-4 text-center">
                      <p className="text-[20px] font-semibold text-heading tracking-tight">{script.suggestion.title}</p>
                      <p className="text-[16px] text-heading">{script.suggestion.detail}</p>
                    </div>
                    <div
                      className="rounded-2xl p-3 flex flex-col gap-4"
                      style={{ background: "linear-gradient(135deg, #FFF3E0 0%, #FBF7EB 60%, #FDF6E3 100%)" }}
                    >
                      <div className="flex items-center justify-between text-[16px] text-heading">
                        <p className="font-semibold">{script.suggestion.card.label}</p>
                        <p>{script.suggestion.card.value}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {script.suggestion.card.tags.map((tag) => (
                          <div key={tag.label} className="bg-white rounded-2xl px-2 py-1 flex items-center gap-1">
                            {tag.icon === "clock" ? <Clock size={20} /> : <Apple size={20} />}
                            <span className="text-[14px] text-heading">{tag.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <button
                      onClick={() => setSuggestionDone(true)}
                      disabled={suggestionDone}
                      className="bg-white h-12 rounded-[10px] flex items-center justify-center text-[14px] font-semibold text-primary mx-4 cursor-pointer disabled:opacity-50"
                    >
                      {suggestionDone ? "✓ Added to notes" : "Mark as done"}
                    </button>
                  </>
                )}

                {phase === "artifact" && (
                  <>
                    <p className="text-[20px] font-semibold text-heading tracking-tight text-center px-4">
                      {script.action.title}
                    </p>
                    <div className="bg-primary-light rounded-2xl p-3 flex flex-col gap-4 mx-4">
                      <div className="flex flex-col gap-3 items-center">
                        <p className="text-[16px] font-semibold text-heading">Select date</p>
                        <div className="flex gap-2 w-full">
                          {script.action.dates.map((d, i) => (
                            <button
                              key={d.date}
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
                        onClick={() => setActionDone(true)}
                        disabled={actionDone}
                        className="bg-white h-12 rounded-[10px] flex items-center justify-center text-[14px] font-semibold text-primary cursor-pointer disabled:opacity-50"
                      >
                        {actionDone ? "✓ Added to notes" : "Mark as done"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        <RecordingBar seconds={seconds} levels={levels} paused={paused} onTogglePause={() => setPaused((p) => !p)} onStop={handleStop} />
      </div>
    </motion.div>
  );
}
