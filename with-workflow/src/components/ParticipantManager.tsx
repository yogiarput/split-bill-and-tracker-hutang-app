import { useState, type FormEvent } from 'react';
import type { Participant } from '../types/splitBill';

interface ParticipantManagerProps {
  participants: Participant[];
  onAdd: (name: string) => void;
  onRemove: (id: string) => void;
}

export function ParticipantManager({
  participants,
  onAdd,
  onRemove,
}: ParticipantManagerProps) {
  const [nameInput, setNameInput] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();

    if (!trimmed) {
      setError('Nama peserta tidak boleh kosong.');
      return;
    }

    const isDuplicate = participants.some(
      (p) => p.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (isDuplicate) {
      setError('Peserta dengan nama ini sudah ada.');
      return;
    }

    onAdd(trimmed);
    setNameInput('');
    setError('');
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          1. Peserta ({participants.length})
        </h2>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={nameInput}
          onChange={(e) => {
            setNameInput(e.target.value);
            if (error) setError('');
          }}
          placeholder="Nama peserta (mis. Andi)"
          aria-label="Nama peserta"
          className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder-slate-500"
        />
        <button
          type="submit"
          className="cursor-pointer rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-[0.99]"
        >
          Tambah
        </button>
      </form>

      {error && (
        <p className="mt-2 text-xs text-rose-600 dark:text-rose-400" role="alert">
          {error}
        </p>
      )}

      {participants.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">
          Belum ada peserta. Tambahkan minimal 1 peserta untuk mulai mencatat tagihan.
        </p>
      ) : (
        <ul className="mt-4 flex flex-wrap gap-2">
          {participants.map((participant) => (
            <li
              key={participant.id}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-100 py-1.5 pl-3.5 pr-2 text-sm font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <span>{participant.name}</span>
              <button
                type="button"
                onClick={() => onRemove(participant.id)}
                aria-label={`Hapus ${participant.name}`}
                className="cursor-pointer rounded-full p-1 text-slate-500 transition hover:bg-rose-100 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor">
                  <path
                    fillRule="evenodd"
                    d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                    clipRule="evenodd"
                  />
                </svg>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
