import { useMemo, useState, type FormEvent } from 'react';
import type { DebtEntry, DebtStatus } from '../types/debtTracker';
import { copyTextToClipboard } from '../utils/clipboard';
import { formatIDR } from '../utils/currency';
import {
  formatDebtShareText,
  getDebtPaidAmount,
  getDebtRemainingAmount,
  getDebtStatus,
  summarizeDebtsByPerson,
} from '../utils/debtTracker';
import { getTodayISODate } from '../utils/id';

interface DebtTrackerTabProps {
  debts: DebtEntry[];
  onAddManualDebt: (entry: {
    billTitle: string;
    fromName: string;
    toName: string;
    amount: number;
  }) => void;
  onAddPayment: (
    debtId: string,
    payment: { amount: number; date: string; note?: string },
  ) => void;
  onMarkPaid: (debtId: string) => void;
  onRemoveDebt: (debtId: string) => void;
  onClearPaidDebts: () => void;
}

const STATUS_LABELS: Record<DebtStatus, string> = {
  unpaid: 'Belum Lunas',
  partial: 'Sebagian',
  paid: 'Lunas',
};

const STATUS_CLASSES: Record<DebtStatus, string> = {
  unpaid:
    'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300',
  partial:
    'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300',
  paid:
    'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300',
};

