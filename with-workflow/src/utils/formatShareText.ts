import type { BillState, SplitSummary } from '../types/splitBill';
import { formatIDR } from './currency';

/**
 * Menyusun ringkasan tagihan dalam format teks rapi yang siap dikirim ke WhatsApp.
 */
export function formatShareText(state: BillState, summary: SplitSummary): string {
  const title = state.title.trim() || 'Split Bill';
  const lines: string[] = [`*${title}*`, ''];

  if (state.items.length > 0) {
    lines.push('*Daftar Item:*');
    const nameMap = new Map(state.participants.map((p) => [p.id, p.name]));
    for (const item of state.items) {
      const payerName = nameMap.get(item.payerId) ?? '-';
      lines.push(`- ${item.name}: ${formatIDR(item.amount)} (dibayar ${payerName})`);
    }
    lines.push('');
  }

  lines.push(`Subtotal: ${formatIDR(summary.subtotal)}`);
  if (summary.taxAmount > 0) lines.push(`Pajak: ${formatIDR(summary.taxAmount)}`);
  if (summary.serviceChargeAmount > 0) {
    lines.push(`Service Charge: ${formatIDR(summary.serviceChargeAmount)}`);
  }
  if (summary.tipAmount > 0) lines.push(`Tip: ${formatIDR(summary.tipAmount)}`);
  lines.push(`*Total Tagihan: ${formatIDR(summary.grandTotal)}*`);

  if (summary.breakdowns.length > 0) {
    lines.push('', '*Rincian Per Orang:*');
    for (const person of summary.breakdowns) {
      lines.push(`- ${person.name}: ${formatIDR(person.totalOwed)}`);
    }
  }

  lines.push('', '*Siapa Bayar ke Siapa:*');
  if (summary.settlements.length === 0) {
    lines.push('Semua sudah lunas / impas.');
  } else {
    for (const s of summary.settlements) {
      lines.push(`- ${s.fromName} -> ${s.toName}: *${formatIDR(s.amount)}*`);
    }
  }

  return lines.join('\n');
}
