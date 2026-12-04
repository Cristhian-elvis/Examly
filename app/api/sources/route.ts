import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export async function GET(request: Request): Promise<NextResponse> { const certificationId = Number(new URL(request.url).searchParams.get("certificationId")); return NextResponse.json({ sources: Number.isInteger(certificationId) ? await prisma.source.findMany({ where: { certificationId }, select: { id: true, name: true } }) : [] }); }
