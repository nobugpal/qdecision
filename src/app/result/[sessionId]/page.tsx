import { ResultExperience } from "@/components/result/result-experience";

type ResultPageProps = {
  params: Promise<{
    sessionId: string;
  }>;
};

export default async function ResultPage({ params }: ResultPageProps) {
  const { sessionId } = await params;

  return <ResultExperience sessionId={sessionId} />;
}
