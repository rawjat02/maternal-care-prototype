import { useEffect, useState } from "react";
import { useAppStore } from "../store/useAppStore";

export function useOnline() {
  const manualOffline = useAppStore((s) => s.manualOffline);
  const [browserOnline, setBrowserOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine
  );

  useEffect(() => {
    const onOnline = () => setBrowserOnline(true);
    const onOffline = () => setBrowserOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  return browserOnline && !manualOffline;
}
