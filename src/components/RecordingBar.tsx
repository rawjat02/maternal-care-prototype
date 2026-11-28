import { CheckCircle2, Pause, Play } from "lucide-react";
import Waveform from "./Waveform";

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
  onStop,
}: {
  seconds: number;
  levels: number[];
  paused: boolean;
  onTogglePause: () => void;
  onStop: () => void;
}) {
  const { m, s } = formatTime(seconds);
  return (
    <div className="bg-white p-2 w-full shrink-0">
      <div
        className="rounded-[24px] border-2 border-white/40 p-4 flex flex-col gap-0"
        style={{
          background:
            "radial-gradient(120px 60px at 100% 0%, rgba(255,239,193,0.9), rgba(255,255,255,0) 70%), linear-gradient(177deg, rgb(205,242,255) 5%, rgb(221,220,255) 93%)",
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button
              onClick={onStop}
              className="bg-white rounded-lg h-10 px-3.5 flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 size={16} className="text-primary" />
              <span className="text-[12px] font-semibold text-primary">Stop & save</span>
            </button>
            <button onClick={onTogglePause} className="flex items-center gap-1.5 cursor-pointer">
              {paused ? <Play size={16} /> : <Pause size={16} />}
              <span className="text-[12px] font-semibold text-heading">{paused ? "Resume" : "Pause"}</span>
            </button>
          </div>
          <div className="text-primary text-[20px] font-status flex items-baseline gap-1">
            <span className="w-[25px] inline-block text-center">{m}</span>
            <span>:</span>
            <span className="w-[25px] inline-block text-center">{s}</span>
          </div>
        </div>
        <Waveform levels={levels} />
      </div>
    </div>
  );
}
