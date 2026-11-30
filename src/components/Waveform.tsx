import { useEffect, useRef, useState } from "react";

const BAR_WIDTH = 1;
const GAP = 2;

export default function Waveform({ levels }: { levels: number[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => setWidth(entries[0].contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // New samples are appended to the end of `levels`, so the most recent bar
  // is always last; slicing from the end keeps newest-on-the-right.
  const visibleCount = Math.max(1, Math.floor((width + GAP) / (BAR_WIDTH + GAP)));
  const visibleLevels = levels.slice(-visibleCount);

  return (
    <div ref={containerRef} className="flex items-end justify-end gap-[2px] h-5 w-full overflow-hidden">
      {visibleLevels.map((h, i) => (
        <div key={i} className="w-px rounded bg-primary shrink-0" style={{ height: `${h}px` }} />
      ))}
    </div>
  );
}
