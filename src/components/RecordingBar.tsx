import { motion } from "motion/react";
import { Play } from "lucide-react";
import Waveform from "./Waveform";
import cameraFilled from "../assets/icons/camera-filled.svg";
import pauseFilled from "../assets/icons/pause-filled.svg";

function formatTime(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0");
  return { m, s };
}

export default function RecordingBar({
  seconds,
  levels,
  paused,
  onTogglePause,
  onAddPhotos,
  photoCount,
  hideAddPhotos = false,
  showContent = true,
}: {
  seconds: number;
  levels: number[];
  paused: boolean;
  onTogglePause: () => void;
  onAddPhotos: () => void;
  photoCount: number;
  hideAddPhotos?: boolean;
  // False during the "getting ready" beat right after the screen opens: the
  // shell is already in its final shape (it morphed in from the Record audio
  // button) and the timer is visible at 00:00, but Add photos, Pause and the
  // waveform stay hidden until the rest of the chrome fades in.
  showContent?: boolean;
}) {
  const { m, s } = formatTime(seconds);
  const contentStyle = { pointerEvents: showContent ? ("auto" as const) : ("none" as const) };
  return (
    <div className="bg-white p-2 w-full shrink-0">
      <motion.div
        layoutId="recorder-shell"
        className="rounded-[24px] border-2 border-white/40 overflow-hidden flex flex-col"
        style={{
          backgroundImage: "linear-gradient(176.89deg, rgb(214,228,255) 4.74%, rgb(255,246,223) 93.49%)",
        }}
      >
        <div className={`relative flex items-center p-4 h-16 ${hideAddPhotos ? "justify-end" : "justify-between"}`}>
          {!hideAddPhotos && (
            <motion.button
              onClick={onAddPhotos}
              animate={{ opacity: showContent ? 1 : 0 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
              style={contentStyle}
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <img src={cameraFilled} className="size-4" alt="" />
              <span className="text-[12px] font-semibold text-primary">Add photos {photoCount > 0 && `(${photoCount})`}</span>
            </motion.button>
          )}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-primary text-[20px] font-status flex items-baseline gap-1">
            <span className="w-[25px] inline-block text-center">{m}</span>
            <span>:</span>
            <span className="w-[25px] inline-block text-center">{s}</span>
          </div>
          <motion.button
            onClick={onTogglePause}
            animate={{ opacity: showContent ? 1 : 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            style={contentStyle}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            {paused ? <Play size={16} /> : <img src={pauseFilled} className="size-4" alt="" />}
            <span className="text-[12px] font-semibold text-heading">{paused ? "Resume" : "Pause"}</span>
          </motion.button>
        </div>
        <motion.div animate={{ opacity: showContent ? 1 : 0 }} transition={{ duration: 0.3, ease: "easeOut" }}>
          <Waveform levels={levels} />
        </motion.div>
      </motion.div>
    </div>
  );
}
