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
import type { CategoryBreakdown, RabCategory } from '../lib/core/types';
import { formatCompactRupiah, formatRupiah } from '../lib/format';

interface BudgetComparisonChartProps {
  byCategory: CategoryBreakdown[];
  activeCategory?: RabCategory | null;
  onSelectCategory?: (category: RabCategory | null) => void;
}

export function BudgetComparisonChart({
  byCategory,
  activeCategory = null,
  onSelectCategory,
}: BudgetComparisonChartProps) {
  if (byCategory.length === 0) {
    return null;
  }

  const chartData = byCategory.map((row) => ({
    kategori: row.kategori,
    Diajukan: row.totalDiajukan,
    'Plafon SBM': row.totalPlafonSbm,
  }));

  return (
    <section
      aria-labelledby="chart-comparison-heading"
      className="bg-(--bg-surface) border border-(--border-subtle) rounded-xl p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <h2
            id="chart-comparison-heading"
            className="text-base font-bold text-(--ink-primary)"
          >
            Perbandingan Anggaran Diajukan vs. Plafon SBM per Kategori
          </h2>
          <p className="text-xs text-(--ink-secondary) mt-0.5">
            {onSelectCategory
              ? 'Klik batang atau chip kategori untuk memfilter tabel rincian di bawah.'
              : 'Pos Non-SBM dihitung setara nilai diajukan pada kolom plafon agar tidak memfabrikasi penghematan.'}
          </p>
        </div>
      </div>

      {onSelectCategory && (
        <div
          role="group"
          aria-label="Filter kategori cepat"
          className="flex flex-wrap items-center gap-1.5 mb-3"
        >
          {byCategory.map((row) => {
            const active = activeCategory === row.kategori;
            return (
              <button
                key={row.kategori}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectCategory(active ? null : row.kategori)}
                className={`min-h-11 sm:min-h-8 px-3 sm:px-2.5 py-1.5 sm:py-1 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-(--accent) text-white'
                    : 'bg-(--bg-subtle) text-(--ink-secondary) hover:text-(--ink-primary)'
                }`}
              >
                {row.kategori}
              </button>
            );
          })}
          {activeCategory && (
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className="min-h-11 sm:min-h-8 px-2 py-1 text-xs font-semibold text-(--accent) hover:underline"
            >
              Tampilkan Semua
            </button>
          )}
        </div>
      )}

      <div className="h-64 w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={220}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
            barGap={4}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
            <XAxis
              type="number"
              tickFormatter={(value: number) => formatCompactRupiah(value)}
              tick={{ fontSize: 11, fill: '#475569', fontFamily: 'JetBrains Mono, monospace' }}
              axisLine={{ stroke: '#E2E8F0' }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="kategori"
              width={92}
              tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 600 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              formatter={(value) => formatRupiah(Number(value ?? 0))}
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#E2E8F0',
                borderRadius: '0.75rem',
                fontSize: '12px',
                fontFamily: 'JetBrains Mono, monospace',
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
              iconType="square"
            />
            <Bar
              dataKey="Diajukan"
              fill="#0F172A"
              radius={[0, 4, 4, 0]}
              barSize={14}
              className={onSelectCategory ? 'cursor-pointer' : undefined}
              onClick={(entry) => {
                if (!onSelectCategory) return;
                const cat = entry?.payload?.kategori as RabCategory | undefined;
                if (cat) onSelectCategory(activeCategory === cat ? null : cat);
              }}
            />
            <Bar
              dataKey="Plafon SBM"
              fill="#0F766E"
              radius={[0, 4, 4, 0]}
              barSize={14}
              className={onSelectCategory ? 'cursor-pointer' : undefined}
              onClick={(entry) => {
                if (!onSelectCategory) return;
                const cat = entry?.payload?.kategori as RabCategory | undefined;
                if (cat) onSelectCategory(activeCategory === cat ? null : cat);
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
