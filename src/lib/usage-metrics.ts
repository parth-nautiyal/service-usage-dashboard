import type { ServiceSummary, UsageSummary } from "@/types/usage-api";
import type { ServiceName, UsageRecord } from "@/lib/usage-data";

function errorRatePercent(errors: number, requests: number): number | null {
  return requests === 0 ? null : (errors / requests) * 100;
}

function validatedCostCents(records: UsageRecord[]): number {
  return records.reduce((cents, record) => {
    if (record.costStatus !== "valid") return cents;
    return cents + Math.round(record.costUsd * 100);
  }, 0);
}

export function summarizeUsage(records: UsageRecord[]): UsageSummary {
  const totalRequests = records.reduce((total, record) => total + record.requests, 0);
  const totalErrors = records.reduce((total, record) => total + record.errors, 0);
  const excludedCostRecords = records.filter((record) => record.costStatus !== "valid").length;

  return {
    totalRequests,
    totalErrors,
    errorRatePercent: errorRatePercent(totalErrors, totalRequests),
    validatedCostUsd: validatedCostCents(records) / 100,
    excludedCostRecords,
  };
}

export function summarizeByService(records: UsageRecord[]): ServiceSummary[] {
  const recordsByService = new Map<ServiceName, UsageRecord[]>();
  for (const record of records) {
    const group = recordsByService.get(record.service) ?? [];
    group.push(record);
    recordsByService.set(record.service, group);
  }

  return [...recordsByService.entries()]
    .sort(([serviceA], [serviceB]) => serviceA.localeCompare(serviceB))
    .map(([service, serviceRecords]) => {
      const latestRecord = serviceRecords.reduce((latest, record) =>
        record.date > latest.date || (record.date === latest.date && record.region > latest.region)
          ? record
          : latest,
      );

      return {
        service,
        ...summarizeUsage(serviceRecords),
        // p95 is an observed percentile. Keep the latest observation; never average daily p95s.
        latestLatency: {
          date: latestRecord.date,
          region: latestRecord.region,
          p95Ms: latestRecord.p95Ms,
        },
      };
    });
}
