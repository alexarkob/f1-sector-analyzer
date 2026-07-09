import { NextRequest, NextResponse } from "next/server";
import { openf1Fetch } from "@/lib/openf1";
import type { Meeting } from "@/lib/types";

export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get("year");
  if (!year) {
    return NextResponse.json({ error: "year is required" }, { status: 400 });
  }

  try {
    const meetings = await openf1Fetch<Meeting[]>("meetings", { year }, 86400);
    const races = meetings
      .filter((m) => !m.meeting_name.toLowerCase().includes("testing"))
      .sort(
        (a, b) =>
          new Date(a.date_start).getTime() - new Date(b.date_start).getTime(),
      );
    return NextResponse.json(races);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load meetings";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
