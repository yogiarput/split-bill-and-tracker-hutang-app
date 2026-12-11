export interface PaymentRecord {
  id: string;
  amount: number;
  date: string;
  note?: string;
}

export type DebtStatus = 'unpaid' | 'partial' | 'paid';

export interface DebtEntry {
  id: string;
  billTitle: string;
  fromName: string;
  toName: string;
  originalAmount: number;
  payments: PaymentRecord[];
  createdAt: string;
}

export interface PersonDebtSummary {
  name: string;
  totalOwedToOthers: number;
  totalOwedByOthers: number;
  netBalance: number;
}
