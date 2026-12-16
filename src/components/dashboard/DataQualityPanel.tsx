import { CircleAlert, CircleCheck } from "lucide-react";
import type { DataQualityIssue } from "@/lib/usage-data";

type DataQualityPanelProps = {
  issues: DataQualityIssue[];
};

const qualityRows: { codes: readonly DataQualityIssue["code"][]; label: string }[] = [
  { codes: ["duplicate-record"], label: "Exact duplicate removed" },
  { codes: ["ambiguous-service-label", "conflicting-records"], label: "Conflicting row held out" },
  { codes: ["missing-latency"], label: "Latency values unavailable" },
  { codes: ["negative-cost"], label: "Cost entries flagged" },
  { codes: ["missing-service-day"], label: "Service-day gaps" },
] as const;

export default function DataQualityPanel({ issues }: DataQualityPanelProps) {
  const flaggedRows = qualityRows
    .map(({ codes, label }) => ({
      label,
      count: issues.filter((issue) => codes.includes(issue.code)).length,
    }))
    .filter(({ count }) => count > 0);

  return (
    <section
      id="data-quality"
      aria-labelledby="data-quality-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          {flaggedRows.length > 0 ? (
            <CircleAlert size={18} aria-hidden="true" />
          ) : (
            <CircleCheck size={18} aria-hidden="true" />
          )}
        </span>
        <div>
          <h2 id="data-quality-heading" className="text-base font-semibold text-slate-950">
            Data quality
          </h2>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            Notes cover the full dataset, even when a service filter is selected.
          </p>
        </div>
      </div>

      {flaggedRows.length === 0 ? (
        <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          No data-quality issues detected.
        </p>
      ) : (
        <ul className="mt-5 divide-y divide-slate-100">
          {flaggedRows.map(({ label, count }) => (
            <li
              key={label}
              className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
            >
              <span className="text-sm text-slate-600">{label}</span>
              <span className="min-w-7 rounded-full bg-amber-50 px-2 py-1 text-center text-xs font-semibold tabular-nums text-amber-800">
                {count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
