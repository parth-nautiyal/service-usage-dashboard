"use client";

import { useState } from "react";
import type { ServiceSummary } from "@/types/usage-api";
import { formatCurrency, formatNumber, formatPercent, formatServiceName } from "@/lib/formatters";

type ServiceHealthTableProps = {
  summaries: ServiceSummary[];
};

export default function ServiceHealthTable({ summaries }: ServiceHealthTableProps) {
  const [search, setSearch] = useState("");
  const normalizedSearch = search.trim().toLowerCase();
  const sortedSummaries = [...summaries]
    .filter((summary) =>
      formatServiceName(summary.service).toLowerCase().includes(normalizedSearch),
    )
    .sort((a, b) => b.totalRequests - a.totalRequests);

  return (
    <section
      id="service-health"
      aria-labelledby="service-health-heading"
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-200/40"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-5 sm:px-6">
        <div>
          <h2 id="service-health-heading" className="text-base font-semibold text-slate-950">
            Service health
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Compare traffic, reliability, latest latency, and validated spend.
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:items-end">
          <label htmlFor="service-search" className="text-xs font-medium text-slate-500">
            Search services
          </label>
          <input
            id="service-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by name"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-100 sm:w-56"
          />
          <span className="text-xs font-medium text-slate-400">Sorted by request volume</span>
        </div>
      </div>

      {sortedSummaries.length === 0 ? (
        <div className="border-t border-slate-100 px-6 py-12 text-center text-sm text-slate-500">
          {normalizedSearch
            ? "No services match your search."
            : "No services match this selection."}
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Service request, error, latest latency, and cost summary
            </caption>
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-6 py-3.5">
                  Service
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Requests
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Errors
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Error rate
                </th>
                <th scope="col" className="px-4 py-3.5 text-right">
                  Latest p95
                </th>
                <th scope="col" className="px-6 py-3.5 text-right">
                  Validated cost
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sortedSummaries.map((summary) => (
                <tr key={summary.service} className="transition-colors hover:bg-slate-50/80">
                  <th
                    scope="row"
                    className="whitespace-nowrap px-6 py-4 font-semibold text-slate-800"
                  >
                    {formatServiceName(summary.service)}
                  </th>
                  <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-slate-700">
                    {formatNumber(summary.totalRequests)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-slate-700">
                    {formatNumber(summary.totalErrors)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-slate-700">
                    {formatPercent(summary.errorRatePercent)}
                  </td>
                  <td
                    className="whitespace-nowrap px-4 py-4 text-right tabular-nums text-slate-700"
                    title={
                      summary.latestLatency
                        ? `${summary.latestLatency.date} · ${summary.latestLatency.region}`
                        : undefined
                    }
                  >
                    {summary.latestLatency?.p95Ms === null || !summary.latestLatency
                      ? "N/A"
                      : `${formatNumber(summary.latestLatency.p95Ms)} ms`}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right tabular-nums text-slate-700">
                    {formatCurrency(summary.validatedCostUsd)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
