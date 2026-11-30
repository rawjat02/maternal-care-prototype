import { checklistQuestions } from "../data/script";

const SYMPTOM_IDS = checklistQuestions.map((q) => q.id);

export type ReadingId = "weight" | "bp" | "td";

export type DetectedReading = {
  id: ReadingId;
  /** The measurement as stated, e.g. "48 kg", "110/70", "Td-1 on 10 Sep". */
  value: string;
  /** The raw phrase that was actually said, for the "Heard as ..." hint when editing. */
  heard_as: string;
};

// The ASHA's drug kit, fixed by national guidance — the only medicines the
// model may ever recognise as "given". Doses live in src/data/kitItems.ts,
// never here: this only identifies WHICH item, never a dose or schedule.
export type KitItemId = "folic_acid" | "iron_folic_acid" | "calcium" | "albendazole" | "ors";

export type AdviceResult = {
  /** Short label, e.g. "Rest advice for Urmi". */
  headline: string;
  /** 2-4 very short practical tips, same mixed language as heard. */
  tips: string[];
};

export type ClassificationResult = {
  /** Verbatim-ish transcription of THIS clip only, speaker-labelled, same language as heard. Empty string if nothing intelligible. */
  transcript_text: string;
  checked_symptoms: string[];
  /** Clinical readings (weight, BP, Td injection) just read out loud and not yet captured. */
  readings: DetectedReading[];
  /** Which fixed kit item the ASHA just gave her, if any, or null — never a dose or a name outside the kit. */
  kit_item_given: KitItemId | null;
  /** A clinically-notable observation or recommendation worth flagging to the ANM, or null if nothing new. */
  flagged_observation: string | null;
  /** A noteworthy thing said in this window that isn't already covered by a symptom, reading, or flagged observation — for the visit recap. Null if nothing new or if it would just restate those. */
  summary_point: string | null;
  /** Practical, non-dose lifestyle guidance the ASHA just gave in response to something the woman said (rest, workload, diet, a tablet-side-effect myth) — never a kit item or a dose. Null if nothing like that just happened. */
  advice: AdviceResult | null;
  /** "action" = the ASHA is scheduling a CHC/follow-up visit. */
  advance_phase: "none" | "action";
  reasoning: string;
};

const READING_LIST = `   - "weight": body weight (e.g. "48 kg")
   - "bp": blood pressure (e.g. "110/70")
   - "td": Td/tetanus injection status (e.g. "Td-1 given on 10 Sep")`;

const KIT_ITEM_LIST = `   - "folic_acid": Folic acid
   - "iron_folic_acid": Iron and folic acid (often just called "IFA tablets" or "iron tablets")
   - "calcium": Calcium tablets
   - "albendazole": Albendazole (deworming)
   - "ors": ORS`;

const SYSTEM_PROMPT = `You are listening to a live conversation between an ASHA (community health worker) and a pregnant woman or new mother in rural India. The conversation mixes Hindi and English — medicine names, test names, and dates are often said in English even when the rest of the sentence is in Hindi. Treat both languages as equally valid input and reason across the switch; do not require translation.

You receive either a short audio clip (the last few seconds of the conversation, not the full history) or an equivalent text transcript of that window, plus — when any of the conversation has already happened — a "Transcript so far" block giving you everything already said before this clip. Use that block purely as context for continuity (so you don't lose track of a topic that started in an earlier clip); every field you report must still be grounded in the NEW clip only, never something that was already covered earlier and would just be repeated.

Decide, based on the new clip (read in light of that context):

1. "transcript_text": transcribe the new clip only, as actually spoken — keep Hindi as Hindi and English as English, exactly as mixed, with a speaker label ("ASHA:" / the patient's name or "Woman:") at the start of each turn, same style as the examples below. Empty string if the clip has no intelligible speech.

2. "checked_symptoms": which of these checklist items were just explicitly asked about and answered (not merely mentioned in passing) — ids only, from this fixed list:
${checklistQuestions.map((q) => `   - "${q.id}": ${q.label}`).join("\n")}

3. "readings": any of these clinical readings just read out loud by name — id, the value as stated, and the exact phrase heard:
${READING_LIST}
   Only report a reading that is explicitly stated with a value. Never estimate or infer one.

4. "kit_item_given": if the ASHA is actually giving or dispensing one of these fixed kit items right now (not just discussing it in the abstract), report which one:
${KIT_ITEM_LIST}
   Otherwise null. Never report an item outside this list, and never invent or state a dose yourself — the app already knows the fixed schedule for each item from national guidance; you only identify which one.

5. "flagged_observation": one short sentence if something in this window is clinically notable enough that the ANM should be told about it (e.g. a worrying symptom, a low reading, something that contradicts advice already given) — otherwise null. This is advice/concern text, not a restatement of a checked symptom, reading, or kit item.

6. "summary_point": one short sentence capturing something worth noting in the visit minutes that ISN'T already captured by checked_symptoms, readings, kit_item_given, or flagged_observation (e.g. context about her routine, reassurance given, a plan made) — otherwise null. Never restate any of those here.

7. "advice": if the ASHA is giving practical, non-clinical lifestyle guidance right now in direct response to something the woman just said — rest positions, workload, diet for nausea, or correcting a myth about a tablet's side effects — capture it as {"headline": a short label such as "Rest advice for Urmi", "tips": 2 to 4 very short practical tips, same mixed language as heard}. Never use this for a kit item actually being handed over (that's kit_item_given) and never invent a dose or schedule here. Otherwise null.

8. "advance_phase": "action" if the ASHA is actively scheduling a follow-up visit, checkup, or immunisation date right now; otherwise "none". Do not guess ahead of the conversation.

Only report a symptom as checked if it was clearly asked AND answered in the new clip, not just referenced. Leave readings/kit_item_given empty or null, and flagged_observation/summary_point/advice null, whenever nothing new and clear was said in the new clip — most windows will have nothing to report for most fields.

Respond with reasoning as one short sentence (for debugging), never more.`;

