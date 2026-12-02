import { NextResponse } from "next/server";
import { createAttempt } from "@/features/attempts/server/create-attempt";
import { getAttemptHistory } from "@/features/attempts/server/get-attempt-history";
import type { CreateAttemptRequest } from "@/features/attempts/types";

function isCreateAttemptRequest(value: unknown): value is CreateAttemptRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Partial<CreateAttemptRequest>;
  return typeof request.examId === "number"
    && Number.isInteger(request.examId)
    && (request.mode === "practice" || request.mode === "exam")
    && typeof request.durationSeconds === "number"
    && Number.isInteger(request.durationSeconds)
    && request.durationSeconds >= 0
    && Array.isArray(request.responses)
    && request.responses.every((response) => Number.isInteger(response.questionId) && Array.isArray(response.selectedAnswerIds) && response.selectedAnswerIds.every(Number.isInteger));
}

export async function POST(request: Request): Promise<NextResponse> {
  const body: unknown = await request.json().catch(() => null);
  if (!isCreateAttemptRequest(body)) return NextResponse.json({ error: "Invalid attempt payload." }, { status: 400 });

  try {
    const attempt = await createAttempt(body);
    return NextResponse.json({ attempt }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save the attempt.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function GET(): Promise<NextResponse> {
  try {
    return NextResponse.json({ attempts: await getAttemptHistory() });
  } catch {
    return NextResponse.json({ error: "Unable to load attempt history." }, { status: 500 });
  }
}
