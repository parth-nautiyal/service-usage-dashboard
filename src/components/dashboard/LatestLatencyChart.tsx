"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ServiceSummary } from "@/types/usage-api";
import { formatServiceName } from "@/lib/formatters";

type LatestLatencyChartProps = {
  summaries: ServiceSummary[];
};

export default function LatestLatencyChart({ summaries }: LatestLatencyChartProps) {
  const chartData = summaries
    .filter((summary) => summary.latestLatency?.p95Ms !== null && summary.latestLatency !== null)
    .map((summary) => ({
      service: summary.service,
      label: formatServiceName(summary.service),
      p95Ms: summary.latestLatency?.p95Ms ?? 0,
    }))
    .sort((a, b) => b.p95Ms - a.p95Ms);

  return (
    <section
      aria-labelledby="latency-heading"
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6"
    >
      <div className="mb-5">
        <h2 id="latency-heading" className="text-base font-semibold text-slate-950">
          Latest p95 latency
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Most recent daily measurement by service. Percentiles are shown as observed.
        </p>
      </div>
      {chartData.length === 0 ? (
        <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-sm text-slate-500">
          No latency measurements are available for this selection.
        </div>
      ) : (
        <div
          className="h-64 w-full"
          role="img"
          aria-label="Bar chart of latest p95 latency by service"
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              layout="vertical"
              margin={{ top: 4, right: 22, bottom: 4, left: 4 }}
              barCategoryGap={9}
            >
              <CartesianGrid stroke="#e8edf5" horizontal={false} />
              <XAxis
                type="number"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#64748b", fontSize: 11 }}
                tickFormatter={(value: number) => `${value} ms`}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={112}
                tickLine={false}
                axisLine={false}
                tick={{ fill: "#475569", fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: "#f8fafc" }}
                contentStyle={{
                  border: "1px solid #e2e8f0",
                  borderRadius: 12,
                  boxShadow: "0 8px 24px rgba(15, 23, 42, .08)",
                }}
                formatter={(value) => [
                  `${Number(value).toLocaleString("en-US")} ms`,
                  "p95 latency",
                ]}
              />
              <Bar dataKey="p95Ms" name="p95 latency" radius={[0, 6, 6, 0]} maxBarSize={22}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.service}
                    fill={entry.service === "search" ? "#d94841" : "#5576e8"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
      <p className="mt-3 text-xs text-slate-400">
        Latest reading shown per service; N/A values are omitted from this chart.
      </p>
    </section>
  );
}
