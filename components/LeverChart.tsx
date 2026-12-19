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

interface LeverChartProps {
  byLever: {
    downgrade: number;
    routing: number;
    caching: number;
    batch: number;
    meterlineCommitted: number;
  };
}

const LEVER_COLORS = [
  "#10b981", // Downgrade - emerald
  "#38bdf8", // Routing - sky
  "#a78bfa", // Caching - violet
  "#f59e0b", // Batch - amber
  "#2dd4bf", // Meterline 20% - teal
];

export default function LeverChart({ byLever }: LeverChartProps) {
  const data = [
    { name: "Downgrade", savings: byLever.downgrade },
    { name: "Routing", savings: byLever.routing },
    { name: "Caching", savings: byLever.caching },
    { name: "Batch API", savings: byLever.batch },
    { name: "Meterline 20%", savings: byLever.meterlineCommitted },
  ];

  const hasAnySavings = data.some((d) => d.savings > 0);

  if (!hasAnySavings) {
    return (
      <div className="flex h-56 items-center justify-center rounded-xl border border-slate-800 bg-slate-950/60 p-6 text-center text-sm text-slate-400">
        No significant lever savings detected — your current setup is already
        close to optimal.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 12, right: 16, left: 8, bottom: 8 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
          <XAxis
            dataKey="name"
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
            axisLine={{ stroke: "#334155" }}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={12}
            tickLine={false}
            axisLine={false}
            tickFormatter={(val: number) =>
              val >= 1000 ? `$${(val / 1000).toFixed(1)}k` : `$${val}`
            }
          />
          <Tooltip
            cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            contentStyle={{
              backgroundColor: "#0f172a",
              borderColor: "#334155",
              borderRadius: "12px",
              color: "#f8fafc",
              fontSize: "13px",
            }}
            formatter={(value) => [
              `$${Number(value ?? 0).toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}/mo`,
              "Monthly Savings",
            ]}
          />
          <Bar dataKey="savings" radius={[8, 8, 0, 0]} maxBarSize={56}>
            {data.map((entry, idx) => (
              <Cell
                key={entry.name}
                fill={LEVER_COLORS[idx % LEVER_COLORS.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}