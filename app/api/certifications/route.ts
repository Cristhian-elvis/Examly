import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(): Promise<NextResponse> {
  const certifications = await prisma.certification.findMany({ orderBy: { name: "asc" } });
  return NextResponse.json({ certifications });
}
