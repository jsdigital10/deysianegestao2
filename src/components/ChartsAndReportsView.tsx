import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  Expense,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  PLATFORMS,
  Ride,
} from '../types/finance';
import { formatBRL, getLocalDateString, getPeriodRange } from '../utils/formatters';
import { exportReportCSV, exportReportPDF } from '../utils/exportReports';
import { useToast } from '../context/ToastContext';
import { Tilt3DCard } from './Tilt3DCard';

type ReportPeriod = 'week' | 'month' | 'year' | 'custom';

interface ChartsAndReportsViewProps {
  driverName: string;
  rides: Ride[];
  expenses: Expense[];
}

const CHART_COLORS = [
  '#FF0080',
  '#FF4DA6',
  '#FFE4F0',
  '#C20063',
  '#F59E0B',
  '#10B981',
  '#38BDF8',
  '#A855F7',
  '#FB7185',
  '#94A3B8',
];

const WEEKDAY_NAMES = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

export const ChartsAndReportsView: React.FC<ChartsAndReportsViewProps> = ({
  driverName,
  rides,
  expenses,
}) => {
  const { showToast } = useToast();
  const [period, setPeriod] = useState<ReportPeriod>('month');
  const [customStart, setCustomStart] = useState(getLocalDateString());
  const [customEnd, setCustomEnd] = useState(getLocalDateString());
  const [exportingPdf, setExportingPdf] = useState(false);

  const range = useMemo(
    () => getPeriodRange(period, customStart, customEnd),
    [period, customStart, customEnd]
  );

  const periodRides = useMemo(
    () => rides.filter((r) => r.occurredAtMs >= range.startMs && r.occurredAtMs <= range.endMs),
    [rides, range]
  );

  const periodExpenses = useMemo(
    () => expenses.filter((e) => e.occurredAtMs >= range.startMs && e.occurredAtMs <= range.endMs),
    [expenses, range]
  );

  const dailySeries = useMemo(() => {
    const map = new Map<string, { label: string; revenue: number; expense: number }>();
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
      const key = getLocalDateString(d);
      map.set(key, {
        label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        revenue: 0,
        expense: 0,
      });
    }
    for (const r of rides) {
      const entry = map.get(r.date);
      if (entry) entry.revenue += r.amountCents;
    }
    for (const e of expenses) {
      const entry = map.get(e.date);
      if (entry) entry.expense += e.amountCents;
    }
    return Array.from(map.values());
  }, [rides, expenses]);

  const weeklyEvolution = useMemo(() => {
    const sums = new Array(7).fill(0);
    const wRange = getPeriodRange('week');
    for (const r of rides) {
      if (r.occurredAtMs >= wRange.startMs && r.occurredAtMs <= wRange.endMs) {
        const dt = new Date(r.occurredAtMs);
        const day = dt.getDay();
        const idx = day === 0 ? 6 : day - 1;
        sums[idx] += r.amountCents;
      }
    }
    return WEEKDAY_NAMES.map((label, idx) => ({ label, value: sums[idx] }));
  }, [rides]);

  const monthlyEvolution = useMemo(() => {
    const year = new Date().getFullYear();
    const sums = new Array(12).fill(0);
    for (const r of rides) {
      const [y, m] = r.date.split('-').map(Number);
      if (y === year && m >= 1 && m <= 12) {
        sums[m - 1] += r.amountCents;
      }
    }
    return MONTH_NAMES.map((label, idx) => ({ label, value: sums[idx] }));
  }, [rides]);

  const yearlyComparison = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const yearsMap = new Map<number, { rev: number; exp: number }>();
    yearsMap.set(currentYear - 1, { rev: 0, exp: 0 });
    yearsMap.set(currentYear, { rev: 0, exp: 0 });

    for (const r of rides) {
      const y = Number(r.date.slice(0, 4));
      if (!Number.isNaN(y)) {
        const curr = yearsMap.get(y) || { rev: 0, exp: 0 };
        curr.rev += r.amountCents;
        yearsMap.set(y, curr);
      }
    }
    for (const e of expenses) {
      const y = Number(e.date.slice(0, 4));
      if (!Number.isNaN(y)) {
        const curr = yearsMap.get(y) || { rev: 0, exp: 0 };
        curr.exp += e.amountCents;
        yearsMap.set(y, curr);
      }
    }

    return Array.from(yearsMap.entries())
      .sort((a, b) => a[0] - b[0])
      .map(([year, vals]) => ({
        year: String(year),
        rev: vals.rev,
        exp: vals.exp,
        profit: Math.max(0, vals.rev - vals.exp),
      }));
  }, [rides, expenses]);

  const profitVsExpenses = useMemo(() => {
    const gross = periodRides.reduce((a, r) => a + r.amountCents, 0);
    const exp = periodExpenses.reduce((a, e) => a + e.amountCents, 0);
    const profit = Math.max(0, gross - exp);
    return { gross, exp, profit };
  }, [periodRides, periodExpenses]);

  const expensesByCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const cat of EXPENSE_CATEGORIES) map.set(cat, 0);
    for (const e of periodExpenses) {
      map.set(e.category, (map.get(e.category) || 0) + e.amountCents);
    }
    return Array.from(map.entries())
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], idx) => ({
        label,
        value,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));
  }, [periodExpenses]);

  const paymentDistribution = useMemo(() => {
    const map = new Map<string, number>();
    for (const m of PAYMENT_METHODS) map.set(m, 0);
    for (const r of periodRides) {
      map.set(r.paymentMethod, (map.get(r.paymentMethod) || 0) + r.amountCents);
    }
    return Array.from(map.entries())
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([label, value], idx) => ({
        label,
        value,
        color: CHART_COLORS[idx % CHART_COLORS.length],
      }));
  }, [periodRides]);

  const platformBreakdown = useMemo(() => {
    const map = new Map<string, { amount: number; count: number }>();
    for (const p of PLATFORMS) map.set(p, { amount: 0, count: 0 });
    for (const r of periodRides) {
      const curr = map.get(r.platform) || { amount: 0, count: 0 };
      curr.amount += r.amountCents;
      curr.count += 1;
      map.set(r.platform, curr);
    }
    return Array.from(map.entries())
      .map(([platform, data]) => ({ platform, ...data }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodRides]);

  const handleExportPDF = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      await exportReportPDF({
        driverName,
        periodLabel: range.label,
        rides: periodRides,
        expenses: periodExpenses,
      });
      showToast('Relatório PDF exportado com sucesso!', { variant: 'success' });
    } catch {
      showToast('Erro ao gerar o PDF.', { variant: 'error' });
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportCSV = () => {
    exportReportCSV(periodRides, periodExpenses, range.label);
    showToast('Planilha CSV exportada com sucesso!', { variant: 'success' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white tracking-tight">
            Gráficos e Relatórios 3D
          </h1>
          <p className="text-xs sm:text-sm text-white/60 mt-0.5">
            Visualização tridimensional do seu faturamento, lucros, categorias e plataformas
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportPDF}
            disabled={exportingPdf}
            className="btn-3d-pink min-h-[42px] px-4 rounded-xl text-xs font-semibold text-white inline-flex items-center justify-center gap-2 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <FileText className="w-4 h-4 shrink-0" />
            <span>{exportingPdf ? 'Gerando PDF...' : 'Exportar PDF'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="btn-3d-dark min-h-[42px] px-4 rounded-xl border border-white/15 text-xs font-semibold text-white inline-flex items-center justify-center gap-2 hover:border-[#FF2D87]/60 whitespace-nowrap cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#FF2D87] shrink-0" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-2xl bg-[#14141B] border border-white/10 w-full sm:w-fit overflow-x-auto">
          {(
            [
              { id: 'week', label: 'Semanal' },
              { id: 'month', label: 'Mensal' },
              { id: 'year', label: 'Anual' },
              { id: 'custom', label: 'Personalizado' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriod(opt.id)}
              className={`min-h-[38px] px-3.5 rounded-xl text-xs font-semibold transition whitespace-nowrap shrink-0 cursor-pointer ${
                period === opt.id
                  ? 'bg-gradient-to-b from-[#FF2D87] to-[#FF0080] text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {period === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              aria-label="Data inicial do relatório"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="min-h-[38px] rounded-xl bg-[#14141B] border border-white/15 px-3 text-white focus:outline-none focus:border-[#FF0080]"
            />
            <span className="text-white/45">até</span>
            <input
              type="date"
              aria-label="Data final do relatório"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="min-h-[38px] rounded-xl bg-[#14141B] border border-white/15 px-3 text-white focus:outline-none focus:border-[#FF0080]"
            />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <ChartCard3D title="Faturamento diário (últimos 7 dias)" subtitle="Colunas 3D · Receita bruta vs despesas">
          <BarPairChart3D data={dailySeries} />
        </ChartCard3D>

        <ChartCard3D title="Evolução semanal" subtitle="Desempenho diário de segunda a domingo">
          <AreaLineChart data={weeklyEvolution} />
        </ChartCard3D>

        <ChartCard3D title="Evolução mensal" subtitle={`Faturamento mês a mês em ${new Date().getFullYear()}`}>
          <AreaLineChart data={monthlyEvolution} />
        </ChartCard3D>

        <ChartCard3D title="Comparativo anual" subtitle="Faturamento, despesas e lucro por ano">
          <YearlyBarChart data={yearlyComparison} />
        </ChartCard3D>

        <ChartCard3D title={`Lucro versus despesas · ${range.label}`} subtitle="Proporção financeira no período">
          <ProfitVsExpensesChart
            gross={profitVsExpenses.gross}
            exp={profitVsExpenses.exp}
            profit={profitVsExpenses.profit}
          />
        </ChartCard3D>

        <ChartCard3D title={`Despesas por categoria · ${range.label}`} subtitle="Rosca 3D · Custos operacionais">
          <DonutChart3D
            items={expensesByCategory}
            emptyMessage="Nenhuma despesa registrada neste período."
          />
        </ChartCard3D>

        <ChartCard3D title={`Formas de pagamento · ${range.label}`} subtitle="Rosca 3D · Recebimentos por modalidade">
          <DonutChart3D
            items={paymentDistribution}
            emptyMessage="Nenhuma corrida registrada neste período."
          />
        </ChartCard3D>

        <ChartCard3D title={`Comparativo entre plataformas · ${range.label}`} subtitle="Faturamento e volume por aplicativo">
          <PlatformComparisonChart items={platformBreakdown} />
        </ChartCard3D>
      </div>

      <div className="card-3d-hero rounded-2xl border border-[#FF0080]/35 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-white">
            Relatório {range.label} pronto para exportação
          </h3>
          <p className="text-xs text-white/70 mt-0.5">
            O PDF inclui a logomarca oficial Deysiane Gestão no cabeçalho e o extrato completo em reais.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportPDF}
          disabled={exportingPdf}
          className="min-h-[42px] px-4 rounded-xl bg-white text-[#08080B] text-xs font-bold inline-flex items-center justify-center gap-2 hover:bg-[#FFE4F0] transition whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
        >
          <Download className="w-4 h-4" />
          <span>Baixar PDF agora</span>
        </button>
      </div>
    </div>
  );
};

const ChartCard3D: React.FC<{ title: string; subtitle: string; children: React.ReactNode }> = ({
  title,
  subtitle,
  children,
}) => (
  <Tilt3DCard intensity={4} className="card-3d-surface rounded-2xl border border-white/10 p-5 flex flex-col justify-between">
    <div className="mb-4">
      <h2 className="font-display text-base font-bold text-white">{title}</h2>
      <p className="text-xs text-white/55 mt-0.5">{subtitle}</p>
    </div>
    {children}
  </Tilt3DCard>
);

const BarPairChart3D: React.FC<{
  data: Array<{ label: string; revenue: number; expense: number }>;
}> = ({ data }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(100, ...data.map((d) => Math.max(d.revenue, d.expense)));

  return (
    <div>
      <div className="h-44 flex items-end justify-between gap-2 pt-4">
        {data.map((d, i) => {
          const revH = Math.max(6, Math.round((d.revenue / maxVal) * 100));
          const expH = Math.max(d.expense > 0 ? 6 : 0, Math.round((d.expense / maxVal) * 100));
          return (
            <div
              key={d.label}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end relative cursor-pointer"
            >
              {hovered === i && (
                <div className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full z-20 whitespace-nowrap rounded-lg bg-[#08080B] border border-[#FF0080]/50 px-2.5 py-1.5 text-[11px] shadow-xl">
                  <div className="text-emerald-400 font-mono-num">+{formatBRL(d.revenue)}</div>
                  <div className="text-[#FF2D87] font-mono-num">-{formatBRL(d.expense)}</div>
                </div>
              )}
              <div className="w-full flex items-end justify-center gap-1.5 h-32">
                {/* 3D Extruded Pink Column */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${revH}%` }}
                  transition={{ duration: 0.45, delay: i * 0.04 }}
                  className="relative w-3.5 sm:w-4 rounded-t-md bg-gradient-to-br from-[#FF6BB8] via-[#FF0080] to-[#910048] shadow-[4px_0_0_0_rgba(115,0,58,0.85),0_-3px_0_0_rgba(255,228,240,0.55)]"
                />
                {/* 3D Extruded Slate Column */}
                <motion.div
                  initial={{ height: 0 }}
                  animate={{ height: `${expH}%` }}
                  transition={{ duration: 0.45, delay: i * 0.04 + 0.05 }}
                  className="w-2.5 sm:w-3 rounded-t-md bg-gradient-to-br from-white/65 via-white/35 to-white/15 shadow-[3px_0_0_0_rgba(255,255,255,0.14),0_-2px_0_0_rgba(255,255,255,0.35)]"
                />
              </div>
              <span className="text-[10px] font-mono-num text-white/55">{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-4 text-[11px] text-white/60">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#FF0080]" /> Faturamento
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-white/40" /> Despesas
        </span>
      </div>
    </div>
  );
};

const AreaLineChart: React.FC<{ data: Array<{ label: string; value: number }> }> = ({ data }) => {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxVal = Math.max(100, ...data.map((d) => d.value));
  const width = 420;
  const height = 140;
  const padX = 16;
  const padY = 16;

  const points = data.map((d, idx) => {
    const x = padX + (idx / Math.max(1, data.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.value / maxVal) * (height - padY * 2);
    return { x, y, ...d };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${height - padY} L ${points[0].x.toFixed(1)} ${height - padY} Z`;

  return (
    <div>
      <div className="relative">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
          <defs>
            <linearGradient id="pinkAreaFill3d" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FF0080" stopOpacity="0.52" />
              <stop offset="100%" stopColor="#FF0080" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill="url(#pinkAreaFill3d)" />
          <motion.path
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7 }}
            d={linePath}
            fill="none"
            stroke="#FF2D87"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {points.map((p, idx) => (
            <g
              key={p.label}
              onMouseEnter={() => setHovered(idx)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
              <circle
                cx={p.x}
                cy={p.y}
                r={hovered === idx ? 5.5 : 3.5}
                fill={hovered === idx ? '#FFE4F0' : '#FF0080'}
                stroke="#08080B"
                strokeWidth="1.5"
              />
            </g>
          ))}
        </svg>
        {hovered !== null && points[hovered] && (
          <div className="mt-1 text-xs font-mono-num text-[#FFE4F0] text-right">
            {points[hovered].label}: <strong>{formatBRL(points[hovered].value)}</strong>
          </div>
        )}
      </div>
      <div className="mt-1 flex items-center justify-between text-[10px] font-mono-num text-white/50">
        {data.map((d) => (
          <span key={d.label}>{d.label}</span>
        ))}
      </div>
    </div>
  );
};

const YearlyBarChart: React.FC<{
  data: Array<{ year: string; rev: number; exp: number; profit: number }>;
}> = ({ data }) => {
  const maxVal = Math.max(100, ...data.map((d) => d.rev));
  return (
    <div className="space-y-4">
      {data.map((row) => (
        <div key={row.year} className="space-y-1.5">
          <div className="flex items-center justify-between text-xs gap-2">
            <span className="font-mono-num font-bold text-white">{row.year}</span>
            <span className="font-mono-num text-white/75 truncate">
              Receita {formatBRL(row.rev)} · Lucro {formatBRL(row.profit)}
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-[#08080B] border border-white/10 overflow-hidden flex shadow-inner">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.round((row.profit / maxVal) * 100)}%` }}
              transition={{ duration: 0.5 }}
              className="h-full bg-gradient-to-b from-[#FF5CB0] to-[#FF0080]"
            />
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.round((row.exp / maxVal) * 100)}%` }}
              transition={{ duration: 0.5, delay: 0.08 }}
              className="h-full bg-white/30"
            />
          </div>
        </div>
      ))}
      <div className="pt-1 flex items-center gap-4 text-[11px] text-white/55">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#FF0080]" /> Lucro líquido
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-white/30" /> Despesas
        </span>
      </div>
    </div>
  );
};

const ProfitVsExpensesChart: React.FC<{ gross: number; exp: number; profit: number }> = ({
  gross,
  exp,
  profit,
}) => {
  const maxVal = Math.max(100, gross, exp, profit);
  const bars = [
    { label: 'Faturamento bruto', val: gross, color: 'from-emerald-400 to-emerald-600' },
    { label: 'Lucro líquido', val: profit, color: 'from-[#FF5CB0] via-[#FF0080] to-[#B00058]' },
    { label: 'Despesas totais', val: exp, color: 'from-white/55 to-white/25' },
  ];

  return (
    <div className="space-y-4">
      {bars.map((b) => {
        const pct = Math.round((b.val / maxVal) * 100);
        return (
          <div key={b.label}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-white/80 font-medium">{b.label}</span>
              <span className="font-mono-num font-bold text-white">{formatBRL(b.val)}</span>
            </div>
            <div className="h-3.5 rounded-full bg-[#08080B] border border-white/10 overflow-hidden shadow-inner">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.5 }}
                className={`h-full rounded-full bg-gradient-to-b ${b.color}`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};

const DonutChart3D: React.FC<{
  items: Array<{ label: string; value: number; color: string }>;
  emptyMessage: string;
}> = ({ items, emptyMessage }) => {
  const total = items.reduce((a, i) => a + i.value, 0);

  if (total === 0) {
    return (
      <div className="py-10 text-center text-xs text-white/50">{emptyMessage}</div>
    );
  }

  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div className="relative w-32 h-32 shrink-0 drop-shadow-[0_12px_16px_rgba(255,0,128,0.28)]">
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="18" />
          {items.map((item) => {
            const fraction = item.value / total;
            const dash = fraction * circumference;
            const offset = offsetAcc;
            offsetAcc += dash;
            return (
              <circle
                key={item.label}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={item.color}
                strokeWidth="16"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={-offset}
              />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
          <span className="text-[10px] text-white/50">Total</span>
          <span className="font-mono-num text-xs font-bold text-white truncate max-w-full">
            {formatBRL(total)}
          </span>
        </div>
      </div>

      <div className="flex-1 w-full space-y-2 max-h-36 overflow-y-auto pr-1">
        {items.map((item) => {
          const pct = Math.round((item.value / total) * 100);
          return (
            <div key={item.label} className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 min-w-0 text-white/80">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 shadow"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="font-mono-num text-white shrink-0">
                {formatBRL(item.value)} ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const PlatformComparisonChart: React.FC<{
  items: Array<{ platform: string; amount: number; count: number }>;
}> = ({ items }) => {
  const maxVal = Math.max(100, ...items.map((i) => i.amount));
  const hasAny = items.some((i) => i.amount > 0);

  if (!hasAny) {
    return (
      <div className="py-10 text-center text-xs text-white/50">
        Nenhuma corrida registrada neste período.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.round((item.amount / maxVal) * 100);
        return (
          <div key={item.platform}>
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="font-medium text-white">
                {item.platform}{' '}
                <span className="text-white/45 font-normal">
                  ({item.count} {item.count === 1 ? 'corrida' : 'corridas'})
                </span>
              </span>
              <span className="font-mono-num font-bold text-[#FFE4F0]">
                {formatBRL(item.amount)}
              </span>
            </div>
            <div className="h-3 rounded-full bg-[#08080B] border border-white/10 overflow-hidden shadow-inner">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${pct}%` }}
                transition={{ duration: 0.45 }}
                className="h-full rounded-full bg-gradient-to-b from-[#FF5CB0] to-[#FF0080]"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
