import { useEffect, useMemo, useState } from 'react';
import { ChargesAndPayer } from './components/ChargesAndPayer';
import { HeaderBar } from './components/HeaderBar';
import { ItemList } from './components/ItemList';
import { ParticipantManager } from './components/ParticipantManager';
import { SummaryPanel } from './components/SummaryPanel';
import type { BillItem, BillSession, Participant } from './types/splitbill';
import { calculateBillSummary } from './utils/calculator';

const STORAGE_SESSIONS_KEY = 'splitbill_sessions_v1';
const STORAGE_ACTIVE_ID_KEY = 'splitbill_active_id_v1';

const AVATAR_COLORS = [
  '#059669',
  '#2563eb',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#db2777',
  '#4f46e5',
];

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function createSampleSession(): BillSession {
  const p1: Participant = { id: 'p-andi', name: 'Andi', color: AVATAR_COLORS[0] };
  const p2: Participant = { id: 'p-budi', name: 'Budi', color: AVATAR_COLORS[1] };
  const p3: Participant = { id: 'p-citra', name: 'Citra', color: AVATAR_COLORS[2] };

  return {
    id: createId(),
    title: 'Makan Malam Bareng',
    date: todayISO(),
    participants: [p1, p2, p3],
    items: [
      {
        id: 'i-1',
        name: 'Nasi Goreng Spesial',
        price: 45000,
        quantity: 2,
        sharedBy: [p1.id, p2.id],
      },
      {
        id: 'i-2',
        name: 'Ayam Bakar Madu',
        price: 52000,
        quantity: 1,
        sharedBy: [p3.id],
      },
      {
        id: 'i-3',
        name: 'Kentang Goreng (Sharing)',
        price: 30000,
        quantity: 1,
        sharedBy: [p1.id, p2.id, p3.id],
      },
      {
        id: 'i-4',
        name: 'Es Teh Manis',
        price: 10000,
        quantity: 3,
        sharedBy: [p1.id, p2.id, p3.id],
      },
    ],
    discount: { type: 'fixed', value: 0 },
    serviceCharge: { type: 'percent', value: 5 },
    tax: { type: 'percent', value: 10 },
    payerId: p1.id,
    updatedAt: Date.now(),
  };
}

function createEmptySession(index: number): BillSession {
  return {
    id: createId(),
    title: `Tagihan #${index}`,
    date: todayISO(),
    participants: [],
    items: [],
    discount: { type: 'fixed', value: 0 },
    serviceCharge: { type: 'percent', value: 0 },
    tax: { type: 'percent', value: 10 },
    payerId: '',
    updatedAt: Date.now(),
  };
}

function loadInitialSessions(): BillSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_SESSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore corrupted storage and fall back to sample session
  }
  return [createSampleSession()];
}

export function App() {
  const [sessions, setSessions] = useState<BillSession[]>(loadInitialSessions);
  const [activeId, setActiveId] = useState<string>(() => {
    const saved = localStorage.getItem(STORAGE_ACTIVE_ID_KEY);
    if (saved && sessions.some((s) => s.id === saved)) {
      return saved;
    }
    return sessions[0].id;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SESSIONS_KEY, JSON.stringify(sessions));
      localStorage.setItem(STORAGE_ACTIVE_ID_KEY, activeId);
    } catch {
      // Ignore storage quota errors
    }
  }, [sessions, activeId]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeId) ?? sessions[0],
    [sessions, activeId]
  );

  const summary = useMemo(
    () => calculateBillSummary(activeSession),
    [activeSession]
  );

  const updateActiveSession = (updater: (prev: BillSession) => BillSession) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === activeSession.id
          ? { ...updater(s), updatedAt: Date.now() }
          : s
      )
    );
  };

  const handleCreateSession = () => {
    const next = createEmptySession(sessions.length + 1);
    setSessions((prev) => [next, ...prev]);
    setActiveId(next.id);
  };

  const handleDeleteSession = (id: string) => {
    if (sessions.length <= 1) return;
    const remaining = sessions.filter((s) => s.id !== id);
    setSessions(remaining);
    if (activeId === id) {
      setActiveId(remaining[0].id);
    }
  };

  const handleAddParticipant = (name: string) => {
    updateActiveSession((s) => {
      const newParticipant: Participant = {
        id: createId(),
        name,
        color: AVATAR_COLORS[s.participants.length % AVATAR_COLORS.length],
      };
      return {
        ...s,
        participants: [...s.participants, newParticipant],
        payerId: s.payerId || newParticipant.id,
      };
    });
  };

  const handleRemoveParticipant = (id: string) => {
    updateActiveSession((s) => {
      const nextParticipants = s.participants.filter((p) => p.id !== id);
      const nextPayerId =
        s.payerId === id ? nextParticipants[0]?.id ?? '' : s.payerId;
      return {
        ...s,
        participants: nextParticipants,
        payerId: nextPayerId,
        items: s.items.map((item) => ({
          ...item,
          sharedBy: item.sharedBy.filter((pid) => pid !== id),
        })),
      };
    });
  };

  const handleAddItem = (item: Omit<BillItem, 'id'>) => {
    updateActiveSession((s) => ({
      ...s,
      items: [...s.items, { ...item, id: createId() }],
    }));
  };

  const handleUpdateItem = (id: string, patch: Partial<BillItem>) => {
    updateActiveSession((s) => ({
      ...s,
      items: s.items.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleRemoveItem = (id: string) => {
    updateActiveSession((s) => ({
      ...s,
      items: s.items.filter((item) => item.id !== id),
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <HeaderBar
        sessions={sessions}
        activeSession={activeSession}
        onSelectSession={setActiveId}
        onCreateSession={handleCreateSession}
        onDeleteSession={handleDeleteSession}
        onUpdateMeta={(patch) =>
          updateActiveSession((s) => ({ ...s, ...patch }))
        }
      />

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <ParticipantManager
              participants={activeSession.participants}
              payerId={activeSession.payerId}
              onAddParticipant={handleAddParticipant}
              onRemoveParticipant={handleRemoveParticipant}
            />

            <ItemList
              items={activeSession.items}
              participants={activeSession.participants}
              onAddItem={handleAddItem}
              onUpdateItem={handleUpdateItem}
              onRemoveItem={handleRemoveItem}
            />

            <ChargesAndPayer
              tax={activeSession.tax}
              serviceCharge={activeSession.serviceCharge}
              discount={activeSession.discount}
              payerId={activeSession.payerId}
              participants={activeSession.participants}
              onChangeTax={(tax) => updateActiveSession((s) => ({ ...s, tax }))}
              onChangeService={(serviceCharge) =>
                updateActiveSession((s) => ({ ...s, serviceCharge }))
              }
              onChangeDiscount={(discount) =>
                updateActiveSession((s) => ({ ...s, discount }))
              }
              onChangePayer={(payerId) =>
                updateActiveSession((s) => ({ ...s, payerId }))
              }
            />
          </div>

          <div className="lg:col-span-5">
            <SummaryPanel bill={activeSession} summary={summary} />
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
