import bleeding from "../assets/checks/bleeding.svg";
import babyMovement from "../assets/checks/baby_movement.svg";
import headache from "../assets/checks/headache.svg";
import swelling from "../assets/checks/swelling.svg";
import tablets from "../assets/checks/tablets.svg";

export const checklistQuestions = [
  { id: "bleeding", label: "Is there any menstrual bleeding?", icon: bleeding },
  { id: "movement", label: "Is there change in baby's movement?", icon: babyMovement },
  { id: "headache", label: "Does she have severe headache?", icon: headache },
  { id: "swelling", label: "Is there any swelling?", icon: swelling },
  { id: "tablets", label: "Is she taking medicines on time?", icon: tablets },
];

// Visit details, AI suggestions and the discussion summary are no longer
// seeded per patient — they're captured live from what actually happened in
// the recording (readings read aloud, symptoms checked, kit items given,
// visits booked, things said worth flagging or noting) and handed to the
// Meeting notes screen via navigation state. See VisitDetail/RecapPoint
// below for the shapes Recording.tsx builds and MeetingSummary.tsx renders.

export type VisitDetail = {
  id: string;
  label: string;
  value: string;
  /** Timestamp in the recording where this reading was heard, e.g. "2:12". */
  time: string;
  /** The phrase actually heard in the recording, shown as a hint while editing. */
  heardAs?: string;
  /** Plays back the real moment this was captured, when one was kept. */
  clipUrl?: string;
};

export type RecapPoint = {
  time: string;
  text: string;
  /** Plays back the real moment this was captured, when one was kept. */
  clipUrl?: string;
};

export type VisitScript = {
  recordingLabel: string;
};

const defaultScript: VisitScript = {
  recordingLabel: "10:12",
};

export const visitScripts: Record<string, VisitScript> = {
  "urmi-devi": { recordingLabel: "10:12" },
  "meena-rani": { recordingLabel: "07:48" },
};

export function getScript(patientId: string): VisitScript {
  return visitScripts[patientId] ?? defaultScript;
}
