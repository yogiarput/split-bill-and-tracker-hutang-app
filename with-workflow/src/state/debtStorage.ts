import type { DebtEntry, PaymentRecord } from '../types/debtTracker';

const DEBT_STORAGE_KEY = 'split_bill_debts_v1';

function isValidPayment(value: unknown): value is PaymentRecord {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.amount === 'number' &&
    Number.isFinite(obj.amount) &&
    obj.amount > 0 &&
    typeof obj.date === 'string' &&
    (obj.note === undefined || typeof obj.note === 'string')
  );
}

function isValidDebtEntry(value: unknown): value is DebtEntry {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.id === 'string' &&
    typeof obj.billTitle === 'string' &&
    typeof obj.fromName === 'string' &&
    typeof obj.toName === 'string' &&
    typeof obj.originalAmount === 'number' &&
    Number.isFinite(obj.originalAmount) &&
    obj.originalAmount > 0 &&
    typeof obj.createdAt === 'string' &&
    Array.isArray(obj.payments) &&
    obj.payments.every(isValidPayment)
  );
}

export function loadDebts(): DebtEntry[] {
  try {
    const raw = localStorage.getItem(DEBT_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidDebtEntry);
  } catch {
    return [];
  }
}

export function saveDebts(debts: DebtEntry[]): void {
  try {
    localStorage.setItem(DEBT_STORAGE_KEY, JSON.stringify(debts));
  } catch {
    // Abaikan error kuota/privasi localStorage
  }
}

export function clearDebts(): void {
  try {
    localStorage.removeItem(DEBT_STORAGE_KEY);
  } catch {
    // Abaikan error kuota/privasi localStorage
  }
}
