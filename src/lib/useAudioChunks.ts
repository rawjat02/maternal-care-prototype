import { useEffect, useRef, useState } from "react";

const CANDIDATE_MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/ogg;codecs=opus", "audio/mp4"];

function pickMimeType(): string {
  for (const mime of CANDIDATE_MIME_TYPES) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      resolve(result.split(",")[1] ?? "");
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Records the microphone in independent ~chunkMs segments (each a standalone,
 * decodable file — not a single long recording split by timeslice) and hands
 * each finished segment to onChunk as base64 audio (for classification) plus
 * the raw Blob itself (so callers can keep it for real clip playback later).
 * No-ops if mic access is denied; callers should keep their manual/tap-driven
 * flow as the fallback.
 */
export function useAudioChunks(
  active: boolean,
  chunkMs: number,
  onChunk: (base64: string, mimeType: string, blob: Blob) => void
) {
  const [micGranted, setMicGranted] = useState<boolean | null>(null);
  const onChunkRef = useRef(onChunk);
  onChunkRef.current = onChunk;

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let stream: MediaStream | null = null;
    let recorder: MediaRecorder | null = null;
    let timeoutId: number | null = null;
    const mimeType = pickMimeType();

    function recordOneChunk() {
      if (cancelled || !stream) return;
      const chunks: Blob[] = [];
      recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = async () => {
        if (cancelled) return;
        const blob = new Blob(chunks, { type: recorder!.mimeType });
        if (blob.size > 0) {
          const base64 = await blobToBase64(blob);
          if (!cancelled) onChunkRef.current(base64, recorder!.mimeType.split(";")[0], blob);
        }
        if (!cancelled) recordOneChunk();
      };
      recorder.start();
      timeoutId = window.setTimeout(() => recorder?.stop(), chunkMs);
    }

    async function start() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setMicGranted(true);
        recordOneChunk();
      } catch {
        if (!cancelled) setMicGranted(false);
      }
    }

    start();

    return () => {
      cancelled = true;
      if (timeoutId) clearTimeout(timeoutId);
      if (recorder && recorder.state !== "inactive") recorder.stop();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [active, chunkMs]);

  return { micGranted };
}
