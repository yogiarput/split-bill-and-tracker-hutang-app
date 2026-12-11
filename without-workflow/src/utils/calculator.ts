import type {
  BillSession,
  BillSummary,
  ChargeConfig,
  ParticipantSummary,
  SettlementTransfer,
} from '../types/splitbill';

export function formatIDR(amount: number): string {
  const rounded = Math.round(amount);
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(rounded);
}

function calculateCharge(base: number, config: ChargeConfig): number {
  if (base <= 0 || config.value <= 0) return 0;
  if (config.type === 'percent') {
    return Math.round(base * (config.value / 100));
  }
  return Math.round(config.value);
}

/**
 * Distributes an integer `totalAmount` across `weights` using largest-remainder
 * (Hamilton) rounding so the sum of allocated shares equals `totalAmount`.
 */
function distributeProportionally(totalAmount: number, weights: number[]): number[] {
  if (weights.length === 0) return [];
  if (totalAmount === 0) return weights.map(() => 0);

  const totalWeight = weights.reduce((acc, w) => acc + w, 0);
  if (totalWeight <= 0) {
    return weights.map(() => 0);
  }

  const exactShares = weights.map((w) => (totalAmount * w) / totalWeight);
  const floored = exactShares.map((s) => Math.floor(s));
  let remainder = totalAmount - floored.reduce((acc, v) => acc + v, 0);

  const remainders = exactShares
    .map((s, idx) => ({ idx, frac: s - floored[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainders.length && remainder > 0; i++) {
    floored[remainders[i].idx] += 1;
    remainder -= 1;
  }

  return floored;
}

export function calculateBillSummary(bill: BillSession): BillSummary {
  const participantMap = new Map(bill.participants.map((p) => [p.id, p]));

  const perParticipantSubtotal = new Map<string, number>();
  const perParticipantItems = new Map<string, ParticipantSummary['items']>();
  for (const p of bill.participants) {
    perParticipantSubtotal.set(p.id, 0);
    perParticipantItems.set(p.id, []);
  }

  let subtotal = 0;
  let assignedSubtotal = 0;
  let unassignedSubtotal = 0;
  let unassignedItemCount = 0;

  for (const item of bill.items) {
    const itemTotal = Math.max(0, Math.round(item.price * item.quantity));
    subtotal += itemTotal;

    const validSharedBy = item.sharedBy.filter((id) => participantMap.has(id));
    if (validSharedBy.length === 0) {
      unassignedSubtotal += itemTotal;
      unassignedItemCount += 1;
      continue;
    }

    assignedSubtotal += itemTotal;
    const baseShare = Math.floor(itemTotal / validSharedBy.length);
    const remainder = itemTotal - baseShare * validSharedBy.length;

    validSharedBy.forEach((participantId, idx) => {
      const share = baseShare + (idx < remainder ? 1 : 0);
      perParticipantSubtotal.set(
        participantId,
        (perParticipantSubtotal.get(participantId) ?? 0) + share
      );
      perParticipantItems.get(participantId)?.push({
        itemId: item.id,
        itemName: item.quantity > 1 ? `${item.name} (x${item.quantity})` : item.name,
        shareAmount: share,
        splitCount: validSharedBy.length,
      });
    });
  }

  const discountAmount = Math.min(subtotal, calculateCharge(subtotal, bill.discount));
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const serviceChargeAmount = calculateCharge(afterDiscount, bill.serviceCharge);
  const taxBase = afterDiscount + serviceChargeAmount;
  const taxAmount = calculateCharge(taxBase, bill.tax);
  const grandTotal = afterDiscount + serviceChargeAmount + taxAmount;

  // Compute proportional charges for assigned subtotal so totals match accurately
  const assignedDiscount = Math.min(
    assignedSubtotal,
    subtotal > 0 ? Math.round((discountAmount * assignedSubtotal) / subtotal) : 0
  );
  const assignedAfterDiscount = Math.max(0, assignedSubtotal - assignedDiscount);
  const assignedService =
    afterDiscount > 0
      ? Math.round((serviceChargeAmount * assignedAfterDiscount) / afterDiscount)
      : 0;
  const assignedTax =
    taxBase > 0
      ? Math.round((taxAmount * (assignedAfterDiscount + assignedService)) / taxBase)
      : 0;

  const weights = bill.participants.map((p) => perParticipantSubtotal.get(p.id) ?? 0);
  const discountShares = distributeProportionally(assignedDiscount, weights);
  const serviceShares = distributeProportionally(assignedService, weights);
  const taxShares = distributeProportionally(assignedTax, weights);

  const participantSummaries: ParticipantSummary[] = bill.participants.map((p, idx) => {
    const pSub = weights[idx];
    const dShare = discountShares[idx] ?? 0;
    const sShare = serviceShares[idx] ?? 0;
    const tShare = taxShares[idx] ?? 0;
    const total = Math.max(0, pSub - dShare + sShare + tShare);

    return {
      participant: p,
      subtotal: pSub,
      discountShare: dShare,
      serviceShare: sShare,
      taxShare: tShare,
      total,
      items: perParticipantItems.get(p.id) ?? [],
    };
  });

  const payer = participantMap.get(bill.payerId);
  const settlements: SettlementTransfer[] = [];

  if (payer) {
    for (const ps of participantSummaries) {
      if (ps.participant.id !== payer.id && ps.total > 0) {
        settlements.push({
          from: ps.participant,
          to: payer,
          amount: ps.total,
        });
      }
    }
  }

  return {
    subtotal,
    assignedSubtotal,
    unassignedSubtotal,
    unassignedItemCount,
    discountAmount,
    serviceChargeAmount,
    taxAmount,
    grandTotal,
    participantSummaries,
    settlements,
  };
}

export function generateWhatsAppSummary(bill: BillSession, summary: BillSummary): string {
  const lines: string[] = [];
  const payer = bill.participants.find((p) => p.id === bill.payerId);

  lines.push(`🧾 *${bill.title || 'Patungan'}*`);
  if (bill.date) {
    lines.push(`📅 ${bill.date}`);
  }
  lines.push('');
  lines.push(`Subtotal: ${formatIDR(summary.subtotal)}`);
  if (summary.discountAmount > 0) {
    lines.push(`Diskon: -${formatIDR(summary.discountAmount)}`);
  }
  if (summary.serviceChargeAmount > 0) {
    lines.push(`Service: ${formatIDR(summary.serviceChargeAmount)}`);
  }
  if (summary.taxAmount > 0) {
    lines.push(`Pajak: ${formatIDR(summary.taxAmount)}`);
  }
  lines.push(`*Grand Total: ${formatIDR(summary.grandTotal)}*`);
  lines.push('');
  lines.push('👥 *Rincian per Orang:*');

  for (const ps of summary.participantSummaries) {
    const isPayer = payer && ps.participant.id === payer.id;
    lines.push(
      `• ${ps.participant.name}${isPayer ? ' (Pembayar)' : ''}: *${formatIDR(ps.total)}*`
    );
  }

  if (summary.settlements.length > 0 && payer) {
    lines.push('');
    lines.push(`💸 *Transfer ke ${payer.name}:*`);
    for (const s of summary.settlements) {
      lines.push(`• ${s.from.name} → ${s.to.name}: *${formatIDR(s.amount)}*`);
    }
  }

  return lines.join('\n');
}
