import { useState, type FormEvent } from 'react';
import { Crown, UserPlus, Users, X } from 'lucide-react';
import type { Participant } from '../types/splitbill';

interface ParticipantManagerProps {
  participants: Participant[];
  payerId: string;
  onAddParticipant: (name: string) => void;
  onRemoveParticipant: (id: string) => void;
}

export function ParticipantManager({
  participants,
  payerId,
  onAddParticipant,
  onRemoveParticipant,
}: ParticipantManagerProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    onAddParticipant(trimmed);
    setName('');
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Peserta Patungan ({participants.length})
          </h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Tambah nama teman (misal: Budi)..."
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={!name.trim()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <UserPlus className="h-4 w-4" />
          <span>Tambah</span>
        </button>
      </form>

      {participants.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          Belum ada peserta. Tambahkan minimal 1 orang untuk mulai membagi tagihan.
        </p>
      ) : (
        <div className="mt-3.5 flex flex-wrap gap-2">
          {participants.map((p) => {
            const isPayer = p.id === payerId;
            return (
              <div
                key={p.id}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-2.5 text-sm font-medium text-slate-800"
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: p.color }}
                >
                  {p.name.charAt(0).toUpperCase()}
                </span>
                <span>{p.name}</span>
                {isPayer && (
                  <span
                    title="Pembayar tagihan"
                    className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800"
                  >
                    <Crown className="h-3 w-3" />
                    Bayar
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveParticipant(p.id)}
                  aria-label={`Hapus ${p.name}`}
                  className="rounded-full p-0.5 text-slate-400 transition hover:bg-rose-100 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
