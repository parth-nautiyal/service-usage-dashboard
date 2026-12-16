import type { LucideIcon } from "lucide-react";

type MetricCardProps = {
  label: string;
  value: string;
  description: string;
  icon: LucideIcon;
  iconColor: string;
};

export default function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  iconColor,
}: MetricCardProps) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-200/40 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
            {value}
          </p>
        </div>
        <span className={`flex size-11 items-center justify-center rounded-xl ${iconColor}`}>
          <Icon size={21} strokeWidth={1.8} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-4 text-xs text-slate-500">{description}</p>
    </article>
  );
}
