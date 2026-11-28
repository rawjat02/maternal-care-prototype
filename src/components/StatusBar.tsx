import { useEffect, useState } from "react";
import { SignalHigh, BatteryFull, Wifi, WifiOff } from "lucide-react";
import { useOnline } from "../lib/useOnline";
import { useAppStore } from "../store/useAppStore";
import { asha } from "../data/patients";

function useClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000 * 15);
    return () => clearInterval(id);
  }, []);
  return time;
}

export default function StatusBar({ showProfile = true }: { showProfile?: boolean }) {
  const time = useClock();
  const online = useOnline();
  const toggleOffline = useAppStore((s) => s.toggleOffline);
  const hh = time.getHours() % 12 || 12;
  const mm = time.getMinutes().toString().padStart(2, "0");

  return (
    <div className="shrink-0 w-full">
      <div className="flex items-center justify-between h-10 px-4">
        <span className="text-[14px] text-heading font-status" style={{ letterSpacing: "0.25px" }}>
          {hh}:{mm}
        </span>
        <div className="flex items-center gap-1 text-heading">
          <SignalHigh size={15} strokeWidth={2.4} />
          <BatteryFull size={17} strokeWidth={2} />
        </div>
      </div>
      {showProfile && (
        <div className="flex items-center justify-between px-4 pb-2 border-b border-primary-light/70">
          <div className="flex items-center gap-2">
            <img src={asha.avatar} className="size-5 rounded-full object-cover" alt="" />
            <span className="text-[12px] font-semibold text-heading">{asha.name}</span>
          </div>
          <button
            onClick={toggleOffline}
            title="Click to simulate toggling connectivity (for the demo)"
            className={`flex items-center gap-1 rounded-full px-0 py-0.5 cursor-pointer ${
              online ? "text-success" : "text-danger"
            }`}
          >
            {online ? <Wifi size={14} /> : <WifiOff size={14} />}
            <span className="text-[12px]">{online ? "Connected" : "Offline"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
