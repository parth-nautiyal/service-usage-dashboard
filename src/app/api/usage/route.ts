import { SERVICES, USAGE_DATA } from "@/lib/usage-data";
import { summarizeByService, summarizeUsage } from "@/lib/usage-metrics";
import type { ApiErrorResponse, UsageApiResponse } from "@/types/usage-api";

export function GET(request: Request): Response {
  const requestedService = new URL(request.url).searchParams.get("service");
  let serviceFilter: (typeof SERVICES)[number] | undefined;

  if (requestedService !== null) {
    const normalized = requestedService.trim().toLowerCase();
    serviceFilter = SERVICES.find((service) => service === normalized);

    if (!serviceFilter) {
      const body: ApiErrorResponse = {
        error: {
          code: "INVALID_SERVICE_FILTER",
          message: `service must be one of: ${SERVICES.join(", ")}.`,
        },
      };
      return Response.json(body, { status: 400 });
    }
  }

  const data = serviceFilter
    ? USAGE_DATA.records.filter((record) => record.service === serviceFilter)
    : USAGE_DATA.records;

  const body: UsageApiResponse = {
    data,
    quarantinedRecords: USAGE_DATA.quarantinedRecords,
    services: SERVICES,
    dateRange: USAGE_DATA.dateRange,
    summary: summarizeUsage(data),
    serviceSummaries: summarizeByService(data),
    dataQuality: USAGE_DATA.issues,
  };

  return Response.json(body);
}
