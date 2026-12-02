import { redirect } from "next/navigation";
import { AssessmentSession } from "@/features/questions/components/assessment-session";

interface AssessmentPageProps {
  searchParams: Promise<{ certificationId?: string; examId?: string; mode?: string }>;
}

export default async function AssessmentPage({ searchParams }: AssessmentPageProps) {
  const { certificationId, examId, mode } = await searchParams;
  if (!Number.isInteger(Number(examId)) || !Number.isInteger(Number(certificationId)) || (mode !== "practice" && mode !== "exam")) redirect("/selection");

  return <main className="question-page"><AssessmentSession certificationId={certificationId!} examId={examId!} mode={mode as "practice" | "exam"} /></main>;
}
