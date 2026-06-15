import { NextResponse } from "next/server";
import { config } from "@/config";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json({ ok: true, persistence: config.persistence });
}
