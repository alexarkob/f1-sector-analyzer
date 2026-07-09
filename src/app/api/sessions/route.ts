import { NextRequest, NextResponse } from "next/server";
import { openf1Fetch } from "@/lib/openf1";
import type { Session } from "@/lib/types";

export async function GET(request: NextRequest) {
  const meetingKey = request.nextUrl.searchParams.get("meeting_key");
  if (!meetingKey) {
    return NextResponse.json({ error: "meeting_key is required" }, { status: 400 });
  }

  try {
    const sessions = await openf1Fetch<Session[]>(
      "sessions",
      { meeting_key: meetingKey },
      86400,
    );
    const qualifying = sessions.find(
      (s) => s.session_name === "Qualifying" && s.session_type === "Qualifying",
    );
    if (!qualifying) {
      return NextResponse.json(
        { error: "No qualifying session found for this meeting" },
        { status: 404 },
      );
    }
    return NextResponse.json(qualifying);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to load session";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
