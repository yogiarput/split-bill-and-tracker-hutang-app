export interface Participant {
  id: string;
  name: string;
}

export interface ExpenseItem {
  id: string;
  name: string;
  amount: number;
  payerId: string;
  participantIds: string[];
}

export type ChargeMode = 'percent' | 'fixed';

export interface ExtraCharge {
  enabled: boolean;
  mode: ChargeMode;
  value: number;
}

export interface BillState {
  title: string;
  participants: Participant[];
  items: ExpenseItem[];
  tax: ExtraCharge;
  serviceCharge: ExtraCharge;
  tip: ExtraCharge;
}

export interface ParticipantBreakdown {
  participantId: string;
  name: string;
  paid: number;
  subtotalOwed: number;
  extraOwed: number;
  totalOwed: number;
  net: number;
}

export interface Settlement {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  amount: number;
}

export interface SplitSummary {
  subtotal: number;
  taxAmount: number;
  serviceChargeAmount: number;
  tipAmount: number;
  totalExtra: number;
  grandTotal: number;
  breakdowns: ParticipantBreakdown[];
  settlements: Settlement[];
}
