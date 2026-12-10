export function formatBRL(cents: number): string {
  const value = (cents || 0) / 100;
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function parseBRLInputToCents(raw: string): number {
  const normalized = raw.replace(/[^\d.,]/g, '');
  if (!normalized) return 0;

  // Handle Brazilian comma decimal or dot decimal
  let clean = normalized;
  if (clean.includes(',')) {
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else {
    const parts = clean.split('.');
    if (parts.length > 2) {
      clean = parts.slice(0, -1).join('') + '.' + parts[parts.length - 1];
    }
  }

  const parsed = Number.parseFloat(clean);
  if (Number.isNaN(parsed) || parsed <= 0) return 0;
  return Math.round(parsed * 100);
}

export function centsToInputString(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',');
}

export function getLocalDateString(dateObj: Date = new Date()): string {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLocalTimeString(dateObj: Date = new Date()): string {
  const hours = String(dateObj.getHours()).padStart(2, '0');
  const minutes = String(dateObj.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function dateTimeToMs(dateStr: string, timeStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, hh || 0, mm || 0, 0, 0);
  const ms = dt.getTime();
  return Number.isNaN(ms) ? Date.now() : ms;
}

export function formatDateBR(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const [y, m, d] = dateStr.split('-');
  return `${d}/${m}/${y}`;
}

export function formatDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}min`;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function getPeriodRange(
  filter: 'today' | 'yesterday' | 'week' | 'month' | 'year' | 'custom',
  customStart?: string,
  customEnd?: string
): { startMs: number; endMs: number; daysCount: number; label: string } {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (filter) {
    case 'today':
      return {
        startMs: startOfToday.getTime(),
        endMs: endOfToday.getTime(),
        daysCount: 1,
        label: 'Hoje',
      };
    case 'yesterday': {
      const yStart = new Date(startOfToday);
      yStart.setDate(yStart.getDate() - 1);
      const yEnd = new Date(endOfToday);
      yEnd.setDate(yEnd.getDate() - 1);
      return {
        startMs: yStart.getTime(),
        endMs: yEnd.getTime(),
        daysCount: 1,
        label: 'Ontem',
      };
    }
    case 'week': {
      const wStart = new Date(startOfToday);
      const dayOfWeek = wStart.getDay(); // 0=Sun
      const diffToMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
      wStart.setDate(wStart.getDate() - diffToMonday);
      return {
        startMs: wStart.getTime(),
        endMs: endOfToday.getTime(),
        daysCount: Math.max(1, diffToMonday + 1),
        label: 'Esta semana',
      };
    }
    case 'month': {
      const mStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      return {
        startMs: mStart.getTime(),
        endMs: endOfToday.getTime(),
        daysCount: Math.max(1, now.getDate()),
        label: 'Este mês',
      };
    }
    case 'year': {
      const yrStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      const diffDays = Math.max(
        1,
        Math.ceil((endOfToday.getTime() - yrStart.getTime()) / (1000 * 60 * 60 * 24))
      );
      return {
        startMs: yrStart.getTime(),
        endMs: endOfToday.getTime(),
        daysCount: diffDays,
        label: 'Este ano',
      };
    }
    case 'custom': {
      const sDate = customStart ? new Date(`${customStart}T00:00:00`) : startOfToday;
      const eDate = customEnd ? new Date(`${customEnd}T23:59:59.999`) : endOfToday;
      const startMs = Number.isNaN(sDate.getTime()) ? startOfToday.getTime() : sDate.getTime();
      const endMs = Number.isNaN(eDate.getTime()) ? endOfToday.getTime() : eDate.getTime();
      const daysCount = Math.max(1, Math.ceil((endMs - startMs) / (1000 * 60 * 60 * 24)));
      return {
        startMs: Math.min(startMs, endMs),
        endMs: Math.max(startMs, endMs),
        daysCount,
        label: 'Personalizado',
      };
    }
  }
}
