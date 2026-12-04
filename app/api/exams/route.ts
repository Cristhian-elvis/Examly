import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request): Promise<NextResponse> {
  const certificationId = Number(new URL(request.url).searchParams.get("certificationId"));
  if (!Number.isInteger(certificationId)) return NextResponse.json({ exams: [] });
  const exams = await prisma.exam.findMany({ where: { certificationId }, select: { id: true, title: true, totalQuestions: true, selectionMode: true }, orderBy: { title: "asc" } });
  return NextResponse.json({ exams });
}
