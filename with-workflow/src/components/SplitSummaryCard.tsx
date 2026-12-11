import { useState } from 'react';
import type { BillState, SplitSummary } from '../types/splitBill';
import { copyTextToClipboard } from '../utils/clipboard';
import { formatIDR } from '../utils/currency';
import { formatShareText } from '../utils/formatShareText';

interface SplitSummaryCardProps {
  state: BillState;
  summary: SplitSummary;
  onSaveToTracker: () => void;
}

export function SplitSummaryCard({
  state,
  summary,
  onSaveToTracker,
}: SplitSummaryCardProps) {
  const [copied, setCopied] = useState(false);
  const [savedToTracker, setSavedToTracker] = useState(false);

  const handleCopy = async () => {
    const text = formatShareText(state, summary);
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSave = () => {
    onSaveToTracker();
    setSavedToTracker(true);
    window.setTimeout(() => setSavedToTracker(false), 2500);
  };

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          Ringkasan Tagihan
        </h2>

        <button
          type="button"
          onClick={handleCopy}
          disabled={summary.grandTotal === 0}
          className="cursor-pointer rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {copied ? '✓ Tersalin!' : 'Salin Ringkasan (WA)'}
        </button>
      </div>

      {/* Ringkasan Total */}
      <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800/60">
        <div className="flex justify-between text-slate-600 dark:text-slate-400">
          <span>Subtotal Item</span>
          <span className="tabular-nums">{formatIDR(summary.subtotal)}</span>
        </div>
        {summary.taxAmount > 0 && (
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Pajak</span>
            <span className="tabular-nums">{formatIDR(summary.taxAmount)}</span>
          </div>
        )}
        {summary.serviceChargeAmount > 0 && (
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Service Charge</span>
            <span className="tabular-nums">{formatIDR(summary.serviceChargeAmount)}</span>
          </div>
        )}
        {summary.tipAmount > 0 && (
          <div className="flex justify-between text-slate-600 dark:text-slate-400">
            <span>Tip</span>
            <span className="tabular-nums">{formatIDR(summary.tipAmount)}</span>
          </div>
        )}
        <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900 dark:border-slate-700 dark:text-slate-100">
          <span>Total Tagihan</span>
          <span className="tabular-nums">{formatIDR(summary.grandTotal)}</span>
        </div>
      </div>

      {/* Rincian Per Peserta */}
      <div className="mt-5">
        <h3 className="mb-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
          Rincian Per Peserta
        </h3>
        {summary.breakdowns.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tambahkan peserta untuk melihat rincian.
          </p>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {summary.breakdowns.map((person) => (
              <li key={person.participantId} className="py-2.5 text-sm first:pt-0 last:pb-0">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-900 dark:text-slate-100">
                    {person.name}
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatIDR(person.totalOwed)}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Sudah bayar: {formatIDR(person.paid)}</span>
                  <span
                    className={
                      person.net > 0
                        ? 'font-medium text-emerald-600 dark:text-emerald-400'
                        : person.net < 0
                          ? 'font-medium text-rose-600 dark:text-rose-400'
                          : ''
                    }
                  >
                    {person.net > 0
                      ? `Terima ${formatIDR(person.net)}`
                      : person.net < 0
                        ? `Kurang ${formatIDR(Math.abs(person.net))}`
                        : 'Impas'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Siapa Bayar ke Siapa */}
      <div className="mt-5 border-t border-slate-200 pt-4 dark:border-slate-800">
        <h3 className="mb-2.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
          Siapa Bayar ke Siapa
        </h3>

        {summary.settlements.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {summary.grandTotal === 0
              ? 'Belum ada tagihan untuk dihitung.'
              : 'Semua peserta sudah impas, tidak ada transfer yang diperlukan.'}
          </p>
        ) : (
          <div className="space-y-3">
            <ul className="space-y-2">
              {summary.settlements.map((s) => (
                <li
                  key={`${s.fromId}-${s.toId}`}
                  className="flex items-center justify-between rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-sm dark:border-indigo-900/60 dark:bg-indigo-950/40"
                >
                  <span className="text-slate-800 dark:text-slate-200">
                    <strong className="font-semibold">{s.fromName}</strong>
                    <span className="mx-1.5 text-slate-400">→</span>
                    <strong className="font-semibold">{s.toName}</strong>
                  </span>
                  <span className="font-bold tabular-nums text-indigo-700 dark:text-indigo-300">
                    {formatIDR(s.amount)}
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleSave}
              className="w-full cursor-pointer rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
            >
              {savedToTracker ? '✓ Tersimpan ke Tracker Hutang!' : 'Simpan ke Tracker Hutang'}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
