"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Boxes,
  CircleDollarSign,
  LayoutDashboard,
  LoaderCircle,
  RefreshCw,
  Server,
} from "lucide-react";
import DataQualityPanel from "@/components/dashboard/DataQualityPanel";
import LatestLatencyChart from "@/components/dashboard/LatestLatencyChart";
import MetricCard from "@/components/dashboard/MetricCard";
import SearchTrendInsightPanel from "@/components/dashboard/SearchTrendInsightPanel";
import ServiceHealthTable from "@/components/dashboard/ServiceHealthTable";
import {
  formatCompactNumber,
  formatCurrency,
  formatDateRange,
  formatPercent,
  formatServiceName,
} from "@/lib/formatters";
import type { ServiceName } from "@/lib/usage-data";
import type { UsageApiResponse } from "@/types/usage-api";

type ServiceFilter = ServiceName | "all";
type DateRange = { start: string; end: string };

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDateRange(value: unknown): boolean {
  return isObject(value) && typeof value.start === "string" && typeof value.end === "string";
}

function isSearchTrendInsight(value: unknown): boolean {
  if (value === null) return true;
  if (!isObject(value) || value.kind !== "search-degradation" || value.service !== "search") {
    return false;
  }
  return [value.previousWeek, value.recentWeek].every(
    (window) =>
      isObject(window) &&
      typeof window.startDate === "string" &&
      typeof window.endDate === "string" &&
      typeof window.errorRatePercent === "number" &&
      typeof window.latencyDate === "string" &&
      typeof window.p95Ms === "number",
  );
}

function isUsageApiResponse(value: unknown): value is UsageApiResponse {
  if (!isObject(value) || !isObject(value.summary)) return false;
  return (
    Array.isArray(value.data) &&
    Array.isArray(value.quarantinedRecords) &&
    Array.isArray(value.services) &&
    Array.isArray(value.serviceSummaries) &&
    Array.isArray(value.dataQuality) &&
    (value.dateRange === null || isDateRange(value.dateRange)) &&
    (value.availableDateRange === null || isDateRange(value.availableDateRange)) &&
    isSearchTrendInsight(value.insight) &&
    typeof value.summary.totalRequests === "number" &&
    typeof value.summary.totalErrors === "number" &&
    (typeof value.summary.errorRatePercent === "number" ||
      value.summary.errorRatePercent === null) &&
    typeof value.summary.validatedCostUsd === "number" &&
    typeof value.summary.excludedCostRecords === "number"
  );
}

function getApiErrorMessage(value: unknown): string | null {
  if (!isObject(value) || !isObject(value.error) || typeof value.error.message !== "string") {
    return null;
  }
  return value.error.message;
}

