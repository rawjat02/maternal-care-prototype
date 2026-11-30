import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import { Send, CheckCircle2 } from "lucide-react";
import StatusBar from "../components/StatusBar";
import Header from "../components/Header";
import { getPatient } from "../data/patients";
import { useAppStore } from "../store/useAppStore";
import { fade, revealUp } from "../lib/motion";

export default function SendToAnm() {
  const { id, visitId } = useParams();
  const navigate = useNavigate();
  const patient = getPatient(id);
  const visits = useAppStore((s) => s.getVisits(id ?? ""));
  const markSentToAnm = useAppStore((s) => s.markSentToAnm);
  const [sent, setSent] = useState(false);

  const visit = visits.find((v) => v.id === visitId) ?? visits[0];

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
          <button
            disabled
            className="bg-white h-12 rounded-2xl flex items-center justify-center text-[16px] font-semibold text-primary opacity-50 cursor-not-allowed"
          >
            See Details
          </button>
        </div>
      </motion.div>

      <motion.div {...revealUp(1)} className="mt-auto sticky bottom-0 p-4">
        <div className="bg-primary-extralight rounded-[24px] p-4 flex flex-col gap-6 overflow-hidden">
          <AnimatePresence mode="wait" initial={false}>
            {sent ? (
              <motion.div
                key="sent"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center gap-3 py-2"
              >
                <CheckCircle2 size={28} className="text-success" />
                <p className="text-[16px] font-semibold text-heading text-center">
                  Readings have been shared with Anita Mishra (ANM)
                </p>
                <button
                  onClick={() => navigate(`/patient/${id}`)}
                  className="bg-primary text-white rounded-2xl h-14 w-full flex items-center justify-center text-[16px] font-semibold cursor-pointer"
                >
                  Back to patient details
                </button>
              </motion.div>
            ) : (
              <motion.div
                key="send"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col gap-6"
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
        </div>
      </motion.div>
    </motion.div>
  );
}
