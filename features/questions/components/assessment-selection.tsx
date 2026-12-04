"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AssessmentSetup } from "./assessment-setup";
import type { AssessmentMode, Certification, Question, Source } from "../types";

interface StartResponse { attempt?: { id: number; questions: Question[] }; error?: string; }

export function AssessmentSelection(): React.ReactElement {
  const router = useRouter();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [sources, setSources] = useState<Source[]>([]);
  const [certificationId, setCertificationId] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [mode, setMode] = useState<AssessmentMode>("");
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);

  useEffect(() => { void fetch("/api/certifications").then((response) => response.json()).then((data: { certifications: Certification[] }) => setCertifications(data.certifications)); }, []);
  useEffect(() => { if (certificationId) void fetch(`/api/sources?certificationId=${certificationId}`).then((response) => response.json()).then((data: { sources: Source[] }) => setSources(data.sources)); }, [certificationId]);

  const startAssessment = async (): Promise<void> => {
    if (!mode || isStarting) return;
    setError(null); setIsStarting(true);
    try {
      const response = await fetch("/api/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "start", input: { certificationId: Number(certificationId), sourceId: sourceId === "bank" ? null : Number(sourceId), mode } }) });
      const data = await response.json() as StartResponse;
      if (!response.ok || !data.attempt) throw new Error(data.error ?? "Unable to prepare the assessment.");
      sessionStorage.setItem(`attempt:${data.attempt.id}`, JSON.stringify(data.attempt.questions));
      router.push(`/assessment?certificationId=${certificationId}&sourceId=${sourceId}&mode=${mode}&attemptId=${data.attempt.id}`);
    } catch (caughtError) { setError(caughtError instanceof Error ? caughtError.message : "Unable to prepare the assessment."); }
    finally { setIsStarting(false); }
  };

  return <div className="selection-page"><AssessmentSetup certifications={certifications} sources={sources} certificationId={certificationId} sourceId={sourceId} mode={mode} error={error} isStarting={isStarting} onCertificationSelect={(id) => { setCertificationId(id); setSourceId(""); setMode(""); setError(null); }} onSourceSelect={(id) => { setSourceId(id); setMode(""); setError(null); }} onModeSelect={(nextMode) => { setMode(nextMode); setError(null); }} onBack={() => mode ? setMode("") : sourceId ? setSourceId("") : setCertificationId("")} onStart={startAssessment} /></div>;
}
