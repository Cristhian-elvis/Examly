"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AssessmentSetup } from "./assessment-setup";
import type { AssessmentMode, Certification, Exam } from "../types";

export function AssessmentSelection() {
  const router = useRouter();
  const [certifications, setCertifications] = useState<Certification[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [certificationId, setCertificationId] = useState("");
  const [examId, setExamId] = useState("");
  const [mode, setMode] = useState<AssessmentMode>("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/certifications").then((response) => response.json()).then((data: { certifications: Certification[] }) => setCertifications(data.certifications)).catch(() => setError("Unable to load certifications."));
  }, []);

  useEffect(() => {
    if (!certificationId) return;
    void fetch(`/api/exams?certificationId=${certificationId}`).then((response) => response.json()).then((data: { exams: Exam[] }) => setExams(data.exams));
  }, [certificationId]);

  if (error) return <p className="message error">{error}</p>;
  return <div className="selection-page"><Link className="history-link" href="/history">View assessment history</Link><AssessmentSetup
    certificationId={certificationId}
    certifications={certifications}
    examId={examId}
    exams={exams}
    isStarting={false}
    mode={mode}
    onBack={() => { if (mode) setMode(""); else if (examId) setExamId(""); else setCertificationId(""); }}
    onCertificationSelect={(id) => { setCertificationId(id); setExamId(""); setMode(""); }}
    onExamSelect={(id) => { setExamId(id); setMode(""); }}
    onModeSelect={setMode}
    onStart={() => { if (mode && examId && certificationId) router.push(`/assessment?examId=${examId}&certificationId=${certificationId}&mode=${mode}`); }}
  /></div>;
}
