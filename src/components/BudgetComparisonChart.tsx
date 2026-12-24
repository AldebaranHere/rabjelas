import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CategoryBreakdown } from '../lib/core/types';
import { formatCompactRupiah, formatRupiah } from '../lib/format';

interface BudgetComparisonChartProps {
  byCategory: CategoryBreakdown[];
}

export function BudgetComparisonChart({
  byCategory,
}: BudgetComparisonChartProps) {
  if (byCategory.length === 0) {
    return null;
  }

  const chartData = byCategory.map((row) => ({
    kategori: row.kategori,
    Diajukan: row.totalDiajukan,
    'Batas Harga': row.totalPlafonSbm,
  }));

  return (
    <section
      aria-labelledby="chart-comparison-heading"
      className="glass-panel rounded-2xl p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h2
            id="chart-comparison-heading"
            className="text-base font-bold text-(--ink-primary)"
          >
            Anggaran Diajukan vs. Batas Harga per Kategori
          </h2>
          <p className="text-xs text-(--ink-secondary) mt-0.5">
            Pos Non-SBM dihitung setara nilai diajukan pada kolom plafon agar
            tidak memfabrikasi penghematan.
          </p>
        </div>
      </div>

      <div className="h-64 w-full min-w-0">
        <ResponsiveContainer
          width="100%"
          height="100%"
          minWidth={240}
          minHeight={220}
        >
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            barGap={4}
          >
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--chart-grid)"
              horizontal={false}
            />
            <XAxis
              type="number"
              tickFormatter={(value: number) => formatCompactRupiah(value)}
              tick={{
                fontSize: 11,
                fill: 'var(--chart-axis)',
                fontFamily: 'JetBrains Mono, monospace',
              }}
              axisLine={{ stroke: 'var(--chart-grid)' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="kategori"
              width={92}
              tick={{
                fontSize: 12,
                fill: 'var(--chart-label)',
                fontWeight: 600,
              }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => formatRupiah(Number(value ?? 0))}
              contentStyle={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--ink-primary)',
                borderRadius: '0.75rem',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
              }}
              itemStyle={{ color: 'var(--ink-primary)' }}
              labelStyle={{ color: 'var(--ink-secondary)', fontWeight: 700 }}
            />
            <Legend
              wrapperStyle={{
                fontSize: '12px',
                paddingTop: '8px',
                color: 'var(--ink-secondary)',
              }}
              iconType="square"
            />
            <Bar
              dataKey="Diajukan"
              fill="var(--chart-bar-proposed)"
              radius={[0, 4, 4, 0]}
              barSize={14}
            />
            <Bar
              dataKey="Batas Harga"
              fill="var(--chart-bar-sbm)"
              radius={[0, 4, 4, 0]}
              barSize={14}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
