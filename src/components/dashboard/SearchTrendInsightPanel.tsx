import { ArrowUpRight, TrendingUp } from "lucide-react";
import { formatDateRange, formatNumber, formatPercent } from "@/lib/formatters";
import type { SearchTrendInsight } from "@/lib/usage-insights";

type SearchTrendInsightPanelProps = {
  insight: SearchTrendInsight | null;
};

export default function SearchTrendInsightPanel({ insight }: SearchTrendInsightPanelProps) {
  if (!insight) return null;

  return (
    <section
      aria-labelledby="search-insight-heading"
      className="rounded-2xl border border-amber-200 bg-amber-50 p-5 shadow-sm sm:p-6"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
          <TrendingUp size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-amber-800">
            Trend to review
          </p>
          <h2 id="search-insight-heading" className="mt-1 text-lg font-semibold text-slate-950">
            Search reliability and latency both worsened
          </h2>
          <p className="mt-1 text-sm text-slate-700">
            Compare the two complete weeks below. The latency values are the observed p95 values on
            each week&apos;s final day; daily p95 values are not averaged.
          </p>
        </div>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-200/80 bg-white/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            Weighted error rate ·{" "}
            {formatDateRange(insight.previousWeek.startDate, insight.previousWeek.endDate)}
          </p>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
            <span className="font-semibold tabular-nums">
              {formatPercent(insight.previousWeek.errorRatePercent)}
            </span>
            <ArrowUpRight size={15} className="text-rose-700" aria-hidden="true" />
            <span className="font-semibold tabular-nums">
              {formatPercent(insight.recentWeek.errorRatePercent)}
            </span>
            <span className="text-xs text-slate-500">recent week</span>
          </p>
        </div>
        <div className="rounded-xl border border-amber-200/80 bg-white/80 p-4">
          <p className="text-xs font-medium text-slate-500">Observed weekly endpoint p95 latency</p>
          <p className="mt-2 flex items-center gap-2 text-sm text-slate-700">
            <span className="font-semibold tabular-nums">
              {formatNumber(insight.previousWeek.p95Ms)} ms
            </span>
            <ArrowUpRight size={15} className="text-rose-700" aria-hidden="true" />
            <span className="font-semibold tabular-nums">
              {formatNumber(insight.recentWeek.p95Ms)} ms
            </span>
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {insight.previousWeek.latencyDate} → {insight.recentWeek.latencyDate}
          </p>
        </div>
      </div>
      <p className="mt-4 text-xs text-amber-950">
        Suggested action: check recent Search deployments and dependency health.
      </p>
    </section>
  );
}