export function DebtTrackerTab({
  debts,
  onAddManualDebt,
  onAddPayment,
  onMarkPaid,
  onRemoveDebt,
  onClearPaidDebts,
}: DebtTrackerTabProps) {
  // Form tambah hutang manual
  const [fromName, setFromName] = useState('');
  const [toName, setToName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [billTitle, setBillTitle] = useState('');
  const [formError, setFormError] = useState('');

  // Filter & pencarian
  const [statusFilter, setStatusFilter] = useState<'all' | DebtStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // State cicilan per kartu
  const [activePaymentDebtId, setActivePaymentDebtId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(getTodayISODate());
  const [paymentNote, setPaymentNote] = useState('');
  const [paymentError, setPaymentError] = useState('');

  const [copied, setCopied] = useState(false);

  const personSummaries = useMemo(() => summarizeDebtsByPerson(debts), [debts]);

  const totals = useMemo(() => {
    let activeRemaining = 0;
    let totalPaid = 0;
    let paidCount = 0;

    for (const debt of debts) {
      const remaining = getDebtRemainingAmount(debt);
      activeRemaining += remaining;
      totalPaid += getDebtPaidAmount(debt);
      if (remaining === 0) paidCount += 1;
    }

    return { activeRemaining, totalPaid, paidCount };
  }, [debts]);

  const filteredDebts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return debts.filter((debt) => {
      const status = getDebtStatus(debt);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!query) return true;
      return (
        debt.fromName.toLowerCase().includes(query) ||
        debt.toName.toLowerCase().includes(query) ||
        debt.billTitle.toLowerCase().includes(query)
      );
    });
  }, [debts, statusFilter, searchQuery]);

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanFrom = fromName.trim();
    const cleanTo = toName.trim();
    const parsedAmount = Number(amountInput);

    if (!cleanFrom || !cleanTo) {
      setFormError('Nama penghutang dan penerima wajib diisi.');
      return;
    }
    if (cleanFrom.toLowerCase() === cleanTo.toLowerCase()) {
      setFormError('Penghutang dan penerima tidak boleh orang yang sama.');
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setFormError('Nominal hutang harus lebih besar dari 0.');
      return;
    }

    onAddManualDebt({
      billTitle: billTitle.trim() || 'Catatan Manual',
      fromName: cleanFrom,
      toName: cleanTo,
      amount: Math.round(parsedAmount),
    });

    setFromName('');
    setToName('');
    setAmountInput('');
    setBillTitle('');
    setFormError('');
  };

  const openPaymentForm = (debt: DebtEntry) => {
    const remaining = getDebtRemainingAmount(debt);
    setActivePaymentDebtId(debt.id);
    setPaymentAmount(String(remaining));
    setPaymentDate(getTodayISODate());
    setPaymentNote('');
    setPaymentError('');
  };

  const handlePaymentSubmit = (e: FormEvent, debt: DebtEntry) => {
    e.preventDefault();
    const remaining = getDebtRemainingAmount(debt);
    const parsed = Number(paymentAmount);

    if (!Number.isFinite(parsed) || parsed <= 0) {
      setPaymentError('Nominal pembayaran harus lebih dari 0.');
      return;
    }
    if (Math.round(parsed) > remaining) {
      setPaymentError(`Maksimal sisa hutang adalah ${formatIDR(remaining)}.`);
      return;
    }

    onAddPayment(debt.id, {
      amount: Math.round(parsed),
      date: paymentDate || getTodayISODate(),
      note: paymentNote.trim() || undefined,
    });

    setActivePaymentDebtId(null);
    setPaymentAmount('');
    setPaymentNote('');
    setPaymentError('');
  };

  const handleCopySummary = async () => {
    const text = formatDebtShareText(debts, personSummaries);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="space-y-6">
      {/* Kartu Statistik Global */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Hutang Aktif
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatIDR(totals.activeRemaining)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Sudah Dibayar
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatIDR(totals.totalPaid)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Catatan Tersimpan
          </p>
          <p className="mt-1 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {debts.length}{' '}
            <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
              ({totals.paidCount} lunas)
            </span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Kolom Kiri: Form Manual & Ringkasan Per Orang */}
        <div className="space-y-6 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="mb-3 text-lg font-semibold text-slate-900 dark:text-slate-100">
              Tambah Hutang Manual
            </h2>
            <form onSubmit={handleManualSubmit} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="debt-from"
                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Yang Berhutang
                  </label>
                  <input
                    id="debt-from"
                    type="text"
                    value={fromName}
                    onChange={(e) => {
                      setFromName(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="mis. Budi"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="debt-to"
                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Kepada (Penerima)
                  </label>
                  <input
                    id="debt-to"
                    type="text"
                    value={toName}
                    onChange={(e) => {
                      setToName(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="mis. Andi"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="debt-amount"
                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Nominal (Rp)
                  </label>
                  <input
                    id="debt-amount"
                    type="number"
                    min={1}
                    step={1}
                    inputMode="numeric"
                    value={amountInput}
                    onChange={(e) => {
                      setAmountInput(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="mis. 50000"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="debt-title"
                    className="mb-1 block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Keterangan (Opsional)
                  </label>
                  <input
                    id="debt-title"
                    type="text"
                    value={billTitle}
                    onChange={(e) => setBillTitle(e.target.value)}
                    placeholder="mis. Kopi Sore"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  />
                </div>
              </div>

              {formError && (
                <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="w-full cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                Tambah Catatan Hutang
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Ringkasan Per Orang
              </h2>
              <button
                type="button"
                onClick={handleCopySummary}
                disabled={debts.length === 0}
                className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied ? '✓ Tersalin!' : 'Salin (WA)'}
              </button>
            </div>

            {personSummaries.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Tidak ada sisa hutang aktif saat ini.
              </p>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {personSummaries.map((person) => (
                  <li key={person.name} className="py-2.5 text-sm first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {person.name}
                      </span>
                      <span
                        className={`font-bold tabular-nums ${
                          person.netBalance < 0
                            ? 'text-rose-600 dark:text-rose-400'
                            : person.netBalance > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {person.netBalance < 0
                          ? `Hutang ${formatIDR(Math.abs(person.netBalance))}`
                          : person.netBalance > 0
                            ? `Piutang ${formatIDR(person.netBalance)}`
                            : 'Impas'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Harus bayar: {formatIDR(person.totalOwedToOthers)} · Akan terima:{' '}
                      {formatIDR(person.totalOwedByOthers)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Kolom Kanan: Daftar Catatan Hutang */}
        <div className="lg:col-span-7">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Daftar Hutang ({filteredDebts.length})
              </h2>

              {totals.paidCount > 0 && (
                <button
                  type="button"
                  onClick={onClearPaidDebts}
                  className="cursor-pointer rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Hapus yang Lunas ({totals.paidCount})
                </button>
              )}
            </div>

            <div className="mb-4 flex flex-col gap-2.5 sm:flex-row">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama orang atau acara..."
                aria-label="Cari hutang"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />

              <div className="flex flex-wrap gap-1.5">
                {(['all', 'unpaid', 'partial', 'paid'] as const).map((status) => {
                  const label = status === 'all' ? 'Semua' : STATUS_LABELS[status];
                  const active = statusFilter === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredDebts.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                {debts.length === 0
                  ? 'Belum ada catatan hutang. Simpan dari tab Split Bill atau tambah secara manual.'
                  : 'Tidak ada catatan hutang yang cocok dengan filter.'}
              </p>
            ) : (
              <ul className="space-y-3">
                {filteredDebts.map((debt) => {
                  const status = getDebtStatus(debt);
                  const paidAmount = getDebtPaidAmount(debt);
                  const remaining = getDebtRemainingAmount(debt);
                  const progressPct = Math.min(
                    100,
                    Math.round((paidAmount / debt.originalAmount) * 100),
                  );
                  const isPaymentOpen = activePaymentDebtId === debt.id;

                  return (
                    <li
                      key={debt.id}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${STATUS_CLASSES[status]}`}
                            >
                              {STATUS_LABELS[status]}
                            </span>
                            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {debt.billTitle} · {debt.createdAt}
                            </span>
                          </div>
                          <p className="mt-1.5 text-sm text-slate-800 dark:text-slate-200">
                            <strong className="font-semibold">{debt.fromName}</strong>
                            <span className="mx-1.5 text-slate-400">→</span>
                            <strong className="font-semibold">{debt.toName}</strong>
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-base font-bold tabular-nums text-slate-900 dark:text-slate-100">
                            {remaining === 0 ? formatIDR(debt.originalAmount) : formatIDR(remaining)}
                          </p>
                          {status !== 'unpaid' && (
                            <p className="text-xs tabular-nums text-slate-500 dark:text-slate-400">
                              dari {formatIDR(debt.originalAmount)}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Progress Bar */}
                      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full transition-all ${
                            status === 'paid' ? 'bg-emerald-500' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>

                      {/* Riwayat Cicilan */}
                      {debt.payments.length > 0 && (
                        <div className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                          <p className="mb-1 font-medium text-slate-600 dark:text-slate-300">
                            Riwayat Pembayaran:
                          </p>
                          <ul className="space-y-1 text-slate-500 dark:text-slate-400">
                            {debt.payments.map((p) => (
                              <li key={p.id} className="flex justify-between gap-2">
                                <span>
                                  {p.date}
                                  {p.note ? ` — ${p.note}` : ''}
                                </span>
                                <span className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                                  +{formatIDR(p.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Form Cicilan Inline */}
                      {isPaymentOpen && remaining > 0 && (
                        <form
                          onSubmit={(e) => handlePaymentSubmit(e, debt)}
                          className="mt-3 space-y-2.5 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/30"
                        >
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <input
                              type="number"
                              min={1}
                              max={remaining}
                              step={1}
                              value={paymentAmount}
                              onChange={(e) => {
                                setPaymentAmount(e.target.value);
                                if (paymentError) setPaymentError('');
                              }}
                              placeholder="Nominal bayar"
                              aria-label="Nominal cicilan"
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            />
                            <input
                              type="date"
                              value={paymentDate}
                              onChange={(e) => setPaymentDate(e.target.value)}
                              aria-label="Tanggal pembayaran"
                              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            />
                          </div>
                          <input
                            type="text"
                            value={paymentNote}
                            onChange={(e) => setPaymentNote(e.target.value)}
                            placeholder="Catatan (opsional, mis. Transfer BCA)"
                            aria-label="Catatan pembayaran"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                          {paymentError && (
                            <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
                              {paymentError}
                            </p>
                          )}
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setActivePaymentDebtId(null)}
                              className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                            >
                              Batal
                            </button>
                            <button
                              type="submit"
                              className="cursor-pointer rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                            >
                              Simpan Pembayaran
                            </button>
                          </div>
                        </form>
                      )}

                      {/* Tombol Aksi */}
                      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
                        {remaining > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => openPaymentForm(debt)}
                              className="cursor-pointer rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-300"
                            >
                              Catat Cicilan
                            </button>
                            <button
                              type="button"
                              onClick={() => onMarkPaid(debt.id)}
                              className="cursor-pointer rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700"
                            >
                              Tandai Lunas
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => onRemoveDebt(debt.id)}
                          className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                        >
                          Hapus
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
