import { redirect } from "next/navigation";
import { AssessmentSession } from "@/features/questions/components/assessment-session";

interface AssessmentPageProps {
  searchParams: Promise<{ certificationId?: string; sourceId?: string; mode?: string; attemptId?: string }>;
}

export default async function AssessmentPage({ searchParams }: AssessmentPageProps) {
  const { certificationId, sourceId, mode, attemptId } = await searchParams;
  if (!Number.isInteger(Number(certificationId)) || (!Number.isInteger(Number(sourceId)) && sourceId !== "bank") || (mode !== "practice" && mode !== "exam") || !Number.isInteger(Number(attemptId))) redirect("/selection");

  return <main className="question-page"><AssessmentSession attemptId={attemptId!} certificationId={certificationId!} sourceId={sourceId!} mode={mode as "practice" | "exam"} /></main>;
}
