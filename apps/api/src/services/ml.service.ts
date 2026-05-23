import { env } from "../config/env.js";

export type CandidateComplaint = {
  id: string;
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  imageUrls: string[];
};

export async function analyzeComplaint(input: {
  title: string;
  description: string;
  category: string;
  latitude: number;
  longitude: number;
  imageUrls: string[];
  candidates: CandidateComplaint[];
}) {
  const response = await fetch(`${env.ML_SERVICE_URL}/analyze-complaint`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(2500)
  }).catch(() => undefined);

  if (!response?.ok) {
    return {
      available: false,
      severity: "MEDIUM",
      duplicateConfidence: 0,
      duplicateOfId: null,
      imageCategory: null,
      metadata: { mlStatus: "unavailable" }
    };
  }

  return (await response.json()) as {
    available: boolean;
    severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
    duplicateConfidence: number;
    duplicateOfId: string | null;
    imageCategory: string | null;
    metadata: Record<string, unknown>;
  };
}
