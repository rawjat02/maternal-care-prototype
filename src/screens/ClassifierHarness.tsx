import { useState } from "react";
import { classifyTranscriptChunk, type ClassificationResult } from "../lib/contextClassifier";
import { checklistQuestions } from "../data/script";

const SAMPLE =
  "ASHA: Namaste Urmi! Koi bleeding, headache, ya swelling in your feet?\nUrmi: No bleeding. Feet are a little swollen in the evening.\nASHA: Is the baby moving normally?\nUrmi: Yes, especially at night.";

export default function ClassifierHarness() {
  const [transcript, setTranscript] = useState(SAMPLE);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function run() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const r = await classifyTranscriptChunk(transcript);
      setResult(r);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 720, margin: "40px auto", padding: 24, fontFamily: "sans-serif" }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>Context classifier harness</h1>
      <p style={{ fontSize: 13, color: "#666", marginBottom: 16 }}>
        Paste or type a transcript chunk (Hindi/English mixed is fine) and see what Gemini decides to do with it.
      </p>

      <textarea
        value={transcript}
        onChange={(e) => setTranscript(e.target.value)}
        rows={8}
        style={{ width: "100%", fontSize: 14, padding: 12, borderRadius: 8, border: "1px solid #ccc", fontFamily: "monospace" }}
      />

      <button
        onClick={run}
        disabled={loading || !transcript.trim()}
        style={{
          marginTop: 12,
          padding: "10px 20px",
          borderRadius: 8,
          border: "none",
          background: loading ? "#999" : "#2f54eb",
          color: "white",
          fontWeight: 600,
          cursor: loading ? "default" : "pointer",
        }}
      >
        {loading ? "Classifying…" : "Classify"}
      </button>

      {error && (
        <div style={{ marginTop: 16, padding: 12, background: "#fff1f0", border: "1px solid #ffa39e", borderRadius: 8, color: "#cf1322" }}>
          {error}
        </div>
      )}

      {result && (
        <div style={{ marginTop: 16, padding: 16, background: "#f6ffed", border: "1px solid #b7eb8f", borderRadius: 8 }}>
          <p style={{ fontWeight: 600, marginBottom: 8 }}>transcript_text</p>
          <p style={{ marginBottom: 12, whiteSpace: "pre-wrap", color: result.transcript_text ? undefined : "#999" }}>
            {result.transcript_text || "(empty)"}
          </p>
          <p style={{ fontWeight: 600, marginBottom: 8 }}>checked_symptoms</p>
          <ul style={{ marginBottom: 12 }}>
            {result.checked_symptoms.length === 0 && <li style={{ color: "#999" }}>none</li>}
            {result.checked_symptoms.map((id) => {
              const q = checklistQuestions.find((q) => q.id === id);
              return <li key={id}>{id} — {q?.label ?? "unknown id"}</li>;
            })}
          </ul>
          <p style={{ fontWeight: 600, marginTop: 12, marginBottom: 8 }}>readings</p>
          <ul style={{ marginBottom: 12 }}>
            {result.readings.length === 0 && <li style={{ color: "#999" }}>none</li>}
            {result.readings.map((r, i) => (
              <li key={i}>
                {r.id}: {r.value} (heard as "{r.heard_as}")
              </li>
            ))}
          </ul>
          <p>
            <span style={{ fontWeight: 600 }}>kit_item_given:</span> {result.kit_item_given ?? "none"}
          </p>
          <p>
            <span style={{ fontWeight: 600 }}>flagged_observation:</span> {result.flagged_observation ?? "none"}
          </p>
          <p>
            <span style={{ fontWeight: 600 }}>summary_point:</span> {result.summary_point ?? "none"}
          </p>
          <p style={{ marginBottom: 4 }}>
            <span style={{ fontWeight: 600 }}>advice:</span>{" "}
            {result.advice ? `${result.advice.headline} — ${result.advice.tips.join(" / ")}` : "none"}
          </p>
          <p>
            <span style={{ fontWeight: 600 }}>advance_phase:</span> {result.advance_phase}
          </p>
          <p style={{ marginTop: 8, fontSize: 13, color: "#666" }}>{result.reasoning}</p>
        </div>
      )}
    </div>
  );
}
