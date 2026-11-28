import { useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import { Pencil, Play, Pause, ClipboardList, Camera, Plus, Mic, MoreVertical } from "lucide-react";
import StatusBar from "../components/StatusBar";
import Header from "../components/Header";
import { getPatient } from "../data/patients";
import { getScript } from "../data/script";
import { useAppStore } from "../store/useAppStore";
import { useOnline } from "../lib/useOnline";
import { fade, revealUp } from "../lib/motion";

function formatDate(d: Date) {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDuration(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const s = Math.floor(totalSeconds % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

export default function MeetingSummary() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const patient = getPatient(id);
  const script = getScript(id ?? "");
  const online = useOnline();
  const saveVisit = useAppStore((s) => s.saveVisit);
  const storeVisits = useAppStore((s) => s.getVisits(id ?? ""));
  const fileInputRef = useRef<HTMLInputElement>(null);

  const state = (location.state ?? {}) as {
    seconds?: number;
    checklistDone?: number;
    photos?: string[];
    fromPhotos?: boolean;
  };
  const fromPhotos = state.fromPhotos ?? false;
  const [photos, setPhotos] = useState<string[]>(state.photos ?? []);
  const [showTranscript, setShowTranscript] = useState(false);
  const [playing, setPlaying] = useState(false);

  if (!patient) return null;

  const visitNumber = patient.pastVisits.length + storeVisits.length + 1;
  const dateLabel = formatDate(new Date());
  const duration = state.seconds ? formatDuration(state.seconds) : script.recordingLabel;

  function addPhotos(files: FileList | null) {
    if (!files) return;
    setPhotos((p) => [...p, ...Array.from(files).map((f) => URL.createObjectURL(f))]);
  }

  function handleSave() {
    const visitId = `v-${Date.now()}`;
    const record = saveVisit(id!, {
      id: visitId,
      title: `Visit ${visitNumber}`,
      date: dateLabel,
      sentToAnm: false,
      synced: fromPhotos ? true : online,
      duration,
      checklistDone: state.checklistDone ?? 0,
      checklistTotal: 5,
      photos,
    });
    if (record.synced) {
      navigate(`/patient/${id}/send/${visitId}`);
    } else {
      navigate(`/patient/${id}`);
    }
  }

  return (
    <motion.div
      className="bg-white flex flex-col w-full absolute inset-0 overflow-y-auto overflow-x-hidden"
      initial={false}
      exit={fade.exit}
      transition={fade.transition}
    >
      <StatusBar />
      <Header title="Meeting notes" onBack={() => navigate(`/patient/${id}`)} />

      <motion.div {...revealUp(0)} className="px-4 pb-4">
        <div className="bg-neutral-light rounded-[24px] p-4 flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <p className="text-[20px] font-semibold text-heading tracking-tight">Visit {visitNumber}</p>
              <Pencil size={20} className="text-heading" />
            </div>
            <p className="text-[12px] text-body">{dateLabel}</p>
          </div>

          {!fromPhotos && (
            <div className="bg-white rounded-2xl p-4 flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 flex flex-col">
                  <div className="flex items-center gap-2">
                    <p className="text-[16px] text-heading">Recording</p>
                    <span className="bg-primary-extralight rounded-full px-1 py-0.5 text-[12px] text-heading">
                      {duration}
                    </span>
                  </div>
                  {!online && <p className="text-[12px] text-body">Saved on this phone</p>}
                </div>
                <button
                  onClick={() => setPlaying((p) => !p)}
                  className="bg-primary-extralight size-10 rounded-full flex items-center justify-center cursor-pointer"
                >
                  {playing ? <Pause size={24} className="text-primary" /> : <Play size={24} className="text-primary" />}
                </button>
              </div>
              <div className="h-px bg-primary-light w-full" />
              <button
                onClick={() => setShowTranscript(true)}
                className="flex items-center justify-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer"
              >
                <ClipboardList size={16} /> See full transcript
              </button>
            </div>
          )}
        </div>
      </motion.div>

      <motion.div {...revealUp(1)} className="px-4 pb-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <p className="text-[16px] font-semibold text-heading">Photos</p>
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-primary cursor-pointer"
          >
            <Camera size={16} /> Add photos
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
        </div>
        {photos.length === 0 ? (
          <p className="text-[14px] text-body">No photos added.</p>
        ) : (
          <div className="flex items-center gap-2 flex-wrap">
            {photos.map((src, i) => (
              <div key={i} className="relative size-[76px] rounded-2xl overflow-hidden border border-neutral-light">
                <img src={src} className="size-full object-cover" alt="" />
                <div className="absolute top-1.5 right-1.5 bg-white/50 backdrop-blur-sm rounded-full p-1.5">
                  <MoreVertical size={16} />
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>

      <motion.div {...revealUp(2)} className="px-4 pb-4">
        <div className="bg-primary-light rounded-2xl p-4 flex flex-col gap-4">
          <p className="text-[16px] font-semibold text-primary text-center">Something more to add?</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 bg-white h-10 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold text-primary cursor-pointer"
            >
              <Plus size={16} /> Add notes
            </button>
            <button
              onClick={() => navigate(`/patient/${id}/record`)}
              className="flex-1 bg-white h-10 rounded-lg flex items-center justify-center gap-1.5 text-[12px] font-semibold text-primary cursor-pointer"
            >
              <Mic size={16} /> Record audio
            </button>
          </div>
        </div>
      </motion.div>

      {!online && !fromPhotos && (
        <motion.p {...revealUp(3)} className="px-8 pb-4 text-[14px] text-body text-center">
          Meeting notes will be created from the recording when internet is available. Then you can send it to the
          ANM.
        </motion.p>
      )}

      <motion.div {...revealUp(online || fromPhotos ? 3 : 4)} className="mt-auto sticky bottom-0 p-4 bg-white/90 backdrop-blur">
        <button
          onClick={handleSave}
          className="bg-primary text-white rounded-2xl h-16 w-full flex items-center justify-center text-[16px] font-semibold cursor-pointer"
        >
          Save meeting
        </button>
      </motion.div>

      {showTranscript && (
        <div
          className="fixed inset-0 bg-black/40 flex items-end justify-center z-50"
          onClick={() => setShowTranscript(false)}
        >
          <div
            className="bg-white rounded-t-[32px] w-full max-w-[390px] max-h-[70vh] overflow-y-auto p-6 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[18px] font-semibold text-heading mb-2">Full transcript</p>
            {script.transcript.map((line, i) => (
              <p key={i} className="text-[14px] text-body leading-5">
                {line}
              </p>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
}
