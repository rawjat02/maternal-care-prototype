import { useCallback, useRef, useState } from "react";

/**
 * Plays back real recorded clips (object URLs created from the chunks kept
 * during recording) — a single clip for one card's timestamp, or a whole
 * ordered sequence (the full recording) chained one after another via a
 * single <audio> element. `id` identifies which track is "now playing" so
 * UI can swap that one Play icon to Pause; tapping the same id again stops.
 */
export function useClipPlayer() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  if (!audioRef.current && typeof Audio !== "undefined") {
    audioRef.current = new Audio();
  }
  const [playingId, setPlayingId] = useState<string | null>(null);
  const queueRef = useRef<string[]>([]);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.onended = null;
      audio.pause();
    }
    queueRef.current = [];
    setPlayingId(null);
  }, []);

  const playNext = useCallback(() => {
    const audio = audioRef.current;
    const next = queueRef.current.shift();
    if (!audio || !next) {
      setPlayingId(null);
      return;
    }
    audio.src = next;
    audio.play().catch(() => setPlayingId(null));
  }, []);

  const play = useCallback(
    (id: string, urls: string[]) => {
      if (playingId === id) {
        stop();
        return;
      }
      stop();
      if (urls.length === 0) return;
      queueRef.current = [...urls];
      setPlayingId(id);
      const audio = audioRef.current;
      if (audio) audio.onended = playNext;
      playNext();
    },
    [playingId, stop, playNext]
  );

  return { playingId, play, stop };
}
