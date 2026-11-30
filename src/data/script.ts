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

export type Suggestion = {
  title: string;
  detail: string;
  card: { label: string; value: string; tags: { icon: "clock" | "apple"; label: string }[] };
};

export type ActionItem = {
  title: string;
  dates: { day: string; date: string; month: string }[];
};

// Visit details, AI suggestions and the discussion summary are no longer
// seeded per patient — they're captured live from what actually happened in
// the recording (readings read aloud, symptoms checked, things said worth
// flagging or noting) and handed to the Meeting notes screen via navigation
// state. See VisitDetail/RecapPoint below for the shapes Recording.tsx
// builds and MeetingSummary.tsx renders.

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
  suggestion: Suggestion;
  action: ActionItem;
  transcript: string[];
  recordingLabel: string;
};

const defaultScript: VisitScript = {
  suggestion: {
    title: "Give IFA tablets.",
    detail: "Standard antenatal dose — one tablet a day, on an empty stomach.",
    card: {
      label: "IFA Tablets",
      value: "30 nos",
      tags: [
        { icon: "clock", label: "1 per day" },
        { icon: "apple", label: "On empty stomach" },
      ],
    },
  },
  action: {
    title: "Ask her to visit the CHC for a checkup.",
    dates: [
      { day: "Mon", date: "29", month: "Jun" },
      { day: "Tue", date: "30", month: "Jun" },
      { day: "Wed", date: "1", month: "Jul" },
    ],
  },
  transcript: [
    "ASHA: Namaste! How are you feeling today?",
    "Woman: I'm okay, a little tired.",
    "ASHA: Any bleeding or unusual pain since the last visit?",
    "Woman: No, nothing like that.",
    "ASHA: Good. Are you taking your tablets regularly?",
    "Woman: Yes, every morning.",
    "ASHA: Great, let's note that down and check your weight.",
  ],
  recordingLabel: "10:12",
};

export const visitScripts: Record<string, VisitScript> = {
  "urmi-devi": {
    suggestion: {
      title: "Give IFA tablets to Urmi.",
      detail: "Hb 11.8 g/dl — not anaemic, so one tablet a day.",
      card: {
        label: "IFA Tablets",
        value: "30 nos",
        tags: [
          { icon: "clock", label: "1 per day" },
          { icon: "apple", label: "On empty stomach" },
        ],
      },
    },
    action: {
      title: "Ask Urmi to visit the CHC for a checkup.",
      dates: [
        { day: "Mon", date: "29", month: "Jun" },
        { day: "Tue", date: "30", month: "Jun" },
        { day: "Wed", date: "1", month: "Jul" },
      ],
    },
    transcript: [
      "ASHA: Namaste Urmi! How are you feeling this week?",
      "Urmi: A little tired, but otherwise fine.",
      "ASHA: Any bleeding, headaches, or swelling in your feet?",
      "Urmi: No bleeding. Feet are a little swollen in the evening.",
      "ASHA: Okay, we'll keep an eye on that. Is the baby moving normally?",
      "Urmi: Yes, especially at night.",
      "ASHA: Good. Let's check your haemoglobin reading from the last test — 11.8 g/dl, so you're not anaemic. One IFA tablet a day is enough.",
      "ASHA: I'd also like you to visit the CHC this week for a routine checkup.",
      "Urmi: Okay, I can go on Monday.",
    ],
    recordingLabel: "10:12",
  },
  "meena-rani": {
    suggestion: {
      title: "Recommend exclusive breastfeeding.",
      detail: "Baby is 3 months old — reinforce no water or outside milk yet.",
      card: {
        label: "Breastfeeding",
        value: "On demand",
        tags: [
          { icon: "clock", label: "Every 2-3 hrs" },
          { icon: "apple", label: "No water/formula" },
        ],
      },
    },
    action: {
      title: "Schedule baby's next immunisation.",
      dates: [
        { day: "Wed", date: "1", month: "Jul" },
        { day: "Thu", date: "2", month: "Jul" },
        { day: "Fri", date: "3", month: "Jul" },
      ],
    },
    transcript: [
      "ASHA: Namaste Meena! How is the baby doing?",
      "Meena: She's feeding well and sleeping better now.",
      "ASHA: Wonderful. Are you only breastfeeding, or has she had anything else?",
      "Meena: Only breastmilk so far.",
      "ASHA: Perfect, please continue that exclusively until 6 months.",
      "ASHA: Her next immunisation is due soon — let's pick a day this week.",
      "Meena: Wednesday works for me.",
    ],
    recordingLabel: "07:48",
  },
};

export function getScript(patientId: string): VisitScript {
  return visitScripts[patientId] ?? defaultScript;
}
