import { ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { PAGE_TRANSITION } from "../lib/motion";

export default function Header({
  title,
  onBack,
  titleLayoutId,
  revealDelay = 0,
  showBack = true,
}: {
  title: string;
  onBack?: () => void;
  /** When set, the title pans/crossfades in from a matching layoutId elsewhere (e.g. the home heading). */
  titleLayoutId?: string;
  /** Delay (seconds) before the back arrow fades in — used to let a preceding card-shell morph settle first. */
  revealDelay?: number;
  /** False when leaving the page requires going through its primary action instead (e.g. save-and-send). */
  showBack?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center gap-6 p-4 w-full shrink-0 bg-white">
      {showBack && (
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3, delay: revealDelay }}
          onClick={onBack ?? (() => navigate(-1))}
          className="cursor-pointer text-heading shrink-0"
        >
          <ArrowLeft size={20} />
        </motion.button>
      )}
      {titleLayoutId ? (
        <motion.h1
          layoutId={titleLayoutId}
          layout="position"
          transition={PAGE_TRANSITION}
          className="flex-1 text-[20px] font-semibold text-heading tracking-tight truncate"
        >
          {title}
        </motion.h1>
      ) : (
        <h1 className="flex-1 text-[20px] font-semibold text-heading tracking-tight truncate">{title}</h1>
      )}
    </div>
  );
}
