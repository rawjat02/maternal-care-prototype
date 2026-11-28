import { useEffect, useRef, useState } from "react";

const BAR_COUNT = 40;

/**
 * Drives the waveform from the real microphone when permission is granted.
 * Falls back to a randomized animation so the demo still works without mic access.
 */
export function useMicLevels(active: boolean) {
  const [levels, setLevels] = useState<number[]>(() => Array(BAR_COUNT).fill(4));
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const rafRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!active) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
      return;
    }

    let cancelled = false;
    let analyser: AnalyserNode | null = null;
    let data: Uint8Array<ArrayBuffer> | null = null;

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
            const next = [...prev.slice(1), Math.max(3, Math.min(20, (avg / 255) * 24))];
            return next;
          });
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        if (cancelled) return;
        setMicGranted(false);
        const tick = () => {
          setLevels((prev) => {
            const next = [...prev.slice(1), 3 + Math.random() * 15];
            return next;
          });
          rafRef.current = requestAnimationFrame(tick);
        };
        tick();
      }
    }

    start();

    return () => {
      cancelled = true;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, [active]);

  return { levels, micGranted };
}
