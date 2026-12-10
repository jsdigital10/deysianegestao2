import { jsPDF } from 'jspdf';
import { OFFICIAL_BRAND_IMAGE } from '../components/BrandLogo';
import { Expense, Ride } from '../types/finance';
import { formatBRL, formatDateBR } from './formatters';

function loadImageAsDataUrl(src: string): Promise<string | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || 256;
        canvas.height = img.naturalHeight || 256;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL('image/jpeg', 0.92));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function exportReportCSV(
  rides: Ride[],
  expenses: Expense[],
  periodLabel: string
) {
  const rows: Array<{
    occurredAtMs: number;
    type: string;
    date: string;
    time: string;
    categoryOrPlatform: string;
    payment: string;
    details: string;
    amountBRL: string;
  }> = [
    ...rides.map((r) => ({
      occurredAtMs: r.occurredAtMs,
      type: 'Receita (Corrida)',
      date: formatDateBR(r.date),
      time: r.time,
      categoryOrPlatform: r.platform,
      payment: r.paymentMethod,
      details: r.notes || '',
      amountBRL: (r.amountCents / 100).toFixed(2).replace('.', ','),
    })),
    ...expenses.map((e) => ({
      occurredAtMs: e.occurredAtMs,
      type: 'Despesa',
      date: formatDateBR(e.date),
      time: e.time,
      categoryOrPlatform: e.category,
      payment: e.paymentMethod || '-',
      details: e.description || '',
      amountBRL: (-e.amountCents / 100).toFixed(2).replace('.', ','),
    })),
  ];

  rows.sort((a, b) => b.occurredAtMs - a.occurredAtMs);

  const escapeCsv = (val: string) => `"${String(val).replace(/"/g, '""')}"`;

  const header = [
    'Tipo',
    'Data',
    'Horário',
    'Plataforma / Categoria',
    'Forma de Pagamento',
    'Observações / Descrição',
    'Valor (R$)',
  ];

  const csvLines = [
    header.map(escapeCsv).join(';'),
    ...rows.map((row) =>
      [
        row.type,
        row.date,
        row.time,
        row.categoryOrPlatform,
        row.payment,
        row.details,
        row.amountBRL,
      ]
        .map(escapeCsv)
        .join(';')
    ),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const safePeriod = periodLabel.toLowerCase().replace(/\s+/g, '_');
  a.href = url;
  a.download = `deysiane_gestao_relatorio_${safePeriod}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function exportReportPDF(params: {
  driverName: string;
  periodLabel: string;
  rides: Ride[];
  expenses: Expense[];
}) {
  const { driverName, periodLabel, rides, expenses } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Header band in obsidian black + pink neon accent
  doc.setFillColor(8, 8, 11);
  doc.rect(0, 0, pageWidth, 42, 'F');
  doc.setFillColor(255, 0, 128);
  doc.rect(0, 41, pageWidth, 1.5, 'F');

  const logoDataUrl = await loadImageAsDataUrl(OFFICIAL_BRAND_IMAGE);
  if (logoDataUrl) {
    doc.addImage(logoDataUrl, 'JPEG', 14, 7, 28, 28);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('DEYSIANE GESTÃO', 48, 17);

  doc.setTextColor(255, 142, 199);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Relatório Financeiro Oficial · Motorista Particular', 48, 24);

  doc.setTextColor(220, 220, 230);
  doc.setFontSize(9);
  doc.text(`Motorista: ${driverName}`, 48, 31);
  doc.text(
    `Período: ${periodLabel} · Emitido em ${new Date().toLocaleDateString('pt-BR')}`,
    48,
    36
  );

  // KPI Summary Boxes
  const grossCents = rides.reduce((a, r) => a + r.amountCents, 0);
  const expCents = expenses.reduce((a, e) => a + e.amountCents, 0);
  const netCents = grossCents - expCents;
  const avgTicketCents = rides.length > 0 ? Math.round(grossCents / rides.length) : 0;

  let y = 52;
  const cards = [
    { label: 'Faturamento Bruto', value: formatBRL(grossCents), bg: [245, 245, 250] as const },
    { label: 'Despesas Totais', value: formatBRL(expCents), bg: [255, 238, 246] as const },
    { label: 'Lucro Líquido', value: formatBRL(netCents), bg: [26, 26, 32] as const, dark: true },
    { label: `Corridas (${rides.length})`, value: `Ticket ${formatBRL(avgTicketCents)}`, bg: [245, 245, 250] as const },
  ];

  const cardW = (pageWidth - 28 - 9) / 4;
  cards.forEach((c, idx) => {
    const x = 14 + idx * (cardW + 3);
    doc.setFillColor(c.bg[0], c.bg[1], c.bg[2]);
    doc.roundedRect(x, y, cardW, 20, 2.5, 2.5, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(c.dark ? 255 : 90, c.dark ? 200 : 90, c.dark ? 225 : 100);
    doc.text(c.label, x + 3, y + 7);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(c.dark ? 255 : 15, c.dark ? 255 : 15, c.dark ? 255 : 22);
    doc.text(c.value, x + 3, y + 15);
  });

  y += 30;

  // Ledger Section
  doc.setTextColor(15, 15, 22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Detalhamento de Movimentações', 14, y);
  y += 6;

  // Table header
  const drawTableHeader = (currY: number) => {
    doc.setFillColor(26, 26, 32);
    doc.rect(14, currY, pageWidth - 28, 8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('Data/Hora', 17, currY + 5.3);
    doc.text('Tipo', 44, currY + 5.3);
    doc.text('Plataforma / Categoria', 68, currY + 5.3);
    doc.text('Pagamento', 124, currY + 5.3);
    doc.text('Valor', pageWidth - 17, currY + 5.3, { align: 'right' });
  };

  drawTableHeader(y);
  y += 9;

  const entries = [
    ...rides.map((r) => ({
      occurredAtMs: r.occurredAtMs,
      dateTime: `${formatDateBR(r.date)} ${r.time}`,
      type: 'Corrida',
      label: r.platform + (r.notes ? ` (${r.notes.slice(0, 22)})` : ''),
      payment: r.paymentMethod,
      amount: `+ ${formatBRL(r.amountCents)}`,
      isRide: true,
    })),
    ...expenses.map((e) => ({
      occurredAtMs: e.occurredAtMs,
      dateTime: `${formatDateBR(e.date)} ${e.time}`,
      type: 'Despesa',
      label: `${e.category}${e.description && e.description !== e.category ? ` - ${e.description.slice(0, 20)}` : ''}`,
      payment: e.paymentMethod || '-',
      amount: `- ${formatBRL(e.amountCents)}`,
      isRide: false,
    })),
  ].sort((a, b) => b.occurredAtMs - a.occurredAtMs);

  if (entries.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 110);
    doc.text('Nenhuma movimentação registrada neste período.', 17, y + 6);
  } else {
    entries.forEach((row, index) => {
      if (y > pageHeight - 20) {
        doc.addPage();
        y = 18;
        drawTableHeader(y);
        y += 9;
      }

      if (index % 2 === 1) {
        doc.setFillColor(248, 248, 252);
        doc.rect(14, y - 4, pageWidth - 28, 7, 'F');
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(40, 40, 50);
      doc.text(row.dateTime, 17, y + 0.8);
      doc.text(row.type, 44, y + 0.8);
      doc.text(row.label.slice(0, 34), 68, y + 0.8);
      doc.text(row.payment, 124, y + 0.8);

      doc.setFont('helvetica', 'bold');
      if (row.isRide) {
        doc.setTextColor(16, 130, 80);
      } else {
        doc.setTextColor(210, 0, 105);
      }
      doc.text(row.amount, pageWidth - 17, y + 0.8, { align: 'right' });
      y += 7;
    });
  }

  // Footer
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(130, 130, 140);
  doc.text('Deysiane Gestão — Seu controle financeiro, sua direção para o sucesso.', 14, pageHeight - 10);

  const safePeriod = periodLabel.toLowerCase().replace(/\s+/g, '_');
  doc.save(`deysiane_gestao_relatorio_${safePeriod}.pdf`);
}
