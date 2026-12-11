import { useState, type FormEvent } from 'react';
import type { Participant } from '../types/splitBill';

interface ExpenseItemFormProps {
  participants: Participant[];
  onAddItem: (item: {
    name: string;
    amount: number;
    payerId: string;
    participantIds: string[];
  }) => void;
}

export function ExpenseItemForm({ participants, onAddItem }: ExpenseItemFormProps) {
  const [name, setName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [selectedPayerId, setSelectedPayerId] = useState('');
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [error, setError] = useState('');

  const validPayerId = participants.some((p) => p.id === selectedPayerId)
    ? selectedPayerId
    : (participants[0]?.id ?? '');

  const involvedIds = participants
    .map((p) => p.id)
    .filter((id) => !excludedIds.includes(id));

  const toggleParticipant = (id: string) => {
    setExcludedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    if (error) setError('');
  };

  const selectAll = () => {
    setExcludedIds([]);
    if (error) setError('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const parsedAmount = Number(amountInput);

    if (!trimmedName) {
      setError('Nama item tidak boleh kosong.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Harga item harus lebih besar dari 0.');
      return;
    }
    if (!validPayerId) {
      setError('Pilih peserta yang membayar item ini.');
      return;
    }
    if (involvedIds.length === 0) {
      setError('Pilih minimal 1 peserta yang ikut menanggung item ini.');
      return;
    }

    onAddItem({
      name: trimmedName,
      amount: Math.round(parsedAmount),
      payerId: validPayerId,
      participantIds: involvedIds,
    });

    setName('');
    setAmountInput('');
    setExcludedIds([]);
    setError('');
  };

  const isDisabled = participants.length === 0;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
        2. Tambah Item Pengeluaran
      </h2>

      {isDisabled ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Tambahkan peserta terlebih dahulu sebelum mencatat item pengeluaran.
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="item-name"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Nama Item
              </label>
              <input
                id="item-name"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="mis. Nasi Goreng"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="item-amount"
                className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Harga (Rp)
              </label>
              <input
                id="item-amount"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                value={amountInput}
                onChange={(e) => {
                  setAmountInput(e.target.value);
                  if (error) setError('');
                }}
                placeholder="mis. 45000"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="item-payer"
              className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Dibayar Oleh
            </label>
            <select
              id="item-payer"
              value={validPayerId}
              onChange={(e) => setSelectedPayerId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            >
              {participants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Dibagi Ke ({involvedIds.length}/{participants.length} peserta)
              </span>
              {excludedIds.length > 0 && (
                <button
                  type="button"
                  onClick={selectAll}
                  className="cursor-pointer text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  Pilih Semua
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {participants.map((p) => {
                const isChecked = !excludedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleParticipant(p.id)}
                    aria-pressed={isChecked}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                      isChecked
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isChecked ? '✓ ' : ''}
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-[0.99]"
          >
            Tambah Item
          </button>
        </form>
      )}
    </section>
  );
}