function LoadingState() {
  return (
    <div className="space-y-6" aria-label="Loading service usage dashboard">
      <div className="grid gap-4 md:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-36 animate-pulse rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
        <div className="h-96 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export default function UsageDashboard() {
  const [selectedService, setSelectedService] = useState<ServiceFilter>("all");
  const [appliedDateRange, setAppliedDateRange] = useState<DateRange | null>(null);
  const [draftDateRange, setDraftDateRange] = useState<DateRange | null>(null);
  const [dateRangeError, setDateRangeError] = useState<string | null>(null);
  const [dashboardData, setDashboardData] = useState<UsageApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDashboard() {
      setIsLoading(true);
      setError(null);

      const params = new URLSearchParams();
      if (selectedService !== "all") params.set("service", selectedService);
      if (appliedDateRange) {
        params.set("startDate", appliedDateRange.start);
        params.set("endDate", appliedDateRange.end);
      }
      const query = params.size > 0 ? `?${params.toString()}` : "";
      try {
        const response = await fetch(`/api/usage${query}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const payload: unknown = await response.json();

        if (!response.ok) {
          throw new Error(getApiErrorMessage(payload) ?? "Unable to load service usage.");
        }
        if (!isUsageApiResponse(payload)) {
          throw new Error("The API returned an unexpected response.");
        }
        setDashboardData(payload);
        setDraftDateRange((current) => current ?? payload.availableDateRange);
      } catch (requestError) {
        if (controller.signal.aborted) return;
        setError(
          requestError instanceof Error ? requestError.message : "Unable to load service usage.",
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadDashboard();
    return () => controller.abort();
  }, [selectedService, appliedDateRange, retryToken]);

  const range = dashboardData?.dateRange
    ? formatDateRange(dashboardData.dateRange.start, dashboardData.dateRange.end)
    : "30-day coverage";
  const excludedCostDescription = dashboardData?.summary.excludedCostRecords
    ? `${dashboardData.summary.excludedCostRecords} cost record held for review`
    : "Validated cost records";

  return (
    <div className="min-h-screen bg-[#f4f6fa] text-slate-900">
      <div className="mx-auto flex min-h-screen max-w-[1680px]">
        <aside className="hidden w-60 shrink-0 flex-col bg-[#101b31] px-5 py-7 text-white lg:flex">
          <a
            href="#overview"
            className="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300"
          >
            <span className="flex size-10 items-center justify-center rounded-xl bg-blue-500 text-white">
              <Activity size={21} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <span>
              <span className="block text-sm font-semibold tracking-wide">SERVICE OPS</span>
              <span className="mt-0.5 block text-[10px] tracking-[0.18em] text-slate-400">
                USAGE MONITOR
              </span>
            </span>
          </a>

          <nav aria-label="Dashboard sections" className="mt-12 space-y-2">
            <a
              href="#overview"
              aria-current="page"
              className="flex items-center gap-3 rounded-xl bg-white/10 px-3 py-3 text-sm font-medium text-white"
            >
              <LayoutDashboard size={18} aria-hidden="true" /> Overview
            </a>
            <a
              href="#service-health"
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
            >
              <Server size={18} aria-hidden="true" /> Services
            </a>
            <a
              href="#data-quality"
              className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
            >
              <Boxes size={18} aria-hidden="true" /> Data quality
            </a>
          </nav>

          <div className="mt-auto rounded-xl border border-white/10 bg-white/5 p-4">
            <p className="text-xs font-medium text-slate-300">Daily operations view</p>
            <p className="mt-2 text-xs leading-5 text-slate-400">
              A concise view of reliability, latency, and validated spend.
            </p>
          </div>
        </aside>

        <main id="overview" className="min-w-0 flex-1 px-4 py-6 sm:px-7 sm:py-8 lg:px-10 lg:py-10">
          <div className="mx-auto max-w-7xl space-y-6">
            <header className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">
                  Operations overview
                </p>
                <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
                  Service usage
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Health, reliability, and operating cost for {range}.
                </p>
              </div>

              <div className="w-full md:w-64">
                <label
                  htmlFor="service-filter"
                  className="mb-2 block text-xs font-semibold text-slate-600"
                >
                  Filter by service
                </label>
                <select
                  id="service-filter"
                  value={selectedService}
                  onChange={(event) => {
                    const value = event.target.value;
                    const service = dashboardData?.services.find((item) => item === value);
                    setSelectedService(service ?? "all");
                  }}
                  disabled={!dashboardData}
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:cursor-wait disabled:bg-slate-100"
                >
                  <option value="all">All services</option>
                  {dashboardData?.services.map((service) => (
                    <option key={service} value={service}>
                      {formatServiceName(service)}
                    </option>
                  ))}
                </select>
              </div>
            </header>

            <section
              aria-label="Dashboard filters"
              className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:justify-between"
            >
              <div>
                <p className="mb-2 text-xs font-semibold text-slate-600">Date range</p>
                <div className="flex flex-wrap items-end gap-3">
                  <label className="block text-xs text-slate-500">
                    From
                    <input
                      type="date"
                      aria-label="Start date"
                      value={draftDateRange?.start ?? ""}
                      min={dashboardData?.availableDateRange?.start}
                      max={dashboardData?.availableDateRange?.end}
                      onChange={(event) =>
                        setDraftDateRange((current) => ({
                          start: event.target.value,
                          end: current?.end ?? event.target.value,
                        }))
                      }
                      disabled={!dashboardData?.availableDateRange}
                      className="mt-1 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                    />
                  </label>
                  <label className="block text-xs text-slate-500">
                    To
                    <input
                      type="date"
                      aria-label="End date"
                      value={draftDateRange?.end ?? ""}
                      min={dashboardData?.availableDateRange?.start}
                      max={dashboardData?.availableDateRange?.end}
                      onChange={(event) =>
                        setDraftDateRange((current) => ({
                          start: current?.start ?? event.target.value,
                          end: event.target.value,
                        }))
                      }
                      disabled={!dashboardData?.availableDateRange}
                      className="mt-1 block h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100 disabled:bg-slate-100"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={!draftDateRange || !dashboardData || isLoading}
                    onClick={() => {
                      if (!draftDateRange?.start || !draftDateRange.end) {
                        setDateRangeError("Choose both a start date and an end date.");
                        return;
                      }
                      if (draftDateRange.start > draftDateRange.end) {
                        setDateRangeError("The start date must be on or before the end date.");
                        return;
                      }
                      setDateRangeError(null);
                      setAppliedDateRange(draftDateRange);
                    }}
                    className="h-10 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    Apply range
                  </button>
                  <button
                    type="button"
                    disabled={!dashboardData || isLoading || !appliedDateRange}
                    onClick={() => {
                      setDateRangeError(null);
                      setAppliedDateRange(null);
                      setDraftDateRange(dashboardData?.availableDateRange ?? null);
                    }}
                    className="h-10 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 disabled:cursor-not-allowed disabled:text-slate-400"
                  >
                    Reset
                  </button>
                </div>
                {dateRangeError && (
                  <p className="mt-2 text-xs text-red-700" role="alert">
                    {dateRangeError}
                  </p>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Search insight always uses the full available dataset.
              </p>
              {isLoading && dashboardData && (
                <p
                  className="flex items-center gap-2 text-xs font-medium text-blue-700"
                  role="status"
                >
                  <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
                  Updating dashboard…
                </p>
              )}
              {error && dashboardData && (
                <div className="flex items-center gap-3 text-xs text-red-700" role="alert">
                  <span>Couldn&apos;t update the dashboard: {error}</span>
                  <button
                    type="button"
                    onClick={() => setRetryToken((current) => current + 1)}
                    className="inline-flex items-center gap-1 rounded-md border border-red-300 bg-white px-2 py-1 font-semibold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <RefreshCw size={12} aria-hidden="true" /> Retry
                  </button>
                </div>
              )}
            </section>

            {isLoading && !dashboardData ? (
              <LoadingState />
            ) : error && !dashboardData ? (
              <section
                role="alert"
                className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-900"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <div className="flex-1">
                    <h2 className="font-semibold">Dashboard data could not be loaded</h2>
                    <p className="mt-1 text-sm text-red-800">{error}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRetryToken((current) => current + 1)}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-medium text-red-900 transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
                  >
                    <RefreshCw size={15} aria-hidden="true" /> Retry
                  </button>
                </div>
              </section>
            ) : dashboardData ? (
              <>
                <SearchTrendInsightPanel insight={dashboardData.insight} />
                {dashboardData.data.length === 0 ? (
                  <section className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
                    <p className="font-semibold text-slate-900">No usage records found</p>
                    <p className="mt-2 text-sm text-slate-500">
                      Try selecting a different service.
                    </p>
                  </section>
                ) : (
                  <>
                    <section aria-label="Usage summary" className="grid gap-4 md:grid-cols-3">
                      <MetricCard
                        label="Total requests"
                        value={formatCompactNumber(dashboardData.summary.totalRequests)}
                        description={`${dashboardData.data.length} validated daily records`}
                        icon={Activity}
                        iconColor="bg-blue-50 text-blue-700"
                      />
                      <MetricCard
                        label="Weighted error rate"
                        value={formatPercent(dashboardData.summary.errorRatePercent)}
                        description={`${formatCompactNumber(dashboardData.summary.totalErrors)} errors across the selected records`}
                        icon={AlertTriangle}
                        iconColor="bg-rose-50 text-rose-700"
                      />
                      <MetricCard
                        label="Validated cost"
                        value={formatCurrency(dashboardData.summary.validatedCostUsd)}
                        description={excludedCostDescription}
                        icon={CircleDollarSign}
                        iconColor="bg-emerald-50 text-emerald-700"
                      />
                    </section>

                    <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
                      <LatestLatencyChart summaries={dashboardData.serviceSummaries} />
                      <DataQualityPanel issues={dashboardData.dataQuality} />
                    </div>

                    <ServiceHealthTable summaries={dashboardData.serviceSummaries} />
                  </>
                )}
              </>
            ) : null}

            <footer className="flex flex-col gap-1 border-t border-slate-200 pt-4 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
              <span>Service usage dashboard</span>
              <span>Latency values show the latest daily p95 observation.</span>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
