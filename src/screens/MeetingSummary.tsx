import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import {
  Pencil,
  Play,
  Pause,
  ClipboardList,
  Camera,
  Plus,
  Mic,
  MoreVertical,
  Check,
  BadgeCheck,
  Trash2,
  Sparkles,
  ChevronUp,
  ChevronDown,
  Info,
} from "lucide-react";
import StatusBar from "../components/StatusBar";
import Header from "../components/Header";
import { getPatient } from "../data/patients";
import { getScript, type VisitDetail, type RecapPoint } from "../data/script";
import { useAppStore } from "../store/useAppStore";
import { useOnline } from "../lib/useOnline";
import { useClipPlayer } from "../lib/useClipPlayer";
import { fade, revealUp } from "../lib/motion";

const INSIGHT_GRADIENT =
  "radial-gradient(120% 100% at 90% 0%, rgba(255,149,111,0.35), transparent 60%), radial-gradient(100% 100% at 10% 70%, rgba(254,215,99,0.45), transparent 65%), #fbf7eb";

// Splits a reading like "110/70 mmHg" or "48 kg" into its editable number
// (which may itself contain a slash, e.g. a BP ratio) and its fixed unit —
// so editing only ever touches the figure, never the unit it's measured in.
// Values with no leading number (dates, "None reported", etc.) aren't split;
// the whole text stays editable for those.
function splitReading(value: string): { number: string; unit: string } | null {
  const match = value.match(/^([\d./]+)\s+(.+)$/);
  return match ? { number: match[1], unit: match[2] } : null;
}

// A timestamp chip — only actually playable (and clickable) when a real
// clip survived from the recording; otherwise it's just a label.
function ClipChip({ time, clipUrl, playing, onPlay }: { time: string; clipUrl?: string; playing: boolean; onPlay: () => void }) {
  return (
    <button
      onClick={onPlay}
      disabled={!clipUrl}
      className="bg-white rounded-full pl-2 pr-1.5 py-1 flex items-center gap-1 shrink-0 disabled:cursor-default"
    >
      <span className="text-[12px] font-semibold text-heading whitespace-nowrap">From {time}</span>
      {playing ? <Pause size={16} className="text-heading" /> : <Play size={16} className="text-heading" />}
    </button>
  );
}

