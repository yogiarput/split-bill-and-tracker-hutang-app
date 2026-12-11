import { Calendar, Plus, Receipt, Trash2 } from 'lucide-react';
import type { BillSession } from '../types/splitbill';

interface HeaderBarProps {
  sessions: BillSession[];
  activeSession: BillSession;
  onSelectSession: (id: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (id: string) => void;
  onUpdateMeta: (patch: Partial<Pick<BillSession, 'title' | 'date'>>) => void;
}

export function HeaderBar({
  sessions,
  activeSession,
  onSelectSession,
  onCreateSession,
  onDeleteSession,
  onUpdateMeta,
}: HeaderBarProps) {
  return (
    <header className="border-b border-slate-200 bg-white/90 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
              <Receipt className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={activeSession.title}
                  onChange={(e) => onUpdateMeta({ title: e.target.value })}
                  placeholder="Nama acara / restoran..."
                  aria-label="Judul tagihan"
                  className="w-full max-w-xs truncate rounded-lg border border-transparent px-1.5 py-0.5 text-lg font-bold text-slate-900 hover:border-slate-200 focus:border-emerald-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="mt-0.5 flex items-center gap-2 px-1.5 text-xs text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                <input
                  type="date"
                  value={activeSession.date}
                  onChange={(e) => onUpdateMeta({ date: e.target.value })}
                  aria-label="Tanggal tagihan"
                  className="rounded border border-transparent bg-transparent text-xs text-slate-600 hover:border-slate-200 focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <select
                value={activeSession.id}
                onChange={(e) => onSelectSession(e.target.value)}
                aria-label="Pilih riwayat tagihan"
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 focus:border-emerald-500 focus:outline-none"
              >
                {sessions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title || 'Tanpa Judul'} ({s.date})
                  </option>
                ))}
              </select>

              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={() => onDeleteSession(activeSession.id)}
                  title="Hapus tagihan ini"
                  className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onCreateSession}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 active:scale-[0.99]"
            >
              <Plus className="h-4 w-4" />
              <span>Tagihan Baru</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
