"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatCompactPrice, formatPrice } from "@/lib/utils";

/* Charts read colours from the CSS custom properties so they follow the theme.
   Recharts needs concrete strings, not Tailwind classes, hence var() refs. */
const ACCENT = "var(--color-accent)";
const GRID = "var(--color-line)";
const AXIS = "var(--color-ink-3)";

const CATEGORY_COLORS = [
  "var(--color-accent)",
  "oklch(0.6 0.13 250)",
  "oklch(0.62 0.14 320)",
  "oklch(0.66 0.14 60)",
  "oklch(0.6 0.13 150)",
  "oklch(0.58 0.15 20)",
  "oklch(0.62 0.11 210)",
  "oklch(0.55 0.12 290)",
];

function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: {
  active?: boolean;
  payload?: { value: number; name: string; payload: Record<string, unknown> }[];
  label?: string;
  valueFormatter: (n: number) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-surface border-line rounded-lg border px-3 py-2 shadow-lift">
      {label && <p className="text-ink-3 mb-1 text-[0.6875rem]">{label}</p>}
      {payload.map((entry) => (
        <p key={entry.name} className="tabular text-xs font-medium">
          {valueFormatter(entry.value)}
        </p>
      ))}
    </div>
  );
}

export function RevenueChart({
  data,
}: {
  data: { date: string; revenue: number; orders: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
        <defs>
          <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={ACCENT} stopOpacity={0.28} />
            <stop offset="100%" stopColor={ACCENT} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" vertical={false} />
        <XAxis
          dataKey="date"
          tick={{ fontSize: 10, fill: AXIS }}
          tickLine={false}
          axisLine={{ stroke: GRID }}
          interval="preserveStartEnd"
          minTickGap={28}
          tickFormatter={(v: string) => v.slice(8) + "/" + v.slice(5, 7)}
        />
        <YAxis
          tick={{ fontSize: 10, fill: AXIS }}
          tickLine={false}
          axisLine={false}
          width={54}
          tickFormatter={(v: number) => formatCompactPrice(v)}
        />
        <Tooltip
          content={<ChartTooltip valueFormatter={formatPrice} />}
          cursor={{ stroke: GRID, strokeWidth: 1 }}
        />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke={ACCENT}
          strokeWidth={2}
          fill="url(#revenueFill)"
          dot={false}
          activeDot={{ r: 3.5, strokeWidth: 0 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CategoryChart({ data }: { data: { category: string; revenue: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={GRID} strokeDasharray="3 3" horizontal={false} />
        <XAxis
          type="number"
          tick={{ fontSize: 10, fill: AXIS }}
          tickLine={false}
          axisLine={false}
          tickFormatter={(v: number) => formatCompactPrice(v)}
        />
        <YAxis
          type="category"
          dataKey="category"
          tick={{ fontSize: 11, fill: AXIS }}
          tickLine={false}
          axisLine={false}
          width={104}
        />
        <Tooltip
          content={<ChartTooltip valueFormatter={formatPrice} />}
          cursor={{ fill: "var(--color-surface-2)" }}
        />
        <Bar dataKey="revenue" radius={[0, 4, 4, 0]} barSize={16}>
          {data.map((_, i) => (
            <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
