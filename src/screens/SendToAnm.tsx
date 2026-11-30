import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Send } from "lucide-react";
import StatusBar from "../components/StatusBar";
import Header from "../components/Header";
import { getPatient } from "../data/patients";
import { useAppStore } from "../store/useAppStore";
import { fade, revealUp } from "../lib/motion";
import checkmarkStarburst from "../assets/icons/checkmark_starburst.svg";

export default function SendToAnm() {
  const { id, visitId } = useParams();
  const navigate = useNavigate();
  const patient = getPatient(id);
  const visits = useAppStore((s) => s.getVisits(id ?? ""));
  const markSentToAnm = useAppStore((s) => s.markSentToAnm);
  const visit = visits.find((v) => v.id === visitId) ?? visits[0];
  // Revisiting an already-sent visit shows the sent state right away,
  // rather than offering to send it again.
  const [sent, setSent] = useState(() => visit?.sentToAnm ?? false);

  if (!patient || !visit) return null;

  function handleSend() {
    markSentToAnm(id!, visit.id);
    setSent(true);
  }

  return (
    <motion.div
      className="bg-white flex flex-col w-full absolute inset-0 overflow-y-auto overflow-x-hidden"
      initial={false}
      exit={fade.exit}
      transition={fade.transition}
    >
      <StatusBar />
      <Header title={`${visit.title} saved`} onBack={() => navigate(`/patient/${id}/summary`)} />

      <motion.div {...revealUp(0)} className="p-4">
        <AnimatePresence mode="wait" initial={false}>
          {sent ? (
            <motion.div
              key="sent"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="bg-success-bg rounded-[24px] p-4 flex flex-col items-center gap-4"
            >
              <img src={checkmarkStarburst} alt="" className="size-12" />
              <div className="flex flex-col gap-1 text-center">
                <p className="text-[16px] font-semibold text-heading">Details sent to Anita Mishra</p>
                <p className="text-[14px] text-body">ANM, Rampur PHC</p>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="send"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="bg-primary-extralight rounded-[24px] p-4 flex flex-col gap-6"
            >
              <div className="flex flex-col gap-1 text-center">
                <p className="text-[16px] font-semibold text-heading">Send to Anita Mishra</p>
                <p className="text-[14px] text-body">ANM · Rampur PHC</p>
              </div>
              <button
                onClick={handleSend}
                className="bg-primary text-white rounded-2xl h-16 flex items-center justify-center gap-2 text-[16px] font-semibold cursor-pointer"
              >
                <Send size={24} /> Send details to ANM
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <motion.div {...revealUp(1)} className="px-4">
        <div className="bg-neutral-light rounded-[24px] p-4 flex flex-col gap-4">
          <p className="text-[16px] font-semibold text-heading">Visit summary</p>
          <div className="flex flex-col text-[14px]">
            <div className="flex gap-3 py-2.5 border-b border-neutral-light">
              <span className="text-neutral-medium w-24 shrink-0">Woman</span>
              <span className="flex-1 text-heading text-right">
                {patient.name} · {patient.stage}
              </span>
            </div>
            <div className="flex gap-3 py-2.5">
              <span className="text-neutral-medium w-24 shrink-0">Date</span>
              <span className="flex-1 text-heading text-right">{visit.date}</span>
            </div>
          </div>
          {/* Looks like any other action, but intentionally does nothing yet —
              there's no detail view behind it in this prototype. */}
          <button
            onClick={() => {}}
            className="h-12 rounded-2xl flex items-center justify-center text-[16px] font-semibold text-heading cursor-pointer"
          >
            See Details
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
