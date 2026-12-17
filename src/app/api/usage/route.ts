import { SERVICES, USAGE_DATA } from "@/lib/usage-data";
import { getSearchTrendInsight } from "@/lib/usage-insights";
import { summarizeByService, summarizeUsage } from "@/lib/usage-metrics";
import { parseUsageQuery } from "@/lib/usage-query";
import type { ApiErrorResponse, UsageApiResponse } from "@/types/usage-api";

export function GET(request: Request): Response {
  const queryResult = parseUsageQuery(new URL(request.url).searchParams, USAGE_DATA.dateRange);

  if (!queryResult.ok) {
    const body: ApiErrorResponse = {
      error: { code: queryResult.code, message: queryResult.message },
    };
    return Response.json(body, { status: 400 });
  }

  const { service, dateRange } = queryResult.query;
  const data = USAGE_DATA.records.filter(
    (record) =>
      (!service || record.service === service) &&
      record.date >= dateRange.start &&
      record.date <= dateRange.end,
  );

  const body: UsageApiResponse = {
    data,
    quarantinedRecords: USAGE_DATA.quarantinedRecords,
    services: SERVICES,
    dateRange: data.length > 0 ? dateRange : null,
    availableDateRange: USAGE_DATA.dateRange,
    summary: summarizeUsage(data),
    serviceSummaries: summarizeByService(data),
    dataQuality: USAGE_DATA.issues,
    insight: getSearchTrendInsight(USAGE_DATA.records),
  };

  return Response.json(body);
}
