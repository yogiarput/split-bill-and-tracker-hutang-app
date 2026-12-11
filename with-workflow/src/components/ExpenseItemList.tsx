import type { ExpenseItem, Participant } from '../types/splitBill';
import { formatIDR } from '../utils/currency';

interface ExpenseItemListProps {
  items: ExpenseItem[];
  participants: Participant[];
  onRemoveItem: (id: string) => void;
}

export function ExpenseItemList({
  items,
  participants,
  onRemoveItem,
}: ExpenseItemListProps) {
  const nameMap = new Map(participants.map((p) => [p.id, p.name]));

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
        Daftar Item ({items.length})
      </h2>

      {items.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Belum ada item pengeluaran yang dicatat.
        </p>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {items.map((item) => {
            const payerName = nameMap.get(item.payerId) ?? 'Tidak diketahui';
            const involvedNames = item.participantIds
              .map((id) => nameMap.get(id))
              .filter((name): name is string => Boolean(name));

            return (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {item.name}
                    </p>
                    <p className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatIDR(item.amount)}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Dibayar <span className="font-medium text-slate-700 dark:text-slate-300">{payerName}</span>
                    {' · '}
                    Dibagi ke:{' '}
                    {involvedNames.length === participants.length
                      ? 'Semua peserta'
                      : involvedNames.join(', ')}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label={`Hapus item ${item.name}`}
                  className="cursor-pointer rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                >
                  <svg className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                    <path
                      fillRule="evenodd"
                      d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
