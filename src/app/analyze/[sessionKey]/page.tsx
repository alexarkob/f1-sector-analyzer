import { AnalysisView } from "@/components/AnalysisView";
import type { QualSegment } from "@/lib/types";

interface PageProps {
  params: Promise<{ sessionKey: string }>;
  searchParams: Promise<{ segment?: string }>;
}

export default async function AnalyzePage({ params, searchParams }: PageProps) {
  const { sessionKey } = await params;
  const { segment: segmentParam } = await searchParams;
  const segment = (["Q1", "Q2", "Q3"].includes(segmentParam ?? "")
    ? segmentParam
    : "Q3") as QualSegment;

  return <AnalysisView sessionKey={sessionKey} initialSegment={segment} />;
}
