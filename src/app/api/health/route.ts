import { NextResponse } from "next/server";
import { geminiConfigured } from "@/lib/scenario/gemini";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      status: "ok",
      service: "syr-digital",
      time: new Date().toISOString(),
      dataSource: "demo",
      aiMode: geminiConfigured() ? "gemini" : "local-simulation",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
