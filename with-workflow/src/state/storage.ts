import type { BillState, ExtraCharge } from '../types/splitBill';

const STORAGE_KEY = 'split_bill_state_v1';

const createDefaultCharge = (value = 0): ExtraCharge => ({
  enabled: false,
  mode: 'percent',
  value,
});

export function createDefaultBillState(): BillState {
  return {
    title: '',
    participants: [],
    items: [],
    tax: createDefaultCharge(11),
    serviceCharge: createDefaultCharge(5),
    tip: createDefaultCharge(0),
  };
}

function isValidCharge(value: unknown): value is ExtraCharge {
  if (!value || typeof value !== 'object') return false;
  const charge = value as Record<string, unknown>;
  return (
    typeof charge.enabled === 'boolean' &&
    (charge.mode === 'percent' || charge.mode === 'fixed') &&
    typeof charge.value === 'number' &&
    Number.isFinite(charge.value) &&
    charge.value >= 0
  );
}

export function loadBillState(): BillState {
  const fallback = createDefaultBillState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;

    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    const data = parsed as Record<string, unknown>;
    const participants = Array.isArray(data.participants)
      ? data.participants.filter(
          (p): p is BillState['participants'][number] =>
            Boolean(p) &&
            typeof p === 'object' &&
            typeof (p as { id?: unknown }).id === 'string' &&
            typeof (p as { name?: unknown }).name === 'string',
        )
      : [];

    const validParticipantIds = new Set(participants.map((p) => p.id));

    const items = Array.isArray(data.items)
      ? data.items.filter((item): item is BillState['items'][number] => {
          if (!item || typeof item !== 'object') return false;
          const obj = item as Record<string, unknown>;
          return (
            typeof obj.id === 'string' &&
            typeof obj.name === 'string' &&
            typeof obj.amount === 'number' &&
            Number.isFinite(obj.amount) &&
            obj.amount > 0 &&
            typeof obj.payerId === 'string' &&
            validParticipantIds.has(obj.payerId) &&
            Array.isArray(obj.participantIds) &&
            obj.participantIds.every((id) => typeof id === 'string' && validParticipantIds.has(id))
          );
        })
      : [];

    return {
      title: typeof data.title === 'string' ? data.title : '',
      participants,
      items,
      tax: isValidCharge(data.tax) ? data.tax : fallback.tax,
      serviceCharge: isValidCharge(data.serviceCharge) ? data.serviceCharge : fallback.serviceCharge,
      tip: isValidCharge(data.tip) ? data.tip : fallback.tip,
    };
  } catch {
    return fallback;
  }
}

export function saveBillState(state: BillState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Abaikan error kuota/privasi localStorage agar aplikasi tetap berjalan
  }
}

export function clearBillState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Abaikan error kuota/privasi localStorage
  }
}
