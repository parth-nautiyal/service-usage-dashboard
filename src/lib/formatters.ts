import type { ServiceName } from "@/lib/usage-data";

const numberFormatter = new Intl.NumberFormat("en-US");
const compactNumberFormatter = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

export function formatCompactNumber(value: number): string {
  return compactNumberFormatter.format(value);
}

export function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

export function formatPercent(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(2)}%`;
}

export function formatServiceName(service: ServiceName): string {
  return service
    .split("-")
    .map((word) => (word === "api" ? "API" : `${word[0].toUpperCase()}${word.slice(1)}`))
    .join(" ");
}

export function formatDateRange(start: string, end: string): string {
  const startDate = new Date(`${start}T12:00:00.000Z`);
  const endDate = new Date(`${end}T12:00:00.000Z`);
  const formatter = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
  const yearFormatter = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "UTC" });
  const range = `${formatter.format(startDate)} – ${formatter.format(endDate)}`;
  const startYear = yearFormatter.format(startDate);
  const endYear = yearFormatter.format(endDate);
  return startYear === endYear ? `${range}, ${endYear}` : `${range}, ${startYear} – ${endYear}`;
}
