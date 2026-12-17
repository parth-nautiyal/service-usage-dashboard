import { describe, expect, it } from "vitest";
import { parseUsageQuery } from "@/lib/usage-query";

const availableRange = { start: "2026-10-01", end: "2026-10-30" };

describe("usage query parsing", () => {
  it("defaults to all services and the available date range", () => {
    expect(parseUsageQuery(new URLSearchParams(), availableRange)).toEqual({
      ok: true,
      query: { service: undefined, dateRange: availableRange },
    });
  });

  it("normalizes service casing and accepts a valid date interval", () => {
    expect(
      parseUsageQuery(
        new URLSearchParams("service=SEARCH&startDate=2026-10-10&endDate=2026-10-14"),
        availableRange,
      ),
    ).toEqual({
      ok: true,
      query: {
        service: "search",
        dateRange: { start: "2026-10-10", end: "2026-10-14" },
      },
    });
  });

  it.each([
    "startDate=2026-10-32&endDate=2026-10-30",
    "startDate=2026-10-20&endDate=2026-10-10",
    "startDate=2026-09-30&endDate=2026-10-10",
    "startDate=2026-10-10&endDate=2026-10-31",
  ])("rejects invalid or out-of-range dates (%s)", (query) => {
    expect(parseUsageQuery(new URLSearchParams(query), availableRange)).toMatchObject({
      ok: false,
      code: "INVALID_DATE_RANGE",
    });
  });

  it("rejects an unknown service", () => {
    expect(parseUsageQuery(new URLSearchParams("service=unknown"), availableRange)).toMatchObject({
      ok: false,
      code: "INVALID_SERVICE_FILTER",
    });
  });
});
