import sourceData from "@/data/service-usage.json";

export const SERVICES = [
  "auth-api",
  "payments-api",
  "search",
  "notifications",
  "reports",
  "media-resize",
  "web-gateway",
  "ledger",
] as const;

export type ServiceName = (typeof SERVICES)[number];

export type UsageRecord = {
  date: string;
  service: ServiceName;
  sourceService: string;
  region: string;
  requests: number;
  errors: number;
  p95Ms: number | null;
  costUsd: number;
  costStatus: "valid" | "needs-review";
};

export type DataQualityIssue = {
  code:
    | "invalid-dataset"
    | "invalid-record"
    | "duplicate-record"
    | "service-name-normalized"
    | "ambiguous-service-label"
    | "conflicting-records"
    | "missing-latency"
    | "negative-cost"
    | "missing-service-day";
  row?: number;
  date?: string;
  service?: ServiceName;
  sourceService?: string;
  costUsd?: number;
  message?: string;
};

export type UsageData = {
  /** Valid, de-duplicated rows safe for service-level comparisons. */
  records: UsageRecord[];
  /** Conflicting rows withheld from service-level metrics for review. */
  quarantinedRecords: UsageRecord[];
  issues: DataQualityIssue[];
  dateRange: { start: string; end: string } | null;
};

type ParsedRecord = { row: number; record: UsageRecord; duplicateKey: string };
type ParseResult = { parsed: ParsedRecord } | { issue: DataQualityIssue };

const SERVICE_SET = new Set<string>(SERVICES);

