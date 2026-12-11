export interface Participant {
  id: string;
  name: string;
  color: string;
}

export interface BillItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  sharedBy: string[];
}

export interface ChargeConfig {
  type: 'percent' | 'fixed';
  value: number;
}

export interface BillSession {
  id: string;
  title: string;
  date: string;
  participants: Participant[];
  items: BillItem[];
  tax: ChargeConfig;
  serviceCharge: ChargeConfig;
  discount: ChargeConfig;
  payerId: string;
  updatedAt: number;
}

export interface ParticipantItemDetail {
  itemId: string;
  itemName: string;
  shareAmount: number;
  splitCount: number;
}

export interface ParticipantSummary {
  participant: Participant;
  subtotal: number;
  discountShare: number;
  serviceShare: number;
  taxShare: number;
  total: number;
  items: ParticipantItemDetail[];
}

export interface SettlementTransfer {
  from: Participant;
  to: Participant;
  amount: number;
}

export interface BillSummary {
  subtotal: number;
  assignedSubtotal: number;
  unassignedSubtotal: number;
  unassignedItemCount: number;
  discountAmount: number;
  serviceChargeAmount: number;
  taxAmount: number;
  grandTotal: number;
  participantSummaries: ParticipantSummary[];
  settlements: SettlementTransfer[];
}
