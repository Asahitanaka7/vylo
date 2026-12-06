import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { compact } from "@/lib/vlyo/format";

export const tooltipStyle = { background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, fontSize: 12, color: "var(--foreground)" };
export const CHART_COLORS = ["var(--chart-4)", "var(--chart-5)", "var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--brand-4)"];

export interface Series { key: string; label: string; color?: string }
const axis = { stroke: "var(--muted-foreground)", fontSize: 11, tickLine: false, axisLine: false } as const;

export function TrendChart<D extends object>({ data, x, series, height = 280, format = compact, kind = "area", stacked = false }: {
  data: D[]; x: keyof D & string; series: Series[]; height?: number; format?: (n: number) => string; kind?: "area" | "line"; stacked?: boolean;
}) {
  const uid = series.map((s) => s.key).join("-");
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        {kind === "line" ? (
          <LineChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey={x} {...axis} minTickGap={24} />
            <YAxis {...axis} width={48} tickFormatter={(v: number) => format(v)} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => format(v)} />
            {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
            {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2} dot={false} />)}
          </LineChart>
        ) : (
          <AreaChart data={data} margin={{ left: 0, right: 8, top: 8 }}>
            <defs>
              {series.map((s, i) => (
                <linearGradient key={s.key} id={`g-${uid}-${s.key}`} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0.45} />
                  <stop offset="1" stopColor={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            <CartesianGrid stroke="var(--border)" vertical={false} />
            <XAxis dataKey={x} {...axis} minTickGap={24} />
            <YAxis {...axis} width={48} tickFormatter={(v: number) => format(v)} />
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => format(v)} />
            {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
            {series.map((s, i) => (
              <Area key={s.key} type="monotone" dataKey={s.key} name={s.label} {...(stacked ? { stackId: "1" } : {})} stroke={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} fill={`url(#g-${uid}-${s.key})`} strokeWidth={2} />
            ))}
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

export function BarsChart<D extends object>({ data, x, series, height = 260, format = compact, stacked = false, horizontal = false }: {
  data: D[]; x: keyof D & string; series: Series[]; height?: number; format?: (n: number) => string; stacked?: boolean; horizontal?: boolean;
}) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout={horizontal ? "vertical" : "horizontal"} margin={{ left: horizontal ? 12 : 0, right: 8, top: 8 }}>
          <CartesianGrid stroke="var(--border)" vertical={horizontal} horizontal={!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" {...axis} tickFormatter={(v: number) => format(v)} />
              <YAxis type="category" dataKey={x} {...axis} width={96} />
            </>
          ) : (
            <>
              <XAxis dataKey={x} {...axis} minTickGap={12} />
              <YAxis {...axis} width={48} tickFormatter={(v: number) => format(v)} />
            </>
          )}
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "color-mix(in oklab, var(--foreground) 5%, transparent)" }} formatter={(v: number) => format(v)} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
          {series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} {...(stacked ? { stackId: "1" } : {})} fill={s.color ?? CHART_COLORS[i % CHART_COLORS.length]} radius={stacked ? 0 : 6} maxBarSize={36} />)}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DonutChart({ data, height = 200, format = (n: number) => String(n) }: { data: { name: string; value: number; color?: string }[]; height?: number; format?: (n: number) => string }) {
  const total = data.reduce((s, d) => s + d.value, 0) || 1;
  return (
    <div>
      <div style={{ height }} className="w-full">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="88%" paddingAngle={3} stroke="none">
              {data.map((d, i) => <Cell key={d.name} fill={d.color ?? CHART_COLORS[i % CHART_COLORS.length]} />)}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => format(v)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {data.map((d, i) => (
          <li key={d.name} className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: d.color ?? CHART_COLORS[i % CHART_COLORS.length] }} />
            <span className="truncate">{d.name}</span>
            <span className="ml-auto tabular-nums text-muted-foreground">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
