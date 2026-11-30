import { useEffect, useRef, useState } from "react";
import dismissIcon from "../assets/icons/dismiss.svg";
import flashOffIcon from "../assets/icons/flash-off.svg";
import flashOnIcon from "../assets/icons/flash-on.svg";
import shutterIcon from "../assets/icons/shutter.svg";
import imageProhibitedIcon from "../assets/icons/image-prohibited.svg";
import arrowLeftIcon from "../assets/icons/arrow-left.svg";
import framingCorner from "../assets/icons/framing-corner.svg";

export type MediaItem = { url: string };

function FramingCorner({ className }: { className: string }) {
  return <img src={framingCorner} alt="" className={`absolute size-[50px] ${className}`} />;
}

function GalleryView({ photos, onBack }: { photos: MediaItem[]; onBack: () => void }) {
  const [selected, setSelected] = useState(photos.length - 1);
  const current = photos[selected];

  return (
    <div className="flex-1 flex flex-col bg-white min-h-0">
      <div className="flex items-center px-4 pt-4 pb-2 shrink-0">
        <button onClick={onBack} className="cursor-pointer">
          <img src={arrowLeftIcon} className="size-6" alt="" />
        </button>
      </div>
      <div className="flex-1 relative bg-black overflow-hidden min-h-0">
        {current && <img src={current.url} className="absolute inset-0 size-full object-cover" alt="" />}
      </div>
      <div className="flex gap-2 p-4 overflow-x-auto shrink-0">
        {photos.map((p, i) => (
          <button
            key={i}
            onClick={() => setSelected(i)}
            className={`relative shrink-0 size-[76px] rounded-2xl overflow-hidden border-2 cursor-pointer ${
              i === selected ? "border-primary-medium" : "border-divider opacity-60"
            }`}
          >
            <img src={p.url} className="absolute inset-0 size-full object-cover" alt="" />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function CameraCapture({
  photos,
  onCapture,
  onClose,
}: {
  photos: MediaItem[];
  onCapture: (item: MediaItem) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraAvailable, setCameraAvailable] = useState(false);
  const [flashOn, setFlashOn] = useState(false);
  const [showGallery, setShowGallery] = useState(false);

  // Live camera preview when permission is granted; falls back to a plain
  // placeholder tile so the shutter flow is still demoable without it.
  useEffect(() => {
    let cancelled = false;
    async function start() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
        setCameraAvailable(true);
      } catch {
        setCameraAvailable(false);
      }
    }
    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  function capturePhoto() {
    const video = videoRef.current;
    if (cameraAvailable && video) {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth || 360;
      canvas.height = video.videoHeight || 640;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      onCapture({ url: canvas.toDataURL("image/jpeg", 0.85) });
    } else {
      const canvas = document.createElement("canvas");
      canvas.width = 360;
      canvas.height = 640;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#D6E4FF";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#2F54EB";
        ctx.font = "bold 28px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Photo", canvas.width / 2, canvas.height / 2);
      }
      onCapture({ url: canvas.toDataURL("image/jpeg", 0.85) });
    }
  }

  if (showGallery && photos.length > 0) {
    return <GalleryView photos={photos} onBack={() => setShowGallery(false)} />;
  }

  const lastPhoto = photos[photos.length - 1];

  return (
    <div className="flex-1 flex flex-col bg-black relative min-h-0">
      <div className="absolute inset-0">
        {cameraAvailable ? (
          <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 size-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#2a2f45] to-[#14161f] flex items-center justify-center">
            <p className="text-white/50 text-[14px]">Camera preview unavailable</p>
          </div>
        )}
        {flashOn && <div className="absolute inset-0 bg-white/10" />}
      </div>

      {/* Framing corner brackets */}
      <FramingCorner className="right-[calc(50%-125px)] top-[17.5%]" />
      <FramingCorner className="right-[calc(50%-125px)] bottom-[39.75%] rotate-90" />
      <FramingCorner className="left-[calc(50%-125px)] bottom-[39.75%] rotate-180" />
      <FramingCorner className="left-[calc(50%-125px)] top-[17.5%] -rotate-90" />

      {/* Top controls */}
      <div className="relative flex items-center justify-between px-4 pt-8 pb-4">
        <button onClick={onClose} className="bg-[rgba(14,14,14,0.6)] rounded-full size-10 flex items-center justify-center cursor-pointer">
          <img src={dismissIcon} className="size-6" alt="" />
        </button>
        <button onClick={() => setFlashOn((f) => !f)} className="cursor-pointer drop-shadow-[0px_0px_6px_rgba(0,0,0,0.12)]">
          <img src={flashOn ? flashOnIcon : flashOffIcon} className="size-8" alt="" />
        </button>
      </div>

      {/* Zoom indicator — two separate pill buttons */}
      <div className="relative flex items-center justify-center gap-1.5 mt-auto pt-6">
        <div className="h-8 px-3 rounded-full bg-[#0e0e0e] flex items-center justify-center">
          <span className="text-white text-[12px] font-medium tracking-wide">1x</span>
        </div>
        <div className="h-8 px-3 rounded-full bg-white/60 flex items-center justify-center">
          <span className="text-heading text-[12px] font-medium tracking-wide">2</span>
        </div>
      </div>

      {/* Bottom controls */}
      <div className="relative flex items-center justify-center px-6 py-6">
        <button
          onClick={() => photos.length > 0 && setShowGallery(true)}
          className="absolute left-6 rounded-full size-12 border border-[#222] overflow-hidden flex items-center justify-center bg-[rgba(14,14,14,0.5)] backdrop-blur-sm cursor-pointer"
        >
          {lastPhoto ? (
            <img src={lastPhoto.url} className="size-full object-cover" alt="" />
          ) : (
            <img src={imageProhibitedIcon} className="size-6" alt="" />
          )}
        </button>

        <button onClick={capturePhoto} className="cursor-pointer" aria-label="Shutter">
          <img src={shutterIcon} className="size-16" alt="" />
        </button>
      </div>
    </div>
  );
}
