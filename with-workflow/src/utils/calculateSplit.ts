import type {
  BillState,
  ExtraCharge,
  ParticipantBreakdown,
  Settlement,
  SplitSummary,
} from '../types/splitBill';
import { distributeAmount, distributeProportional } from './currency';

function computeChargeAmount(charge: ExtraCharge, subtotal: number): number {
  if (!charge.enabled || charge.value <= 0 || subtotal <= 0) {
    return 0;
  }
  if (charge.mode === 'percent') {
    return Math.round((subtotal * charge.value) / 100);
  }
  return Math.round(charge.value);
}

function computeMinimalSettlements(breakdowns: ParticipantBreakdown[]): Settlement[] {
  const debtors = breakdowns
    .filter((b) => b.net < 0)
    .map((b) => ({ id: b.participantId, name: b.name, amount: Math.abs(b.net) }))
    .sort((a, b) => b.amount - a.amount);

  const creditors = breakdowns
    .filter((b) => b.net > 0)
    .map((b) => ({ id: b.participantId, name: b.name, amount: b.net }))
    .sort((a, b) => b.amount - a.amount);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      settlements.push({
        fromId: debtor.id,
        fromName: debtor.name,
        toId: creditor.id,
        toName: creditor.name,
        amount: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) i += 1;
    if (creditor.amount === 0) j += 1;
  }

  return settlements;
}

/**
 * Menghitung pembagian tagihan secara murni (pure function):
 * - Membagi setiap item rata ke peserta terlibat
 * - Membagi pajak, service charge, dan tip secara proporsional
 * - Menghasilkan rincian per peserta dan daftar transfer minimal
 */
export function calculateSplit(state: BillState): SplitSummary {
  const participantMap = new Map<string, { name: string; paid: number; subtotalOwed: number }>();

  for (const participant of state.participants) {
    participantMap.set(participant.id, {
      name: participant.name,
      paid: 0,
      subtotalOwed: 0,
    });
  }

  let subtotal = 0;

  for (const item of state.items) {
    const validParticipants = item.participantIds.filter((id) => participantMap.has(id));
    if (item.amount <= 0 || validParticipants.length === 0) continue;

    const itemAmount = Math.round(item.amount);
    subtotal += itemAmount;

    const payer = participantMap.get(item.payerId);
    if (payer) {
      payer.paid += itemAmount;
    }

    const shares = distributeAmount(itemAmount, validParticipants.length);
    validParticipants.forEach((participantId, idx) => {
      const target = participantMap.get(participantId);
      if (target) {
        target.subtotalOwed += shares[idx];
      }
    });
  }

  const taxAmount = computeChargeAmount(state.tax, subtotal);
  const serviceChargeAmount = computeChargeAmount(state.serviceCharge, subtotal);
  const tipAmount = computeChargeAmount(state.tip, subtotal);
  const totalExtra = taxAmount + serviceChargeAmount + tipAmount;
  const grandTotal = subtotal + totalExtra;

  // Catat pembayar biaya tambahan: jika hanya 1 pembayar dominan atau beberapa pembayar,
  // biaya tambahan dianggap ditanggung pembayar secara proporsional terhadap jumlah yang sudah dibayar
  // agar total `paid` seluruh peserta tetap sama dengan `grandTotal`.
  const entries = Array.from(participantMap.entries());
  const weights = entries.map(([, info]) => info.subtotalOwed);
  const extraShares = distributeProportional(totalExtra, weights);

  const paidWeights = entries.map(([, info]) => info.paid);
  const extraPaidShares =
    subtotal > 0 ? distributeProportional(totalExtra, paidWeights) : Array(entries.length).fill(0);

  const breakdowns: ParticipantBreakdown[] = entries.map(([participantId, info], index) => {
    const totalPaid = info.paid + extraPaidShares[index];
    const extraOwed = extraShares[index] ?? 0;
    const totalOwed = info.subtotalOwed + extraOwed;
    return {
      participantId,
      name: info.name,
      paid: totalPaid,
      subtotalOwed: info.subtotalOwed,
      extraOwed,
      totalOwed,
      net: totalPaid - totalOwed,
    };
  });

  const settlements = computeMinimalSettlements(breakdowns);

  return {
    subtotal,
    taxAmount,
    serviceChargeAmount,
    tipAmount,
    totalExtra,
    grandTotal,
    breakdowns,
    settlements,
  };
}