const FEW_SHOT_EXAMPLES: { transcript: string; output: ClassificationResult }[] = [
  {
    transcript: [
      "ASHA: Namaste Urmi! How are you feeling this week?",
      "Urmi: A little tired, but otherwise fine.",
      "ASHA: Koi bleeding, headache, ya swelling in your feet?",
      "Urmi: No bleeding. Feet are a little swollen in the evening.",
    ].join("\n"),
    output: {
      transcript_text:
        "ASHA: Namaste Urmi! How are you feeling this week?\nUrmi: A little tired, but otherwise fine.\nASHA: Koi bleeding, headache, ya swelling in your feet?\nUrmi: No bleeding. Feet are a little swollen in the evening.",
      checked_symptoms: ["bleeding", "headache", "swelling"],
      readings: [],
      kit_item_given: null,
      flagged_observation: null,
      summary_point: null,
      advice: null,
      advance_phase: "none",
      reasoning: "ASHA asked about bleeding, headache and swelling and Urmi answered all three.",
    },
  },
  {
    transcript: [
      "ASHA: Chalo, pehle weight dekh lete hain. Scale par khadi ho jao.",
      "ASHA: 48 kilo. Thik hai. Ab BP check karte hain... 110 by 70, that's normal.",
    ].join("\n"),
    output: {
      transcript_text:
        "ASHA: Chalo, pehle weight dekh lete hain. Scale par khadi ho jao.\nASHA: 48 kilo. Thik hai. Ab BP check karte hain... 110 by 70, that's normal.",
      checked_symptoms: [],
      readings: [
        { id: "weight", value: "48 kg", heard_as: "48 kilo" },
        { id: "bp", value: "110/70", heard_as: "110 by 70" },
      ],
      kit_item_given: null,
      flagged_observation: null,
      summary_point: null,
      advice: null,
      advance_phase: "none",
      reasoning: "ASHA read out weight and blood pressure measurements.",
    },
  },
  {
    transcript: [
      "ASHA: Is the baby moving normally?",
      "Urmi: Yes, especially at night.",
      "ASHA: Good. Aapka haemoglobin reading last test se — 11.8 g/dl hai, so you're not anaemic.",
      "ASHA: Yeh lo, iron-folic acid ki goli. Ek roz ek goli lena hai.",
    ].join("\n"),
    output: {
      transcript_text:
        "ASHA: Is the baby moving normally?\nUrmi: Yes, especially at night.\nASHA: Good. Aapka haemoglobin reading last test se — 11.8 g/dl hai, so you're not anaemic.\nASHA: Yeh lo, iron-folic acid ki goli. Ek roz ek goli lena hai.",
      checked_symptoms: ["movement"],
      readings: [],
      kit_item_given: "iron_folic_acid",
      flagged_observation: null,
      summary_point: null,
      advice: null,
      advance_phase: "none",
      reasoning: "Baby's movement was asked and answered; ASHA then handed over iron-folic acid tablets.",
    },
  },
  {
    transcript: [
      "Urmi: Mujhe kabhi kabhi saans lene mein thoda problem hota hai, raat ko.",
      "ASHA: Hmm, that's worth keeping an eye on. I'll note it for the ANM.",
    ].join("\n"),
    output: {
      transcript_text:
        "Urmi: Mujhe kabhi kabhi saans lene mein thoda problem hota hai, raat ko.\nASHA: Hmm, that's worth keeping an eye on. I'll note it for the ANM.",
      checked_symptoms: [],
      readings: [],
      kit_item_given: null,
      flagged_observation: "Urmi reports occasional breathlessness at night — flagged for the ANM to review.",
      summary_point: null,
      advice: null,
      advance_phase: "none",
      reasoning: "A new symptom outside the fixed checklist was raised and the ASHA flagged it.",
    },
  },
  {
    transcript: [
      "ASHA: Ghar ka kaam kitna karti ho aajkal?",
      "Urmi: Paani bharna padta hai didi, aur khet bhi jaana hota hai.",
      "ASHA: Paani bharna ab kisi aur se karvao. Aur din mein do ghanta let zaroor liya karo — baayi karvat, ghutno ke neeche kapda rakh kar. Aaram milega.",
    ].join("\n"),
    output: {
      transcript_text:
        "ASHA: Ghar ka kaam kitna karti ho aajkal?\nUrmi: Paani bharna padta hai didi, aur khet bhi jaana hota hai.\nASHA: Paani bharna ab kisi aur se karvao. Aur din mein do ghanta let zaroor liya karo — baayi karvat, ghutno ke neeche kapda rakh kar. Aaram milega.",
      checked_symptoms: [],
      readings: [],
      kit_item_given: null,
      flagged_observation: null,
      summary_point: null,
      advice: {
        headline: "Rest advice for Urmi",
        tips: [
          "Get someone else to fetch the water for now.",
          "Lie down for two hours during the day.",
          "On her left side, with a cloth under her knees.",
        ],
      },
      advance_phase: "none",
      reasoning: "Urmi described heavy daily labour and the ASHA gave concrete rest advice in response.",
    },
  },
  {
    transcript: [
      "ASHA: Aur ghar mein koi aapki help karta hai, rest karne ke liye?",
      "Urmi: Haan, saas ghar ka kaam dekh leti hain abhi.",
    ].join("\n"),
    output: {
      transcript_text:
        "ASHA: Aur ghar mein koi aapki help karta hai, rest karne ke liye?\nUrmi: Haan, saas ghar ka kaam dekh leti hain abhi.",
      checked_symptoms: [],
      readings: [],
      kit_item_given: null,
      flagged_observation: null,
      summary_point: "Urmi's mother-in-law is helping with housework so she can rest more.",
      advice: null,
      advance_phase: "none",
      reasoning: "Context about household support came up — notable for the visit minutes but not a symptom or reading.",
    },
  },
  {
    transcript: [
      "ASHA: I'd also like you to visit the CHC this week for a routine checkup.",
      "Urmi: Okay, I can go on Monday.",
    ].join("\n"),
    output: {
      transcript_text:
        "ASHA: I'd also like you to visit the CHC this week for a routine checkup.\nUrmi: Okay, I can go on Monday.",
      checked_symptoms: [],
      readings: [],
      kit_item_given: null,
      flagged_observation: null,
      summary_point: null,
      advice: null,
      advance_phase: "action",
      reasoning: "ASHA is scheduling a CHC checkup visit.",
    },
  },
];

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    transcript_text: { type: "STRING" },
    checked_symptoms: {
      type: "ARRAY",
      items: { type: "STRING", enum: SYMPTOM_IDS },
    },
    readings: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          id: { type: "STRING", enum: ["weight", "bp", "td"] },
          value: { type: "STRING" },
          heard_as: { type: "STRING" },
        },
        required: ["id", "value", "heard_as"],
      },
    },
    kit_item_given: {
      type: "STRING",
      enum: ["folic_acid", "iron_folic_acid", "calcium", "albendazole", "ors"],
      nullable: true,
    },
    flagged_observation: { type: "STRING", nullable: true },
    summary_point: { type: "STRING", nullable: true },
    advice: {
      type: "OBJECT",
      nullable: true,
      properties: {
        headline: { type: "STRING" },
        tips: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["headline", "tips"],
    },
    advance_phase: {
      type: "STRING",
      enum: ["none", "action"],
    },
    reasoning: { type: "STRING" },
  },
  required: [
    "transcript_text",
    "checked_symptoms",
    "readings",
    "kit_item_given",
    "flagged_observation",
    "summary_point",
    "advice",
    "advance_phase",
    "reasoning",
  ],
};

