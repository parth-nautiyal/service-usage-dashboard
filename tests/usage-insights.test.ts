import { describe, expect, it } from "vitest";
import { USAGE_DATA } from "@/lib/usage-data";
import { getSearchTrendInsight } from "@/lib/usage-insights";

describe("Search trend insight", () => {
  it("detects the dataset's two-week increase using endpoint p95 observations", () => {
    const insight = getSearchTrendInsight(USAGE_DATA.records);

    expect(insight).toMatchObject({
      kind: "search-degradation",
      service: "search",
      previousWeek: { startDate: "2026-10-17", endDate: "2026-10-23", p95Ms: 598 },
      recentWeek: { startDate: "2026-10-24", endDate: "2026-10-30", p95Ms: 1389 },
    });
    expect(insight?.recentWeek.errorRatePercent).toBeGreaterThan(
      insight?.previousWeek.errorRatePercent ?? Infinity,
    );
  });

  it("does not produce an insight without complete two-week coverage", () => {
    expect(
      getSearchTrendInsight(USAGE_DATA.records.filter(({ date }) => date >= "2026-10-20")),
    ).toBeNull();
  });

  it("does not infer endpoint latency when an endpoint p95 is unavailable", () => {
    const records = USAGE_DATA.records.map((record) =>
      record.service === "search" && record.date === "2026-10-30"
        ? { ...record, p95Ms: null }
        : record,
    );

    expect(getSearchTrendInsight(records)).toBeNull();
  });
});
