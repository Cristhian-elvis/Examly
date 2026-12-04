import { NextResponse } from "next/server";
import { createAttempt } from "@/features/attempts/server/create-attempt";
import { getAttemptHistory } from "@/features/attempts/server/get-attempt-history";
import { startAttempt } from "@/features/attempts/server/start-attempt";
import type { CompleteAttemptRequest, StartAttemptRequest } from "@/features/attempts/types";

function isCompleteAttemptRequest(value: unknown): value is CompleteAttemptRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Partial<CompleteAttemptRequest>;
  return typeof request.attemptId === "number"
    && Number.isInteger(request.attemptId)
    && typeof request.durationSeconds === "number"
    && Number.isInteger(request.durationSeconds)
    && request.durationSeconds >= 0
    && Array.isArray(request.responses)
    && request.responses.every((response) => Number.isInteger(response.questionId) && Array.isArray(response.selectedAnswerIds) && response.selectedAnswerIds.every(Number.isInteger));
}

function isStartAttemptRequest(value: unknown): value is StartAttemptRequest {
  if (!value || typeof value !== "object") return false;
  const request = value as Partial<StartAttemptRequest>;
  return typeof request.certificationId === "number" && Number.isInteger(request.certificationId) && (request.sourceId === null || (typeof request.sourceId === "number" && Number.isInteger(request.sourceId))) && (request.mode === "practice" || request.mode === "exam");
}

export async function POST(request: Request): Promise<NextResponse> {
  const body: unknown = await request.json().catch(() => null);
  try {
    if (body && typeof body === "object" && (body as { action?: unknown }).action === "start") {
      const input = (body as { input?: unknown }).input;
      if (!isStartAttemptRequest(input)) return NextResponse.json({ error: "Invalid attempt start payload." }, { status: 400 });
      return NextResponse.json({ attempt: await startAttempt(input) }, { status: 201 });
    }
    if (!isCompleteAttemptRequest(body)) return NextResponse.json({ error: "Invalid attempt payload." }, { status: 400 });
    return NextResponse.json({ attempt: await createAttempt(body) });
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
