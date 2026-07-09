export type QualSegment = "Q1" | "Q2" | "Q3";

export interface Meeting {
  meeting_key: number;
  meeting_name: string;
  location: string;
  country_name: string;
  circuit_short_name: string;
  date_start: string;
  year: number;
  is_cancelled?: boolean;
}

export interface Session {
  session_key: number;
  session_name: string;
  session_type: string;
  meeting_key: number;
  date_start: string;
  date_end: string;
  circuit_short_name: string;
  country_name: string;
  location: string;
  year: number;
  is_cancelled?: boolean;
}

export interface CalendarRace extends Meeting {
  qualifying_session_key: number;
  qualifying_date_start: string | null;
}

export interface Driver {
  driver_number: number;
  broadcast_name: string;
  full_name: string;
  name_acronym: string;
  team_name: string;
  team_colour: string;
  first_name: string;
  last_name: string;
  headshot_url: string | null;
}

export interface Lap {
  driver_number: number;
  lap_number: number;
  date_start: string | null;
  lap_duration: number | null;
  duration_sector_1: number | null;
  duration_sector_2: number | null;
  duration_sector_3: number | null;
  is_pit_out_lap: boolean | null;
}

export interface SessionResult {
  position: number;
  driver_number: number;
  duration: (number | null)[] | number | null;
  gap_to_leader: (number | null | string)[] | number | string | null;
  dnf: boolean;
  dns: boolean;
  dsq: boolean;
}

export interface LocationSample {
  date: string;
  driver_number: number;
  x: number;
  y: number;
  z: number;
}

export interface CarDataSample {
  date: string;
  driver_number: number;
  speed: number;
  throttle: number;
  brake: number;
  n_gear: number;
  rpm: number;
  drs: number;
}

export interface Point2D {
  x: number;
  y: number;
}

export interface TrackOutline {
  points: Point2D[];
  pathD: string;
  pathSector1: string;
  pathSector2: string;
  pathSector3: string;
  viewBox: string;
  /** Parsed viewBox for zoom math: [minX, minY, width, height] */
  bounds: [number, number, number, number];
  sectorBoundaries: [number, number]; // progress 0-1 for end of S1 and S2
}

export interface DriverLapAnalysis {
  driver_number: number;
  acronym: string;
  full_name: string;
  last_name: string;
  team_name: string;
  team_colour: string;
  /** Best-effort official season helmet image (F1 CDN). */
  helmet_url?: string | null;
  available: boolean;
  reason?: string;
  lap_number?: number;
  lap_duration?: number;
  date_start?: string;
  date_end?: string;
  sector_1?: number;
  sector_2?: number;
  sector_3?: number;
  target_duration?: number | null;
}

export interface SessionMeta {
  session_key: number;
  meeting_name: string;
  circuit_short_name: string;
  country_name: string;
  year: number;
  date_start: string;
}

export interface QualifyingResultRow {
  position: number;
  driver_number: number;
  acronym: string;
  full_name: string;
  last_name: string;
  team_name: string;
  team_colour: string;
  helmet_url?: string | null;
  q1: number | null;
  q2: number | null;
  q3: number | null;
  dnf: boolean;
  dns: boolean;
  dsq: boolean;
}

export interface AnalysisPayload {
  meta: SessionMeta;
  segment: QualSegment;
  drivers: DriverLapAnalysis[];
  qualifyingResults: QualifyingResultRow[];
  track: TrackOutline | null;
}

export interface TelemetryPoint {
  t: number; // seconds from lap start
  progress: number; // 0-1 along track
  distance: number;
  x: number;
  y: number;
  brake: number;
  throttle: number;
  speed: number;
}

export interface DriverTelemetry {
  driver_number: number;
  acronym: string;
  team_colour: string;
  last_name?: string;
  full_name?: string;
  helmet_url?: string | null;
  points: TelemetryPoint[];
}
