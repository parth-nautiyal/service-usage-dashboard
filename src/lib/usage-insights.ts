import type { UsageRecord } from "@/lib/usage-data";
import { summarizeUsage } from "@/lib/usage-metrics";

export type SearchTrendWindow = {
  startDate: string;
  endDate: string;
  errorRatePercent: number;
  latencyDate: string;
  p95Ms: number;
};

export type SearchTrendInsight = {
  kind: "search-degradation";
  service: "search";
  previousWeek: SearchTrendWindow;
  recentWeek: SearchTrendWindow;
};

function shiftDate(date: string, offset: number): string {
  const value = new Date(`${date}T00:00:00.000Z`);
  value.setUTCDate(value.getUTCDate() + offset);
  return value.toISOString().slice(0, 10);
}

function hasFullCoverage(records: UsageRecord[], start: string, end: string): boolean {
  const dates = new Set(records.map(({ date }) => date));
  for (let offset = 0; offset < 7; offset += 1) {
    if (!dates.has(shiftDate(start, offset))) return false;
  }
  return shiftDate(start, 6) === end;
}

/** Finds a clear two-week Search regression without averaging daily p95 observations. */
export function getSearchTrendInsight(records: UsageRecord[]): SearchTrendInsight | null {
  const searchRecords = records.filter(({ service }) => service === "search");
  if (searchRecords.length === 0) return null;

  const latestDate = searchRecords.reduce(
    (latest, record) => (record.date > latest ? record.date : latest),
    searchRecords[0].date,
  );
  const previousEnd = shiftDate(latestDate, -7);
  const previousStart = shiftDate(latestDate, -13);
  const recentStart = shiftDate(latestDate, -6);
  const previousRecords = searchRecords.filter(
    ({ date }) => date >= previousStart && date <= previousEnd,
  );
  const recentRecords = searchRecords.filter(
    ({ date }) => date >= recentStart && date <= latestDate,
  );

  if (
    !hasFullCoverage(previousRecords, previousStart, previousEnd) ||
    !hasFullCoverage(recentRecords, recentStart, latestDate)
  ) {
    return null;
  }

  const previousRate = summarizeUsage(previousRecords).errorRatePercent;
  const recentRate = summarizeUsage(recentRecords).errorRatePercent;
  const previousLatency = searchRecords.filter(({ date }) => date === previousEnd);
  const recentLatency = searchRecords.filter(({ date }) => date === latestDate);
  if (
    previousRate === null ||
    recentRate === null ||
    recentRate <= previousRate ||
    previousLatency.length !== 1 ||
    recentLatency.length !== 1
  ) {
    return null;
  }

  const previousObservation = previousLatency[0];
  const recentObservation = recentLatency[0];
  if (
    previousObservation.p95Ms === null ||
    recentObservation.p95Ms === null ||
    previousObservation.region !== recentObservation.region ||
    recentObservation.p95Ms <= previousObservation.p95Ms
  ) {
    return null;
  }

  return {
    kind: "search-degradation",
    service: "search",
    previousWeek: {
      startDate: previousStart,
      endDate: previousEnd,
      errorRatePercent: previousRate,
      latencyDate: previousObservation.date,
      p95Ms: previousObservation.p95Ms,
    },
    recentWeek: {
      startDate: recentStart,
      endDate: latestDate,
      errorRatePercent: recentRate,
      latencyDate: recentObservation.date,
      p95Ms: recentObservation.p95Ms,
    },
  };
}
