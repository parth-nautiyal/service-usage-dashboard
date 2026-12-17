import type { DataQualityIssue, ServiceName, UsageRecord } from "@/lib/usage-data";
import type { SearchTrendInsight } from "@/lib/usage-insights";

export type UsageSummary = {
  totalRequests: number;
  totalErrors: number;
  errorRatePercent: number | null;
  validatedCostUsd: number;
  excludedCostRecords: number;
};

export type LatestLatencyObservation = {
  date: string;
  region: string;
  p95Ms: number | null;
};

export type ServiceSummary = UsageSummary & {
  service: ServiceName;
  latestLatency: LatestLatencyObservation | null;
};

export type UsageApiResponse = {
  data: UsageRecord[];
  quarantinedRecords: UsageRecord[];
  services: readonly ServiceName[];
  dateRange: { start: string; end: string } | null;
  availableDateRange: { start: string; end: string } | null;
  summary: UsageSummary;
  serviceSummaries: ServiceSummary[];
  dataQuality: DataQualityIssue[];
  insight: SearchTrendInsight | null;
};

export type ApiErrorResponse = {
  error: {
    code: "INVALID_SERVICE_FILTER" | "INVALID_DATE_RANGE";
    message: string;
  };
};
