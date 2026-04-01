import { AnalyzeExperience } from "@/components/chat/analyze-experience";

type AnalyzePageProps = {
  searchParams: Promise<{
    sessionId?: string;
    mode?: string;
  }>;
};

export default async function AnalyzePage({ searchParams }: AnalyzePageProps) {
  const { sessionId, mode } = await searchParams;

  return <AnalyzeExperience sessionId={sessionId ?? ""} mode={mode} />;
}
