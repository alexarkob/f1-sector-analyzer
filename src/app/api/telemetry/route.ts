import { NextRequest, NextResponse } from "next/server";
import { openf1Fetch } from "@/lib/openf1";
import { buildDriverTelemetry, downsampleTelemetry } from "@/lib/telemetry";
import { locationsToPoints } from "@/lib/track";
import type {
  CarDataSample,
  DriverTelemetry,
  LocationSample,
  Point2D,
} from "@/lib/types";

interface TelemetryRequestDriver {
  driver_number: number;
  acronym: string;
  team_colour: string;
  date_start: string;
  date_end: string;
  lap_duration: number;
  last_name?: string;
  full_name?: string;
  helmet_url?: string | null;
}

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;

  async function run() {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current]);
    }
  }

  const runners = Array.from(
    { length: Math.min(concurrency, items.length) },
    () => run(),
  );
  await Promise.all(runners);
  return results;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      session_key: number | string;
      drivers: TelemetryRequestDriver[];
      track_points?: Point2D[];
    };

    const { session_key, drivers, track_points = [] } = body;
    if (!session_key || !Array.isArray(drivers) || drivers.length === 0) {
      return NextResponse.json(
        { error: "session_key and drivers are required" },
        { status: 400 },
      );
    }

    const limited = drivers.slice(0, 12);

    const results = await mapPool(limited, 3, async (driver) => {
      const [locations, carData] = await Promise.all([
        openf1Fetch<LocationSample[]>(
          "location",
          {
            session_key,
            driver_number: driver.driver_number,
            "date>=": driver.date_start,
            "date<=": driver.date_end,
          },
          86400,
        ),
        openf1Fetch<CarDataSample[]>(
          "car_data",
          {
            session_key,
            driver_number: driver.driver_number,
            "date>=": driver.date_start,
            "date<=": driver.date_end,
          },
          86400,
        ),
      ]);

      const outlinePoints =
        track_points.length > 1 ? track_points : locationsToPoints(locations);

      const telemetry = buildDriverTelemetry(
        driver.driver_number,
        driver.acronym,
        driver.team_colour,
        locations,
        carData,
        driver.date_start,
        driver.lap_duration || 70,
        outlinePoints,
        {
          last_name: driver.last_name,
          full_name: driver.full_name,
          helmet_url: driver.helmet_url,
        },
      );

      return {
        ...telemetry,
        points: downsampleTelemetry(telemetry.points, 200),
      } satisfies DriverTelemetry;
    });

    return NextResponse.json({ telemetry: results });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to load telemetry";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
