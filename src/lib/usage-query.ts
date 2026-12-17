import { isIsoDate, SERVICES } from "@/lib/usage-data";
import type { ServiceName } from "@/lib/usage-data";

export type UsageQuery = {
  service?: ServiceName;
  dateRange: { start: string; end: string };
};

export type UsageQueryResult =
  | { ok: true; query: UsageQuery }
  | {
      ok: false;
      code: "INVALID_SERVICE_FILTER" | "INVALID_DATE_RANGE";
      message: string;
    };

export function parseUsageQuery(
  params: URLSearchParams,
  availableRange: { start: string; end: string } | null,
): UsageQueryResult {
  const rawService = params.get("service");
  let service: ServiceName | undefined;

  if (rawService !== null) {
    const normalized = rawService.trim().toLowerCase();
    service = SERVICES.find((candidate) => candidate === normalized);
    if (!service) {
      return {
        ok: false,
        code: "INVALID_SERVICE_FILTER",
        message: `service must be one of: ${SERVICES.join(", ")}.`,
      };
    }
  }

  const rawStart = params.get("startDate");
  const rawEnd = params.get("endDate");
  if (!availableRange) {
    if (rawStart !== null || rawEnd !== null) {
      return {
        ok: false,
        code: "INVALID_DATE_RANGE",
        message: "A date range cannot be selected because no usage dates are available.",
      };
    }
    return { ok: true, query: { service, dateRange: { start: "", end: "" } } };
  }

  const start = rawStart ?? availableRange.start;
  const end = rawEnd ?? availableRange.end;
  if (
    !isIsoDate(start) ||
    !isIsoDate(end) ||
    start > end ||
    start < availableRange.start ||
    end > availableRange.end
  ) {
    return {
      ok: false,
      code: "INVALID_DATE_RANGE",
      message: `startDate and endDate must be valid dates within ${availableRange.start} to ${availableRange.end}, with startDate no later than endDate.`,
    };
  }

  return { ok: true, query: { service, dateRange: { start, end } } };
}
