import { describe, expect, it } from "vitest";
import { normalizeUsageData, USAGE_DATA } from "@/lib/usage-data";

const validRow = {
  date: "2026-10-01",
  service: "auth-api",
  region: "ap-south-1",
  requests: 100,
  errors: 2,
  p95_ms: 90,
  cost_usd: 1.25,
};

describe("normalizeUsageData", () => {
  it("removes exact duplicates and quarantines conflicting service labels", () => {
    const result = normalizeUsageData([
      { ...validRow, service: "payments-api" },
      { ...validRow, service: "payments-api" },
      { ...validRow, service: "Payments-API", requests: 500, p95_ms: 45 },
    ]);

    expect(result.records).toHaveLength(1);
    expect(result.records[0].service).toBe("payments-api");
    expect(result.quarantinedRecords).toHaveLength(1);
    expect(result.quarantinedRecords[0].sourceService).toBe("Payments-API");
    expect(result.issues.map(({ code }) => code)).toEqual(
      expect.arrayContaining(["duplicate-record", "ambiguous-service-label"]),
    );
    expect(result.issues.filter(({ code }) => code === "duplicate-record")).toHaveLength(1);
    expect(result.issues.filter(({ code }) => code === "ambiguous-service-label")).toHaveLength(1);
  });

  it("keeps null latency and negative cost visible with quality flags", () => {
    const result = normalizeUsageData([
      { ...validRow, service: "search", p95_ms: null, cost_usd: -130.28 },
    ]);

    expect(result.records[0]).toMatchObject({
      p95Ms: null,
      costUsd: -130.28,
      costStatus: "needs-review",
    });
    expect(result.issues.map(({ code }) => code)).toEqual(
      expect.arrayContaining(["missing-latency", "negative-cost"]),
    );
    expect(result.issues.filter(({ code }) => code === "missing-latency")).toHaveLength(1);
    expect(result.issues.filter(({ code }) => code === "negative-cost")).toHaveLength(1);
  });

  it("rejects invalid records but accepts a valid zero-request record", () => {
    const result = normalizeUsageData([
      { ...validRow, requests: 0, errors: 0 },
      { ...validRow, requests: -1 },
    ]);

    expect(result.records).toHaveLength(1);
    expect(result.records[0].requests).toBe(0);
    expect(result.issues).toContainEqual(
      expect.objectContaining({ code: "invalid-record", row: 2 }),
    );
  });

  it("returns an empty result for an empty dataset", () => {
    expect(normalizeUsageData([])).toMatchObject({
      records: [],
      quarantinedRecords: [],
      dateRange: null,
      issues: [],
    });
  });

  it("reports the known issues in the supplied dataset", () => {
    expect(USAGE_DATA.records).toHaveLength(239);
    expect(USAGE_DATA.quarantinedRecords).toHaveLength(1);
    expect(USAGE_DATA.issues.filter(({ code }) => code === "duplicate-record")).toHaveLength(1);
    expect(USAGE_DATA.issues.filter(({ code }) => code === "missing-latency")).toHaveLength(2);
    expect(USAGE_DATA.issues.filter(({ code }) => code === "negative-cost")).toHaveLength(1);
    expect(
      USAGE_DATA.issues.filter(
        ({ code, date, service }) =>
          code === "missing-service-day" && date === "2026-10-19" && service === "web-gateway",
      ),
    ).toHaveLength(1);
  });
});
