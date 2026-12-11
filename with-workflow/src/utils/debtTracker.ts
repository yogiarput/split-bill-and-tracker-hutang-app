import type { Settlement } from '../types/splitBill';
import type {
  DebtEntry,
  DebtStatus,
  PersonDebtSummary,
} from '../types/debtTracker';
import { formatIDR } from './currency';
import { generateId } from './id';

export function getDebtPaidAmount(debt: DebtEntry): number {
  return debt.payments.reduce((sum, p) => sum + Math.round(p.amount), 0);
}

export function getDebtRemainingAmount(debt: DebtEntry): number {
  return Math.max(0, Math.round(debt.originalAmount) - getDebtPaidAmount(debt));
}

export function getDebtStatus(debt: DebtEntry): DebtStatus {
  const remaining = getDebtRemainingAmount(debt);
  if (remaining === 0) return 'paid';
  if (getDebtPaidAmount(debt) > 0) return 'partial';
  return 'unpaid';
}

/**
 * Mengagregasi sisa hutang & piutang aktif per orang (lintas seluruh catatan hutang).
 */
export function summarizeDebtsByPerson(debts: DebtEntry[]): PersonDebtSummary[] {
  const map = new Map<
    string,
    { name: string; totalOwedToOthers: number; totalOwedByOthers: number }
  >();

  const getOrCreate = (rawName: string) => {
    const key = rawName.trim().toLowerCase();
    const existing = map.get(key);
    if (existing) return existing;
    const created = {
      name: rawName.trim(),
      totalOwedToOthers: 0,
      totalOwedByOthers: 0,
    };
    map.set(key, created);
    return created;
  };

  for (const debt of debts) {
    const remaining = getDebtRemainingAmount(debt);
    if (remaining <= 0) continue;

    const debtor = getOrCreate(debt.fromName);
    debtor.totalOwedToOthers += remaining;

    const creditor = getOrCreate(debt.toName);
    creditor.totalOwedByOthers += remaining;
  }

  return Array.from(map.values())
    .map((entry) => ({
      ...entry,
      netBalance: entry.totalOwedByOthers - entry.totalOwedToOthers,
    }))
    .sort((a, b) => a.netBalance - b.netBalance);
}

export function createDebtsFromSplit(
  billTitle: string,
  settlements: Settlement[],
  createdAt: string,
): DebtEntry[] {
  const title = billTitle.trim() || 'Split Bill';
  return settlements.map((s) => ({
    id: generateId(),
    billTitle: title,
    fromName: s.fromName,
    toName: s.toName,
    originalAmount: Math.round(s.amount),
    payments: [],
    createdAt,
  }));
}

export function formatDebtShareText(
  debts: DebtEntry[],
  personSummaries: PersonDebtSummary[],
): string {
  const activeDebts = debts.filter((d) => getDebtRemainingAmount(d) > 0);
  const lines: string[] = ['*Tracker Hutang*', ''];

  if (activeDebts.length === 0) {
    lines.push('Semua hutang sudah lunas!');
    return lines.join('\n');
  }

  lines.push('*Daftar Hutang Belum Lunas:*');
  for (const debt of activeDebts) {
    const remaining = getDebtRemainingAmount(debt);
    lines.push(
      `- ${debt.fromName} -> ${debt.toName}: *${formatIDR(remaining)}* (${debt.billTitle})`,
    );
  }

  if (personSummaries.length > 0) {
    lines.push('', '*Ringkasan Saldo Per Orang:*');
    for (const person of personSummaries) {
      const statusText =
        person.netBalance < 0
          ? `kurang ${formatIDR(Math.abs(person.netBalance))}`
          : person.netBalance > 0
            ? `terima ${formatIDR(person.netBalance)}`
            : 'impas';
      lines.push(`- ${person.name}: ${statusText}`);
    }
  }

  return lines.join('\n');
}