const MODEL = "gemini-3.1-flash-lite";

type Part = { text: string } | { inlineData: { mimeType: string; data: string } };

async function callGemini<T>(systemPrompt: string, contents: unknown[], schema: object): Promise<T> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  if (!apiKey) {
    throw new Error("VITE_GEMINI_API_KEY is not set — add it to .env.local");
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents,
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0.1,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    },
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini request failed (${res.status}): ${body}`);
  }

  const data = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned no content");

  return JSON.parse(text) as T;
}

// `priorContext` is everything transcribed so far in THIS recording — not a
// few-shot example, just continuity so the model doesn't lose track of a
// topic that started in an earlier clip (e.g. a myth-busting explanation
// that spans two chunks). It never changes what counts as "new" for any
// field; that's always judged against the fresh clip alone.
async function classify(finalPart: Part, priorContext?: string): Promise<ClassificationResult> {
  const finalParts: Part[] = priorContext
    ? [{ text: `Transcript so far (context only, do not re-report):\n${priorContext}` }, finalPart]
    : [finalPart];
  const contents = [
    ...FEW_SHOT_EXAMPLES.flatMap((ex) => [
      { role: "user" as const, parts: [{ text: ex.transcript }] },
      { role: "model" as const, parts: [{ text: JSON.stringify(ex.output) }] },
    ]),
    { role: "user" as const, parts: finalParts },
  ];
  return callGemini<ClassificationResult>(SYSTEM_PROMPT, contents, RESPONSE_SCHEMA);
}

export function classifyTranscriptChunk(transcriptSoFar: string): Promise<ClassificationResult> {
  return classify({ text: transcriptSoFar });
}

export function classifyAudioChunk(base64Audio: string, mimeType: string, priorContext?: string): Promise<ClassificationResult> {
  return classify({ inlineData: { mimeType, data: base64Audio } }, priorContext);
}

const CONSENT_SYSTEM_PROMPT = `You are listening to the very start of a conversation between an ASHA (community health worker) and a pregnant woman or new mother in rural India, right after the ASHA has told her the conversation is being recorded and asked if she is okay with it. The conversation mixes Hindi and English.