function VisitDetailCard({
  detail,
  value,
  verified,
  editing,
  hidden,
  playing,
  onPlay,
  onToggleVerify,
  onToggleHide,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
}: {
  detail: VisitDetail;
  value: string;
  verified: boolean;
  editing: boolean;
  hidden: boolean;
  playing: boolean;
  onPlay: () => void;
  onToggleVerify: () => void;
  onToggleHide: () => void;
  onStartEdit: () => void;
  onSaveEdit: (value: string) => void;
  onCancelEdit: () => void;
}) {
  const parsed = splitReading(value);
  const [draftNumber, setDraftNumber] = useState(parsed ? parsed.number : value);
  useEffect(() => {
    if (editing) setDraftNumber(parsed ? parsed.number : value);
    // Only re-sync when edit mode is (re-)entered — not on every keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing]);

  const commit = () => onSaveEdit(parsed ? `${draftNumber} ${parsed.unit}` : draftNumber);

  // Dropped off the report: the reading is de-emphasized and the only
  // action left is to bring it back in.
  if (hidden) {
    return (
      <div className="rounded-2xl pt-3 pb-2 px-3 flex flex-col gap-2.5 border bg-white border-neutral-light">
        <div className="flex items-start gap-3">
          <div className="flex-1 flex flex-col gap-1 min-w-0 opacity-50">
            <p className="text-[12px] text-heading">{detail.label}</p>
            <p className="text-[16px] font-semibold text-heading">{value}</p>
          </div>
          <button
            onClick={onToggleHide}
            className="flex items-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer shrink-0"
          >
            <Plus size={16} /> Add readings
          </button>
        </div>
        <div className="border-t border-neutral-light pt-2 flex items-start gap-2.5 w-full">
          <Info size={16} className="text-danger shrink-0" />
          <p className="flex-1 text-[12px] text-danger">
            This reading is hidden and will not be shared with the ANM.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl p-3 flex flex-col gap-2.5 border ${
        verified ? "bg-success-bg border-success-border" : "bg-primary-extralight border-primary-light"
      }`}
    >
      <div className="flex flex-col gap-1">
        <p className="text-[12px] text-heading">{detail.label}</p>
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            {editing ? (
              <div className="flex items-center gap-1 bg-white rounded-xl pl-3 pr-2 py-2.5 w-full">
                <input
                  autoFocus
                  value={draftNumber}
                  onChange={(e) => setDraftNumber(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commit();
                    if (e.key === "Escape") onCancelEdit();
                  }}
                  onBlur={commit}
                  className="text-[16px] font-semibold text-heading bg-transparent outline-none min-w-0 flex-1"
                />
                {parsed && (
                  <span className="text-[16px] font-semibold text-heading/50 whitespace-nowrap shrink-0">
                    {parsed.unit}
                  </span>
                )}
              </div>
            ) : (
              <p className="text-[16px] font-semibold text-heading">{value}</p>
            )}
          </div>
          <button
            onClick={() => (editing ? commit() : onStartEdit())}
            className={`flex items-center justify-center shrink-0 cursor-pointer rounded-full ${
              editing ? "bg-primary size-10" : "bg-white size-7"
            }`}
          >
            {editing ? <Check size={16} className="text-white" /> : <Pencil size={16} className="text-heading" />}
          </button>
        </div>
        {editing && detail.heardAs && (
          <p className="text-[12px] text-neutral-medium w-full">{`Heard as "${detail.heardAs}" in the recording`}</p>
        )}
      </div>
      <div
        className={`h-px w-full ${verified ? "bg-success-bg mix-blend-multiply" : "bg-primary-light"}`}
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-6">
          <ClipChip time={detail.time} clipUrl={detail.clipUrl} playing={playing} onPlay={onPlay} />
          <button
            onClick={onToggleHide}
            disabled={editing}
            className={`flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer shrink-0 disabled:cursor-default ${
              editing ? "text-neutral-300" : "text-heading"
            }`}
          >
            <Trash2 size={16} /> Hide
          </button>
        </div>
        <button
          onClick={onToggleVerify}
          disabled={editing}
          className={`flex items-center gap-1.5 text-[12px] font-semibold cursor-pointer shrink-0 disabled:cursor-default ${
            editing ? "text-neutral-300" : "text-primary"
          }`}
        >
          {verified ? <BadgeCheck size={16} /> : <Check size={16} />}
          {verified ? "Checked" : "Verify"}
        </button>
      </div>
    </div>
  );
}

function SuggestionCard({
  point,
  asked,
  playing,
  onPlay,
  onHide,
  onAsk,
}: {
  point: RecapPoint;
  asked: boolean;
  playing: boolean;
  onPlay: () => void;
  onHide: () => void;
  onAsk: () => void;
}) {
  return (
    <div className="bg-white rounded-2xl p-3.5 flex flex-col gap-3">
      <div className="self-start">
        <ClipChip time={point.time} clipUrl={point.clipUrl} playing={playing} onPlay={onPlay} />
      </div>
      <p className="text-[14px] text-heading leading-5">{point.text}</p>
      <div className="h-px bg-neutral-light w-full" />
      <div className="flex items-center justify-between">
        <button
          onClick={onHide}
          className="flex items-center gap-1.5 text-[12px] font-semibold text-heading cursor-pointer"
        >
          <Trash2 size={16} /> Hide
        </button>
        <button
          onClick={onAsk}
          disabled={asked}
          className="bg-white h-10 rounded-lg px-3.5 flex items-center text-[12px] font-semibold text-primary cursor-pointer disabled:opacity-50 disabled:cursor-default"
        >
          {asked ? "Asked" : "Ask ANM"}
        </button>
      </div>
    </div>
  );
}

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
  const clipPlayer = useClipPlayer();

  const state = (location.state ?? {}) as {
    seconds?: number;
    checklistDone?: number;
    photos?: string[];
    fromPhotos?: boolean;
    visitDetails?: VisitDetail[];
    aiSuggestions?: RecapPoint[];
    discussionHighlights?: RecapPoint[];
    recordingClipUrls?: string[];
    transcript?: RecapPoint[];
  };
  const fromPhotos = state.fromPhotos ?? false;
  // Nothing here is pre-filled — these only exist when the live recording
  // actually produced them, so a visit with nothing notable simply shows
  // none of these sections rather than a wall of placeholders.
  const liveVisitDetails = state.visitDetails ?? [];
  const liveAiSuggestions = state.aiSuggestions ?? [];
  const liveDiscussionHighlights = state.discussionHighlights ?? [];
  const recordingClipUrls = state.recordingClipUrls ?? [];
  const liveTranscript = state.transcript ?? [];
  const [photos, setPhotos] = useState<string[]>(state.photos ?? []);
  const [showTranscript, setShowTranscript] = useState(false);

  const [hiddenDetails, setHiddenDetails] = useState<string[]>([]);
  const [verifiedDetails, setVerifiedDetails] = useState<Record<string, boolean>>({});
  const [detailValues, setDetailValues] = useState<Record<string, string>>({});
  const [editingDetailId, setEditingDetailId] = useState<string | null>(null);
  const [hiddenSuggestions, setHiddenSuggestions] = useState<number[]>([]);
  const [askedSuggestions, setAskedSuggestions] = useState<number[]>([]);
  const [summaryOpen, setSummaryOpen] = useState(true);

  // Hidden readings drop to the bottom rather than disappearing — sorting
  // (not filtering) keeps every card mounted so the reorder itself animates
  // (via `layout` below) instead of the rest of the stack just jumping up.
  const orderedDetails = [...liveVisitDetails].sort(
    (a, b) => Number(hiddenDetails.includes(a.id)) - Number(hiddenDetails.includes(b.id))
  );
  const activeDetails = liveVisitDetails.filter((d) => !hiddenDetails.includes(d.id));
  const verifiedCount = activeDetails.filter((d) => verifiedDetails[d.id]).length;
  const visibleSuggestions = liveAiSuggestions
    .map((point, i) => ({ point, i }))
    .filter(({ i }) => !hiddenSuggestions.includes(i));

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
      className="bg-white flex flex-col w-full absolute inset-0"
      initial={false}
      exit={fade.exit}
      transition={fade.transition}
    >
      <div className="flex-1 flex flex-col min-h-0 overflow-y-auto overflow-x-hidden">
      <StatusBar />
      <Header title="Meeting notes" showBack={false} />

      <motion.div {...revealUp(0)} className="p-4">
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
                  onClick={() => clipPlayer.play("recording", recordingClipUrls)}
                  disabled={recordingClipUrls.length === 0}
                  className="bg-primary-extralight size-10 rounded-full flex items-center justify-center cursor-pointer disabled:opacity-50 disabled:cursor-default"
                >
                  {clipPlayer.playingId === "recording" ? (
                    <Pause size={16} className="text-primary" fill="currentColor" />
                  ) : (
                    <Play size={16} className="text-primary" fill="currentColor" />
                  )}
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

      {liveVisitDetails.length > 0 && (
        <motion.div {...revealUp(1)} className="px-4 py-6 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[16px] font-semibold text-heading">Visit details</p>
            <div className="bg-primary-extralight rounded-full px-2.5 py-1 flex items-center gap-1">
              <Check size={16} className="text-primary" />
              <span className="text-[12px] font-semibold text-primary">
                {verifiedCount} of {activeDetails.length} checked
              </span>
            </div>
          </div>
          <div className="rounded-2xl p-3 flex items-center gap-3 bg-neutral-light">
            <Sparkles size={28} className="text-heading shrink-0" />
            <p className="flex-1 text-[14px] text-heading">
              Filled from the meeting recording. Verify details before sharing with ANM.
            </p>
          </div>
          <div className="flex flex-col gap-4">
            {orderedDetails.map((detail) => (
              <motion.div key={detail.id} layout transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
                <VisitDetailCard
                  detail={detail}
                  value={detailValues[detail.id] ?? detail.value}
                  verified={!!verifiedDetails[detail.id]}
                  editing={editingDetailId === detail.id}
                  hidden={hiddenDetails.includes(detail.id)}
                  playing={clipPlayer.playingId === detail.id}
                  onPlay={() => detail.clipUrl && clipPlayer.play(detail.id, [detail.clipUrl])}
                  onToggleVerify={() => setVerifiedDetails((v) => ({ ...v, [detail.id]: !v[detail.id] }))}
                  onToggleHide={() =>
                    setHiddenDetails((h) => (h.includes(detail.id) ? h.filter((id) => id !== detail.id) : [...h, detail.id]))
                  }
                  onStartEdit={() => setEditingDetailId(detail.id)}
                  onSaveEdit={(value) => {
                    setDetailValues((v) => ({ ...v, [detail.id]: value }));
                    setEditingDetailId(null);
                  }}
                  onCancelEdit={() => setEditingDetailId(null)}
                />
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {visibleSuggestions.length > 0 && (
        <motion.div {...revealUp(2)} className="flex flex-col gap-4 px-4 py-6" style={{ background: INSIGHT_GRADIENT }}>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-heading" />
              <p className="text-[16px] font-semibold text-heading">AI Suggestions</p>
            </div>
            <p className="text-[14px] text-body">Review these observations and add to your register if needed</p>
          </div>
          <div className="flex flex-col gap-4">
            {visibleSuggestions.map(({ point, i }) => (
              <SuggestionCard
                key={i}
                point={point}
                asked={askedSuggestions.includes(i)}
                playing={clipPlayer.playingId === `suggestion-${i}`}
                onPlay={() => point.clipUrl && clipPlayer.play(`suggestion-${i}`, [point.clipUrl])}
                onHide={() => setHiddenSuggestions((h) => [...h, i])}
                onAsk={() => setAskedSuggestions((a) => [...a, i])}
              />
            ))}
          </div>
        </motion.div>
      )}

      {liveDiscussionHighlights.length > 0 && (
        <motion.div {...revealUp(3)} className="flex flex-col gap-4 px-4 py-6">
          <div className="flex items-center gap-2">
            <p className="flex-1 text-[16px] font-semibold text-heading">Summary</p>
            <button onClick={() => setSummaryOpen((o) => !o)} className="cursor-pointer text-heading">
              {summaryOpen ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
            </button>
          </div>
          {summaryOpen && (
            <div className="flex flex-col gap-4 w-full">
              {liveDiscussionHighlights.map((point, i) => (
                <div key={i} className="flex flex-col gap-4 w-full">
                  {i > 0 && <div className="h-px bg-neutral-light w-full" />}
                  <div className="flex flex-col gap-2">
                    <div className="self-start">
                      <ClipChip
                        time={point.time}
                        clipUrl={point.clipUrl}
                        playing={clipPlayer.playingId === `summary-${i}`}
                        onPlay={() => point.clipUrl && clipPlayer.play(`summary-${i}`, [point.clipUrl])}
                      />
                    </div>
                    <p className="text-[14px] text-heading leading-5">{point.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>
      )}

      <motion.div {...revealUp(4)} className="p-4 flex flex-col gap-4">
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

      <motion.div {...revealUp(5)} className="px-4 pt-6 pb-[108px]">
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
        <motion.p {...revealUp(6)} className="px-8 pb-4 text-[14px] text-body text-center">
          Meeting notes will be created from the recording when internet is available. Then you can send it to the
          ANM.
        </motion.p>
      )}

      <motion.div {...revealUp(online || fromPhotos ? 6 : 7)} className="mt-auto sticky bottom-0 p-4 bg-white/90 backdrop-blur">
        <button
          onClick={handleSave}
          className="bg-primary text-white rounded-2xl h-16 w-full flex items-center justify-center text-[16px] font-semibold cursor-pointer"
        >
          Save and send to ANM
        </button>
      </motion.div>
      </div>

      {showTranscript && (
        <div
          className="absolute inset-0 bg-black/40 flex items-end justify-center z-50"
          onClick={() => setShowTranscript(false)}
        >
          <div
            className="bg-white rounded-t-[32px] w-full max-w-[390px] max-h-[70vh] overflow-y-auto p-6 flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[18px] font-semibold text-heading mb-2">Full transcript</p>
            {liveTranscript.length === 0 ? (
              <p className="text-[14px] text-body">No transcript was captured for this visit.</p>
            ) : (
              liveTranscript.map((line, i) => (
                <div key={i} className="flex flex-col gap-1.5">
                  <div className="self-start">
                    <ClipChip
                      time={line.time}
                      clipUrl={line.clipUrl}
                      playing={clipPlayer.playingId === `transcript-${i}`}
                      onPlay={() => line.clipUrl && clipPlayer.play(`transcript-${i}`, [line.clipUrl])}
                    />
                  </div>
                  <p className="text-[14px] text-body leading-5 whitespace-pre-line">{line.text}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </motion.div>
  );
}
