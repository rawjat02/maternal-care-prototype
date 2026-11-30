import { useEffect, useRef, useState } from "react";

// Kept generously larger than the recording tile's rendered width so the
// Waveform component always has enough history to fill it edge-to-edge.
const BAR_COUNT = 160;

// A new bar every ~63ms (~16/s) — 30% faster than the original 90ms natural-
// cadence pace, per request.
const SAMPLE_INTERVAL_MS = 63;

/**
 * Drives the waveform from the real microphone when permission is granted.
 * Falls back to a randomized animation so the demo still works without mic access.
 */
export function useMicLevels(active: boolean) {
  // Starts empty — bars only appear once there's something to show, growing
  // in from the right rather than a full row of flat prefilled ticks.
  const [levels, setLevels] = useState<number[]>(() => []);
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const intervalRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!active) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
      return;
    }

    let cancelled = false;
    let analyser: AnalyserNode | null = null;
    let data: Uint8Array<ArrayBuffer> | null = null;

    // Fallback-only state: a simple speaking/pause envelope so the simulated
    // waveform still reads as conversational (bursts + pauses) rather than
    // uniform noise when there's no real mic signal to drive it.
    let speaking = true;
    let segmentTicksLeft = 10;

    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        data = new Uint8Array(analyser.frequencyBinCount) as Uint8Array<ArrayBuffer>;
        setMicGranted(true);

        const tick = () => {
          if (!analyser || !data) return;
          analyser.getByteFrequencyData(data);
          setLevels((prev) => {
            const avg = data!.slice(0, 32).reduce((a, b) => a + b, 0) / 32;
            const value = Math.max(3, Math.min(20, (avg / 255) * 24));
            const trimmed = prev.length >= BAR_COUNT ? prev.slice(1) : prev;
            return [...trimmed, value];
          });
        };
        intervalRef.current = window.setInterval(tick, SAMPLE_INTERVAL_MS);
      } catch {
        if (cancelled) return;
        setMicGranted(false);
        const tick = () => {
          segmentTicksLeft -= 1;
          if (segmentTicksLeft <= 0) {
            speaking = Math.random() > 0.25;
            segmentTicksLeft = speaking ? 8 + Math.random() * 14 : 3 + Math.random() * 6;
          }
          const target = speaking ? 6 + Math.random() * 14 : 2 + Math.random() * 2;
          setLevels((prev) => {
            const last = prev.length > 0 ? prev[prev.length - 1] : target;
            const smoothed = Math.max(2, Math.min(20, last + (target - last) * 0.5));
            const trimmed = prev.length >= BAR_COUNT ? prev.slice(1) : prev;
            return [...trimmed, smoothed];
          });
        };
        intervalRef.current = window.setInterval(tick, SAMPLE_INTERVAL_MS);
      }
    }

    start();

    return () => {
      cancelled = true;
      if (intervalRef.current) clearInterval(intervalRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [active]);

  return { levels, micGranted };
}