Decide, based only on this short audio clip:
1. "consented": whether the woman has just given a clear affirmative answer to being recorded (e.g. "haan", "yes", "theek hai", "okay", "chalega"). If she has said no, or the clip doesn't contain a clear answer from her yet, report false — do not guess ahead of the conversation.
2. "transcript_text": transcribe the clip as actually spoken, speaker-labelled ("ASHA:" / "Woman:"), same mixed Hindi/English style, never translated. Empty string if nothing intelligible.`;

const CONSENT_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    consented: { type: "BOOLEAN" },
    transcript_text: { type: "STRING" },
  },
  required: ["consented", "transcript_text"],
};

export async function classifyConsent(
  base64Audio: string,
  mimeType: string,
): Promise<{ consented: boolean; transcript_text: string }> {
  return callGemini<{ consented: boolean; transcript_text: string }>(
    CONSENT_SYSTEM_PROMPT,
    [{ role: "user", parts: [{ inlineData: { mimeType, data: base64Audio } }] }],
    CONSENT_RESPONSE_SCHEMA,
  );
}

const PHOTO_SYSTEM_PROMPT = `You are an ASHA (community health worker)'s assistant in rural India. You're shown a single photo just taken during a home visit with a pregnant woman or new mother. In one short, plain sentence, note anything in the photo worth recording in the visit notes (e.g. a medicine strip, a health/immunisation card, a visible symptom). If the photo shows nothing clinically relevant, say so briefly — never invent detail you can't actually see.`;

const PHOTO_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    caption: { type: "STRING" },
    relevant: { type: "BOOLEAN" },
  },
  required: ["caption", "relevant"],
};

export async function classifyPhoto(base64Image: string, mimeType: string): Promise<{ caption: string; relevant: boolean }> {
  return callGemini<{ caption: string; relevant: boolean }>(
    PHOTO_SYSTEM_PROMPT,
    [{ role: "user", parts: [{ inlineData: { mimeType, data: base64Image } }] }],
    PHOTO_RESPONSE_SCHEMA,
  );
}
