import { notFound } from "next/navigation";
import { AttemptReview } from "@/features/attempts/components/attempt-review";
import { getAttemptReview } from "@/features/attempts/server/get-attempt-review";

interface AttemptReviewPageProps {
  params: Promise<{ attemptId: string }>;
}

export default async function AttemptReviewPage({ params }: AttemptReviewPageProps): Promise<React.JSX.Element> {
  const { attemptId } = await params;
  const id = Number(attemptId);
  if (!Number.isInteger(id) || id < 1) notFound();

  const review = await getAttemptReview(id);
  if (!review) notFound();
  return <AttemptReview review={review} />;
}
