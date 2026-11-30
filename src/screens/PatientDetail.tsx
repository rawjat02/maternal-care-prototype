import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, Phone, FileText, Image as ImageIcon, CheckCircle2, Camera, Mic, X, Clock, Plus } from "lucide-react";
import StatusBar from "../components/StatusBar";
import Header from "../components/Header";
import { getPatient, patientDetailAvatar } from "../data/patients";
import { checklistQuestions } from "../data/script";
import { useAppStore } from "../store/useAppStore";
import { useOnline } from "../lib/useOnline";
import { revealUp, PAGE_TRANSITION, CARD_SETTLE_DELAY } from "../lib/motion";

export default function PatientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const patient = getPatient(id);
  const [expanded, setExpanded] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const storeVisits = useAppStore((s) => s.getVisits(id ?? ""));
  const markSynced = useAppStore((s) => s.markSynced);
  const online = useOnline();

  // Simulates the "processed when internet is available" story: once connectivity
  // returns, any visit saved offline gets synced after a short delay.
  useEffect(() => {
    if (!online || !id) return;
    const pending = storeVisits.filter((v) => !v.synced);
    if (pending.length === 0) return;
    const timers = pending.map((v) => setTimeout(() => markSynced(id, v.id), 1800));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, id, storeVisits.length]);

  if (!patient) {
    return (
      <div className="p-6 text-body">
        Patient not found. <button onClick={() => navigate("/")}>Go home</button>
      </div>
    );
  }

  const detailAvatar = patientDetailAvatar[patient.id] ?? patient.avatar;

  const allRows: [string, string][] = [
    ["Age", `${patient.age} yrs`],
    ...(patient.dueDate ? ([["Due date", patient.dueDate]] as [string, string][]) : []),
    ["Last visit", patient.lastVisit],
    ["Contact", patient.phone],
    ["Address", patient.address],
    ["AWC", patient.awc],
    ["ANC visits", patient.ancVisits],
    ["Next visit", patient.nextVisit],
  ];
  const alwaysRows = allRows.slice(0, 3);
  const extraRows = allRows.slice(3);

  function handlePhotosChosen(files: FileList | null) {
    if (!files || files.length === 0) return;
    setShowModal(false);
    const urls = Array.from(files).map((f) => URL.createObjectURL(f));
    navigate(`/patient/${patient!.id}/summary`, { state: { fromPhotos: true, photos: urls } });
  }

  const combinedVisits = [...storeVisits, ...patient.pastVisits.map((v) => ({ ...v, synced: true }))];

  return (
    <motion.div className="bg-primary-extralight flex flex-col w-full absolute inset-0" initial={false}>
      <div
        className={`flex-1 flex flex-col min-h-0 overflow-x-hidden ${
          showModal ? "overflow-y-hidden" : "overflow-y-auto"
        }`}
      >
      <StatusBar />
      <div className="bg-white">
        <Header
          title={`${patient.name}'s details`}
          titleLayoutId="page-title"
          revealDelay={CARD_SETTLE_DELAY}
          onBack={() => navigate("/")}
        />
        <div className="flex flex-col gap-3 pt-4 pb-10 px-4">
          <motion.div {...revealUp(0, CARD_SETTLE_DELAY)} className="flex items-center justify-between w-full">
            {patient.highRisk ? (
              <span className="bg-danger-bg text-danger text-[14px] font-semibold rounded-full px-2 py-1">
                High Risk Pregnancy
              </span>
            ) : (
              <span />
            )}
            <a
              href={`tel:${patient.phone}`}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-heading"
            >
              Call {patient.name.split(" ")[0]}
              <Phone size={16} />
            </a>
          </motion.div>
          <motion.div layout className="bg-primary-extralight rounded-[24px] p-4 flex flex-col gap-3 w-full">
            <div className="flex items-center gap-3 w-full">
              <motion.img
                layoutId={`avatar-${patient.id}`}
                layout="position"
                animate={{ opacity: 1 }}
                transition={PAGE_TRANSITION}
                src={detailAvatar}
                className="size-20 rounded-3xl object-cover"
                alt=""
              />
              <div className="flex flex-col gap-1">
                <motion.p
                  layoutId={`name-${patient.id}`}
                  layout="position"
                  animate={{ opacity: 1 }}
                  transition={PAGE_TRANSITION}
                  className="text-[20px] font-semibold text-heading tracking-[-0.4px]"
                >
                  {patient.name}
                </motion.p>
                <motion.div
                  layoutId={`stage-${patient.id}`}
                  layout="position"
                  animate={{ opacity: 1 }}
                  transition={PAGE_TRANSITION}
                  className="flex items-center gap-2 text-[14px] text-heading"
                >
                  <span>{patient.category === "pregnant" ? "Pregnant" : "New Mother"}</span>
                  <span className="size-[3px] rounded-full bg-heading/60" />
                  <span>{patient.stage}</span>
                </motion.div>
              </div>
            </div>
            <motion.div {...revealUp(1, CARD_SETTLE_DELAY)} className="flex flex-col gap-1">
              {alwaysRows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between h-6 text-[14px]">
                  <span className="text-heading w-20 shrink-0">{label}</span>
                  <span className="text-heading font-semibold text-right">{value}</span>
                </div>
              ))}
              <AnimatePresence initial={false}>
                {expanded && (
                  <motion.div
                    key="extra-rows"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <motion.div
                      className="flex flex-col gap-1"
                      initial="hidden"
                      animate="visible"
                      exit="hidden"
                      variants={{ visible: { transition: { staggerChildren: 0.03 } } }}
                    >
                      {extraRows.map(([label, value]) => (
                        <motion.div
                          key={label}
                          variants={{ hidden: { opacity: 0, y: 6 }, visible: { opacity: 1, y: 0 } }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="flex items-center justify-between h-6 text-[14px]"
                        >
                          <span className="text-heading w-20 shrink-0">{label}</span>
                          <span className="text-heading font-semibold text-right">{value}</span>
                        </motion.div>
                      ))}
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
            <motion.div {...revealUp(1, CARD_SETTLE_DELAY)} className="h-px bg-neutral-light w-full" />
            <motion.button
              {...revealUp(1, CARD_SETTLE_DELAY)}
              onClick={() => setExpanded((e) => !e)}
              className="flex items-center gap-2 cursor-pointer text-[14px] font-semibold text-heading"
            >
              {expanded ? "Less details" : "More details"}
              <ChevronDown size={20} className={expanded ? "rotate-180 transition-transform" : "transition-transform"} />
            </motion.button>
          </motion.div>
        </div>
      </div>

      <motion.div
        {...revealUp(2, CARD_SETTLE_DELAY)}
        className="flex flex-col gap-4 px-4 pt-10 pb-10"
        style={{
          backgroundImage:
            "radial-gradient(650px 480px at 100% 24%, rgba(255,239,193,0.9), rgba(255,255,255,0) 75%), linear-gradient(157.8deg, rgb(205,242,255) 4.74%, rgb(220,228,255) 93.49%)",
        }}
      >
        <p className="text-[16px] font-semibold text-heading">Things to check today</p>
        <div className="flex flex-wrap gap-4">
          {checklistQuestions.map((q) => (
            <div key={q.id} className="bg-white rounded-[24px] p-3 w-[156px] flex flex-col gap-2 shadow-[2px_4px_20px_0px_rgba(0,0,0,0.04)]">
              <p className="text-[14px] text-heading leading-5">{q.label}</p>
              <img src={q.icon} className="size-24 self-end" alt="" />
            </div>
          ))}
          <button
            onClick={() => setShowModal(true)}
            className="bg-white border border-primary rounded-[24px] w-[156px] h-[172px] flex flex-col items-center justify-center gap-2 cursor-pointer shadow-[2px_4px_20px_0px_rgba(0,0,0,0.04)]"
          >
            <Plus size={24} className="text-primary" />
            <span className="text-primary text-[14px] font-semibold text-center">Add checks</span>
          </button>
        </div>
      </motion.div>

      <motion.div {...revealUp(3, CARD_SETTLE_DELAY)} className="bg-white flex flex-col gap-4 px-4 pt-6 pb-2">
        <p className="text-[16px] font-semibold text-heading">Documents</p>
        <div className="flex flex-wrap gap-4">
          <div className="bg-neutral-light rounded-[24px] p-4 w-[156px] flex flex-col gap-3">
            <div className="bg-white rounded-[24px] p-1.5 size-11 flex items-center justify-center">
              <FileText size={20} className="text-primary" />
            </div>
            <p className="text-[16px] font-semibold text-heading">Reports</p>
          </div>
          <div className="bg-neutral-light rounded-[24px] p-4 w-[156px] flex flex-col gap-3">
            <div className="bg-white rounded-[24px] p-1.5 size-11 flex items-center justify-center">
              <ImageIcon size={20} className="text-primary" />
            </div>
            <p className="text-[16px] font-semibold text-heading">Photos</p>
          </div>
        </div>
      </motion.div>

      <motion.div {...revealUp(4, CARD_SETTLE_DELAY)} className="bg-white flex flex-col gap-4 px-4 pt-6 pb-28">
        <p className="text-[16px] font-semibold text-heading">Past visits</p>
        {combinedVisits.length === 0 && <p className="text-[14px] text-body">No visits recorded yet.</p>}
        {combinedVisits.map((v) => {
          const ready = v.synced;
          return (
            <button
              key={v.id}
              disabled={!ready}
              onClick={() => ready && !v.sentToAnm && navigate(`/patient/${patient!.id}/send/${v.id}`)}
              className="bg-neutral-light rounded-[24px] p-4 flex gap-3 items-start w-full text-left disabled:cursor-default cursor-pointer"
            >
              <div className="flex-1 flex flex-col gap-1">
                <p className="text-[16px] font-semibold text-heading">{v.title}</p>
                <p className="text-[12px] text-neutral-medium">{v.date}</p>
              </div>
              {v.sentToAnm ? (
                <span className="bg-neutral-light flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-neutral-medium">
                  <CheckCircle2 size={16} /> Sent to ANM
                </span>
              ) : ready ? (
                <span className="bg-primary-light flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-primary">
                  Ready to send
                </span>
              ) : (
                <span className="bg-danger-bg flex items-center gap-1 rounded-full px-2 py-1 text-[12px] font-semibold text-danger">
                  <Clock size={14} /> Waiting for network
                </span>
              )}
            </button>
          );
        })}
      </motion.div>

      <motion.div {...revealUp(5, CARD_SETTLE_DELAY)} className="sticky bottom-0 left-0 w-full p-4 bg-white/80 backdrop-blur mt-auto">
        <button
          onClick={() => setShowModal(true)}
          className="bg-primary text-white rounded-2xl h-16 w-full flex items-center justify-center gap-2 text-[16px] font-semibold cursor-pointer"
        >
          <span className="text-xl leading-none">+</span> Start meeting notes
        </button>
      </motion.div>
      </div>

      <AnimatePresence>
        {showModal && (
          <motion.div
            className="absolute inset-0 bg-white/60 backdrop-blur-[2px] flex items-end justify-center z-50"
            onClick={() => setShowModal(false)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
          <motion.div
            className="bg-white drop-shadow-[0px_-2px_4px_rgba(0,0,0,0.04),0px_-8px_20px_rgba(0,0,0,0.08)] rounded-t-[40px] w-full max-w-[390px] pt-4 flex flex-col"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center gap-6 p-4 w-full">
              <p className="flex-1 text-[20px] font-semibold text-heading tracking-tight">Start meeting notes</p>
              <button onClick={() => setShowModal(false)} className="cursor-pointer text-heading">
                <X size={24} />
              </button>
            </div>
            <div className="flex flex-col gap-4 p-4">
              <div className="bg-primary-extralight rounded-[24px] p-4 flex flex-col gap-2">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="h-16 rounded-2xl flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Camera size={24} className="text-primary" />
                  <span className="text-[16px] font-semibold text-primary">Add photos</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handlePhotosChosen(e.target.files)}
                />
                <p className="text-[14px] text-body text-center">
                  Add photos of your written notes, register entries, or other observations.
                </p>
              </div>
              <p className="text-[14px] text-body text-center">OR</p>
              <button
                onClick={() => {
                  setShowModal(false);
                  navigate(`/patient/${patient!.id}/record`);
                }}
                className="relative rounded-[24px] p-4 flex flex-col gap-2 cursor-pointer overflow-hidden"
              >
                {/* Shares a layoutId with the recording bar's shell on the next
                    screen so this button morphs into it instead of a hard cut. */}
                <motion.div layoutId="recorder-shell" className="absolute inset-0 bg-primary rounded-[24px]" />
                <div className="relative h-16 rounded-2xl flex items-center justify-center gap-2">
                  <Mic size={24} className="text-white" />
                  <span className="text-[16px] font-semibold text-white">Record audio</span>
                </div>
                <p className="relative text-[14px] text-primary-light text-center">
                  Record the conversation as you talk to {patient.name.split(" ")[0]}. The app will fill the form for
                  you.
                </p>
              </button>
            </div>
          </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
