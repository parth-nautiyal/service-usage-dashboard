import { describe, expect, it } from "vitest";
import { GET } from "@/app/api/usage/route";
import type { ApiErrorResponse, UsageApiResponse } from "@/types/usage-api";

describe("GET /api/usage", () => {
  it("returns cleaned data, summaries, and data-quality information", async () => {
    const response = GET(new Request("http://localhost/api/usage"));
    const body = (await response.json()) as UsageApiResponse;

    expect(response.status).toBe(200);
    expect(body.data).toHaveLength(239);
    expect(body.quarantinedRecords).toHaveLength(1);
    expect(body.services).toHaveLength(8);
    expect(body.dateRange).toEqual({ start: "2026-10-01", end: "2026-10-30" });
    expect(body.availableDateRange).toEqual({ start: "2026-10-01", end: "2026-10-30" });
    expect(body.insight).toMatchObject({ kind: "search-degradation", service: "search" });
    expect(body.summary).toMatchObject({
      totalRequests: 44_229_319,
      totalErrors: 167_518,
      validatedCostUsd: 16_713.25,
      excludedCostRecords: 1,
    });
    expect(body.summary.errorRatePercent).toBeCloseTo((167_518 / 44_229_319) * 100);
    expect(body.serviceSummaries).toHaveLength(8);
    expect(body.dataQuality.map(({ code }) => code)).toContain("missing-service-day");
  });

  it("filters records and recalculates summary metrics by service", async () => {
    const response = GET(new Request("http://localhost/api/usage?service=SEARCH"));
    const body = (await response.json()) as UsageApiResponse;

    expect(response.status).toBe(200);
    expect(body.data).toHaveLength(30);
    expect(body.data.every(({ service }) => service === "search")).toBe(true);
    expect(body.serviceSummaries.map(({ service }) => service)).toEqual(["search"]);
    expect(body.summary.totalRequests).toBe(6_930_654);
  });

  it("filters by a date range and combines it with the service filter", async () => {
    const response = GET(
      new Request(
        "http://localhost/api/usage?service=search&startDate=2026-10-24&endDate=2026-10-30",
      ),
    );
    const body = (await response.json()) as UsageApiResponse;

    expect(response.status).toBe(200);
    expect(body.data).toHaveLength(7);
    expect(
      body.data.every(({ date, service }) => date >= "2026-10-24" && service === "search"),
    ).toBe(true);
    expect(body.dateRange).toEqual({ start: "2026-10-24", end: "2026-10-30" });
    expect(body.summary.errorRatePercent).toBeCloseTo(
      (body.summary.totalErrors / body.summary.totalRequests) * 100,
    );
    expect(body.insight).not.toBeNull();
  });

  it("returns a clear 400 response for an unsupported service", async () => {
    const response = GET(new Request("http://localhost/api/usage?service=unknown"));
    const body = (await response.json()) as ApiErrorResponse;

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_SERVICE_FILTER");
  });

  it("returns a clear 400 response for an invalid date range", async () => {
    const response = GET(
      new Request("http://localhost/api/usage?startDate=2026-10-20&endDate=2026-10-10"),
    );
    const body = (await response.json()) as ApiErrorResponse;

    expect(response.status).toBe(400);
    expect(body.error.code).toBe("INVALID_DATE_RANGE");
  });
});
