import { useState } from 'react';
import { AlertTriangle, ArrowRight, Check, Copy, ReceiptText } from 'lucide-react';
import type { BillSession, BillSummary } from '../types/splitbill';
import { formatIDR, generateWhatsAppSummary } from '../utils/calculator';

interface SummaryPanelProps {
  bill: BillSession;
  summary: BillSummary;
}

export function SummaryPanel({ bill, summary }: SummaryPanelProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = generateWhatsAppSummary(bill, summary);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for environments without clipboard API permissions
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-semibold text-slate-900">Ringkasan Tagihan</h2>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            disabled={summary.grandTotal === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Tersalin!</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Salin WhatsApp</span>
              </>
            )}
          </button>
        </div>

        {summary.unassignedItemCount > 0 && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Ada <strong>{summary.unassignedItemCount} item</strong> senilai{' '}
              <strong>{formatIDR(summary.unassignedSubtotal)}</strong> yang belum dipilih
              pesertanya.
            </span>
          </div>
        )}

        <div className="space-y-2 border-b border-slate-100 pb-4 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal Item</span>
            <span className="font-medium text-slate-900">
              {formatIDR(summary.subtotal)}
            </span>
          </div>
          {summary.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Diskon</span>
              <span className="font-medium">-{formatIDR(summary.discountAmount)}</span>
            </div>
          )}
          {summary.serviceChargeAmount > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Service Charge</span>
              <span className="font-medium text-slate-900">
                {formatIDR(summary.serviceChargeAmount)}
              </span>
            </div>
          )}
          {summary.taxAmount > 0 && (
            <div className="flex justify-between text-slate-600">
              <span>Pajak</span>
              <span className="font-medium text-slate-900">
                {formatIDR(summary.taxAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between pt-2 text-base font-bold text-slate-900">
            <span>Grand Total</span>
            <span className="text-emerald-700">{formatIDR(summary.grandTotal)}</span>
          </div>
        </div>

        {/* Rincian per Orang */}
        <div className="mt-4">
          <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Rincian per Orang
          </h3>
          {summary.participantSummaries.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada peserta.</p>
          ) : (
            <div className="space-y-2.5">
              {summary.participantSummaries.map((ps) => (
                <div
                  key={ps.participant.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-3"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
                        style={{ backgroundColor: ps.participant.color }}
                      >
                        {ps.participant.name.charAt(0).toUpperCase()}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {ps.participant.name}
                      </span>
                    </div>
                    <span className="font-bold text-slate-900">
                      {formatIDR(ps.total)}
                    </span>
                  </div>

                  {ps.items.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-slate-200/70 pt-2 text-xs text-slate-600">
                      {ps.items.map((item) => (
                        <div key={item.itemId} className="flex justify-between gap-2">
                          <span className="truncate">
                            {item.itemName}
                            {item.splitCount > 1 ? ` (÷${item.splitCount})` : ''}
                          </span>
                          <span className="shrink-0">{formatIDR(item.shareAmount)}</span>
                        </div>
                      ))}
                      {(ps.discountShare > 0 ||
                        ps.serviceShare > 0 ||
                        ps.taxShare > 0) && (
                        <div className="flex justify-between gap-2 pt-0.5 text-slate-500">
                          <span>Pajak / Service / Diskon</span>
                          <span>
                            {formatIDR(ps.serviceShare + ps.taxShare - ps.discountShare)}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pelunasan */}
        {summary.settlements.length > 0 && (
          <div className="mt-5 border-t border-slate-100 pt-4">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Pelunasan (Transfer)
            </h3>
            <div className="space-y-2">
              {summary.settlements.map((s) => (
                <div
                  key={`${s.from.id}-${s.to.id}`}
                  className="flex items-center justify-between rounded-xl bg-emerald-50/70 px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-1.5 font-medium text-slate-800">
                    <span>{s.from.name}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{s.to.name}</span>
                  </div>
                  <span className="font-bold text-emerald-700">
                    {formatIDR(s.amount)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