function isServiceName(value: string): value is ServiceName {
  return SERVICE_SET.has(value);
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

function isCount(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function parseRecord(value: unknown, row: number): ParseResult {
  if (!isObject(value)) {
    return { issue: { code: "invalid-record", row, message: "Expected an object." } };
  }

  if (!isIsoDate(value.date)) {
    return {
      issue: { code: "invalid-record", row, message: "date must be a real YYYY-MM-DD date." },
    };
  }
  const date = value.date;
  const sourceService = typeof value.service === "string" ? value.service.trim() : "";
  const region = typeof value.region === "string" ? value.region.trim() : "";
  const service = sourceService.toLowerCase();
  const requests = value.requests;
  const errors = value.errors;
  const p95Ms = value.p95_ms;
  const costUsd = value.cost_usd;

  if (!sourceService || !isServiceName(service)) {
    return {
      issue: {
        code: "invalid-record",
        row,
        message: `Unknown or empty service: ${sourceService}.`,
      },
    };
  }
  if (!region) {
    return {
      issue: { code: "invalid-record", row, message: "region must be a non-empty string." },
    };
  }
  if (!isCount(requests)) {
    return {
      issue: {
        code: "invalid-record",
        row,
        message: "requests must be a non-negative safe integer.",
      },
    };
  }
  if (!isCount(errors) || errors > requests) {
    return {
      issue: { code: "invalid-record", row, message: "errors must be between zero and requests." },
    };
  }
  if (p95Ms !== null && (typeof p95Ms !== "number" || !Number.isFinite(p95Ms) || p95Ms < 0)) {
    return {
      issue: {
        code: "invalid-record",
        row,
        message: "p95_ms must be null or a finite non-negative number.",
      },
    };
  }
  if (typeof costUsd !== "number" || !Number.isFinite(costUsd)) {
    return { issue: { code: "invalid-record", row, message: "cost_usd must be a finite number." } };
  }

  const record: UsageRecord = {
    date,
    service,
    sourceService,
    region,
    requests,
    errors,
    p95Ms,
    costUsd,
    costStatus: costUsd < 0 ? "needs-review" : "valid",
  };

  return {
    parsed: {
      row,
      record,
      // Fixed field order makes duplicate detection independent of JSON key order.
      duplicateKey: JSON.stringify([date, sourceService, region, requests, errors, p95Ms, costUsd]),
    },
  };
}

function daysBetween(start: string, end: string): string[] {
  const days: string[] = [];
  const current = new Date(`${start}T00:00:00.000Z`);
  const last = new Date(`${end}T00:00:00.000Z`);
  while (current <= last) {
    days.push(current.toISOString().slice(0, 10));
    current.setUTCDate(current.getUTCDate() + 1);
  }
  return days;
}

/** Validate and normalize source JSON while reporting any excluded or incomplete data. */
export function normalizeUsageData(input: unknown): UsageData {
  if (!Array.isArray(input)) {
    return {
      records: [],
      quarantinedRecords: [],
      issues: [{ code: "invalid-dataset", message: "Expected the dataset to be an array." }],
      dateRange: null,
    };
  }

  const issues: DataQualityIssue[] = [];
  const parsedRecords: ParsedRecord[] = [];
  const seen = new Set<string>();

  input.forEach((value: unknown, index: number) => {
    const result = parseRecord(value, index + 1);
    if ("issue" in result) {
      issues.push(result.issue);
      return;
    }

    const { parsed } = result;
    if (seen.has(parsed.duplicateKey)) {
      issues.push({
        code: "duplicate-record",
        row: parsed.row,
        date: parsed.record.date,
        service: parsed.record.service,
      });
      return;
    }
    seen.add(parsed.duplicateKey);
    parsedRecords.push(parsed);
  });

  const groups = new Map<string, ParsedRecord[]>();
  for (const parsed of parsedRecords) {
    const { date, service, region } = parsed.record;
    const key = JSON.stringify([date, service, region]);
    groups.set(key, [...(groups.get(key) ?? []), parsed]);
  }

  const accepted: ParsedRecord[] = [];
  const quarantinedRecords: UsageRecord[] = [];
  for (const group of groups.values()) {
    if (group.length === 1) {
      accepted.push(group[0]);
      continue;
    }

    const canonical = group.filter(({ record }) => record.sourceService === record.service);
    if (canonical.length === 1) {
      accepted.push(canonical[0]);
      for (const conflict of group) {
        if (conflict === canonical[0]) continue;
        quarantinedRecords.push(conflict.record);
        issues.push({
          code: "ambiguous-service-label",
          row: conflict.row,
          date: conflict.record.date,
          service: conflict.record.service,
          sourceService: conflict.record.sourceService,
        });
      }
    } else {
      for (const conflict of group) {
        quarantinedRecords.push(conflict.record);
        issues.push({
          code: "conflicting-records",
          row: conflict.row,
          date: conflict.record.date,
          service: conflict.record.service,
          sourceService: conflict.record.sourceService,
        });
      }
    }
  }

  const records = accepted
    .map(({ record }) => record)
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.service.localeCompare(b.service) ||
        a.region.localeCompare(b.region),
    );
  quarantinedRecords.sort(
    (a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service),
  );

  for (const { row, record } of accepted) {
    if (record.sourceService !== record.service) {
      issues.push({
        code: "service-name-normalized",
        row,
        date: record.date,
        service: record.service,
        sourceService: record.sourceService,
      });
    }
    if (record.p95Ms === null) {
      issues.push({ code: "missing-latency", row, date: record.date, service: record.service });
    }
    if (record.costStatus === "needs-review") {
      issues.push({
        code: "negative-cost",
        row,
        date: record.date,
        service: record.service,
        costUsd: record.costUsd,
      });
    }
  }

  const dates = parsedRecords.map(({ record }) => record.date).sort();
  const dateRange = dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null;
  if (dateRange) {
    const coverage = new Set(records.map(({ date, service }) => `${date}:${service}`));
    for (const date of daysBetween(dateRange.start, dateRange.end)) {
      for (const service of SERVICES) {
        if (!coverage.has(`${date}:${service}`)) {
          issues.push({ code: "missing-service-day", date, service });
        }
      }
    }
  }

  return { records, quarantinedRecords, issues, dateRange };
}

export const USAGE_DATA = normalizeUsageData(sourceData);
