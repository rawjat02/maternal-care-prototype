export default function Waveform({ levels }: { levels: number[] }) {
  return (
    <div className="flex items-end justify-end gap-[2px] h-5 w-full overflow-hidden">
      {levels.map((h, i) => (
        <div
          key={i}
          className="w-[2px] rounded bg-primary shrink-0"
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
}
