import { describe, expect, it } from "vitest";
import { normalizeUsageData } from "@/lib/usage-data";
import { summarizeByService, summarizeUsage } from "@/lib/usage-metrics";

const row = {
  date: "2026-10-01",
  service: "search",
  region: "ap-southeast-1",
  requests: 100,
  errors: 10,
  p95_ms: 1000,
  cost_usd: 1.1,
};

describe("usage metrics", () => {
  it("calculates aggregate error rate from total errors and requests", () => {
    const records = normalizeUsageData([
      row,
      { ...row, date: "2026-10-02", requests: 900, errors: 0, cost_usd: 1.2 },
    ]).records;

    expect(summarizeUsage(records)).toMatchObject({
      totalRequests: 1000,
      totalErrors: 10,
      errorRatePercent: 1,
      validatedCostUsd: 2.3,
      excludedCostRecords: 0,
    });
  });

  it("returns a null error rate when there are no requests and excludes review costs", () => {
    const records = normalizeUsageData([
      { ...row, requests: 0, errors: 0 },
      { ...row, date: "2026-10-02", requests: 10, errors: 1, cost_usd: -5 },
    ]).records;

    expect(summarizeUsage(records)).toMatchObject({
      totalRequests: 10,
      totalErrors: 1,
      errorRatePercent: 10,
      validatedCostUsd: 1.1,
      excludedCostRecords: 1,
    });
    expect(summarizeUsage([]).errorRatePercent).toBeNull();
  });

  it("uses the latest observed p95 without averaging daily percentiles", () => {
    const records = normalizeUsageData([row, { ...row, date: "2026-10-02", p95_ms: null }]).records;

    expect(summarizeByService(records)).toMatchObject([
      {
        service: "search",
        latestLatency: {
          date: "2026-10-02",
          region: "ap-southeast-1",
          p95Ms: null,
        },
      },
    ]);
  });
});
