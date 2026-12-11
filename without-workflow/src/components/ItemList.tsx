import { useState, type FormEvent } from 'react';
import { AlertCircle, Check, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { BillItem, Participant } from '../types/splitbill';
import { formatIDR } from '../utils/calculator';

interface ItemListProps {
  items: BillItem[];
  participants: Participant[];
  onAddItem: (item: Omit<BillItem, 'id'>) => void;
  onUpdateItem: (id: string, patch: Partial<BillItem>) => void;
  onRemoveItem: (id: string) => void;
}

export function ItemList({
  items,
  participants,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
}: ItemListProps) {
  const [name, setName] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [qtyInput, setQtyInput] = useState('1');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const price = Number(priceInput);
    const quantity = Math.max(1, Math.floor(Number(qtyInput) || 1));

    if (!trimmed || Number.isNaN(price) || price <= 0) return;

    onAddItem({
      name: trimmed,
      price,
      quantity,
      sharedBy: participants.map((p) => p.id),
    });

    setName('');
    setPriceInput('');
    setQtyInput('1');
  };

  const toggleParticipant = (item: BillItem, participantId: string) => {
    const exists = item.sharedBy.includes(participantId);
    const nextSharedBy = exists
      ? item.sharedBy.filter((id) => id !== participantId)
      : [...item.sharedBy, participantId];
    onUpdateItem(item.id, { sharedBy: nextSharedBy });
  };

  const selectAllParticipants = (item: BillItem) => {
    const allSelected =
      participants.length > 0 &&
      participants.every((p) => item.sharedBy.includes(p.id));
    onUpdateItem(item.id, {
      sharedBy: allSelected ? [] : participants.map((p) => p.id),
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Daftar Pesanan ({items.length})
          </h2>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 gap-2 sm:grid-cols-12"
      >
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama menu / item..."
          className="sm:col-span-5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
        />
        <div className="relative sm:col-span-4">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-400">
            Rp
          </span>
          <input
            type="number"
            min="0"
            step="100"
            value={priceInput}
            onChange={(e) => setPriceInput(e.target.value)}
            placeholder="Harga satuan"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
        </div>
        <div className="flex gap-2 sm:col-span-3">
          <input
            type="number"
            min="1"
            value={qtyInput}
            onChange={(e) => setQtyInput(e.target.value)}
            aria-label="Jumlah"
            title="Jumlah (Qty)"
            className="w-16 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-center text-sm text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!name.trim() || !priceInput || Number(priceInput) <= 0}
            className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>Item</span>
          </button>
        </div>
      </form>

      {items.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-sm text-slate-500">
          Belum ada item pesanan. Tambahkan menu dari struk di atas.
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((item) => {
            const total = Math.round(item.price * item.quantity);
            const validSharedCount = item.sharedBy.filter((id) =>
              participants.some((p) => p.id === id)
            ).length;
            const allSelected =
              participants.length > 0 && validSharedCount === participants.length;

            return (
              <div
                key={item.id}
                className={`rounded-xl border p-3.5 transition ${
                  validSharedCount === 0
                    ? 'border-amber-300 bg-amber-50/40'
                    : 'border-slate-200 bg-slate-50/50'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="font-semibold text-slate-900">
                        {item.name}
                      </span>
                      <span className="text-xs text-slate-500">
                        {item.quantity} × {formatIDR(item.price)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">
                      {formatIDR(total)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Hapus ${item.name}`}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-100 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {participants.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => selectAllParticipants(item)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                        allSelected
                          ? 'border-slate-800 bg-slate-800 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      Semua
                    </button>

                    {participants.map((p) => {
                      const selected = item.sharedBy.includes(p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => toggleParticipant(item, p.id)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                            selected
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                          }`}
                        >
                          {selected && <Check className="h-3 w-3 text-emerald-600" />}
                          <span>{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {validSharedCount === 0 && (
                  <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-amber-700">
                    <AlertCircle className="h-3.5 w-3.5" />
                    <span>Pilih minimal 1 peserta untuk item ini</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
