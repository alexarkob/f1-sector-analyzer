import { NextRequest, NextResponse } from "next/server";
import { openf1Fetch } from "@/lib/openf1";
import type { CalendarRace, Meeting, Session } from "@/lib/types";

export async function GET(request: NextRequest) {
  const year = request.nextUrl.searchParams.get("year");
  if (!year) {
    return NextResponse.json({ error: "year is required" }, { status: 400 });
  }

  try {
    const [meetings, sessions] = await Promise.all([
      openf1Fetch<Meeting[]>("meetings", { year }, 86400),
      openf1Fetch<Session[]>(
        "sessions",
        { year, session_name: "Qualifying" },
        86400,
      ),
    ]);

    const qualiByMeeting = new Map<number, Session>();
    for (const session of sessions) {
      if (
        session.session_name === "Qualifying" &&
        session.session_type === "Qualifying" &&
        !session.is_cancelled
      ) {
        // Prefer the earliest standard qualifying if duplicates appear
        const existing = qualiByMeeting.get(session.meeting_key);
        if (
          !existing ||
          new Date(session.date_start).getTime() <
            new Date(existing.date_start).getTime()
        ) {
          qualiByMeeting.set(session.meeting_key, session);
        }
      }
    }

    const races = meetings
      .filter((m) => !m.meeting_name.toLowerCase().includes("testing"))
      .filter((m) => !m.is_cancelled)
      .sort(
        (a, b) =>
          new Date(a.date_start).getTime() - new Date(b.date_start).getTime(),
      )
      .flatMap((meeting): CalendarRace[] => {
        const quali = qualiByMeeting.get(meeting.meeting_key);
        if (!quali) return [];
        return [
          {
            ...meeting,
            qualifying_session_key: quali.session_key,
            qualifying_date_start: quali.date_start,
          },
        ];
      });

    return NextResponse.json(races);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load calendar";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
