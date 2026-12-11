import { useEffect, useMemo, useState } from 'react';
import { DebtTrackerTab } from './components/DebtTrackerTab';
import { ExpenseItemForm } from './components/ExpenseItemForm';
import { ExpenseItemList } from './components/ExpenseItemList';
import { ExtraChargesForm } from './components/ExtraChargesForm';
import { ParticipantManager } from './components/ParticipantManager';
import { SplitSummaryCard } from './components/SplitSummaryCard';
import { loadDebts, saveDebts } from './state/debtStorage';
import {
  clearBillState,
  createDefaultBillState,
  loadBillState,
  saveBillState,
} from './state/storage';
import type { DebtEntry } from './types/debtTracker';
import type { BillState, ExtraCharge } from './types/splitBill';
import { calculateSplit } from './utils/calculateSplit';
import { createDebtsFromSplit, getDebtRemainingAmount } from './utils/debtTracker';
import { generateId, getTodayISODate } from './utils/id';

type ActiveTab = 'split' | 'tracker';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('split');
  const [billState, setBillState] = useState<BillState>(() => loadBillState());
  const [debts, setDebts] = useState<DebtEntry[]>(() => loadDebts());

  useEffect(() => {
    saveBillState(billState);
  }, [billState]);

  useEffect(() => {
    saveDebts(debts);
  }, [debts]);

  const summary = useMemo(() => calculateSplit(billState), [billState]);

  const activeUnpaidCount = useMemo(
    () => debts.filter((d) => getDebtRemainingAmount(d) > 0).length,
    [debts],
  );

  const handleAddParticipant = (name: string) => {
    const newParticipant = { id: generateId(), name };
    setBillState((prev) => ({
      ...prev,
      participants: [...prev.participants, newParticipant],
    }));
  };

  const handleRemoveParticipant = (id: string) => {
    setBillState((prev) => ({
      ...prev,
      participants: prev.participants.filter((p) => p.id !== id),
      items: prev.items
        .filter((item) => item.payerId !== id)
        .map((item) => ({
          ...item,
          participantIds: item.participantIds.filter((pid) => pid !== id),
        }))
        .filter((item) => item.participantIds.length > 0),
    }));
  };

  const handleAddItem = (item: {
    name: string;
    amount: number;
    payerId: string;
    participantIds: string[];
  }) => {
    setBillState((prev) => ({
      ...prev,
      items: [...prev.items, { id: generateId(), ...item }],
    }));
  };

  const handleRemoveItem = (id: string) => {
    setBillState((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id),
    }));
  };

  const handleUpdateCharge =
    (field: 'tax' | 'serviceCharge' | 'tip') => (next: ExtraCharge) => {
      setBillState((prev) => ({ ...prev, [field]: next }));
    };

  const handleReset = () => {
    const hasData =
      billState.title.trim() !== '' ||
      billState.participants.length > 0 ||
      billState.items.length > 0;

    if (hasData && !window.confirm('Reset seluruh data tagihan ini?')) {
      return;
    }

    clearBillState();
    setBillState(createDefaultBillState());
  };

  const handleSaveToTracker = () => {
    if (summary.settlements.length === 0) return;
    const newEntries = createDebtsFromSplit(
      billState.title,
      summary.settlements,
      getTodayISODate(),
    );
    setDebts((prev) => [...newEntries, ...prev]);
  };

  const handleAddManualDebt = (entry: {
    billTitle: string;
    fromName: string;
    toName: string;
    amount: number;
  }) => {
    const newDebt: DebtEntry = {
      id: generateId(),
      billTitle: entry.billTitle,
      fromName: entry.fromName,
      toName: entry.toName,
      originalAmount: entry.amount,
      payments: [],
      createdAt: getTodayISODate(),
    };
    setDebts((prev) => [newDebt, ...prev]);
  };

  const handleAddPayment = (
    debtId: string,
    payment: { amount: number; date: string; note?: string },
  ) => {
    setDebts((prev) =>
      prev.map((debt) =>
        debt.id === debtId
          ? {
              ...debt,
              payments: [...debt.payments, { id: generateId(), ...payment }],
            }
          : debt,
      ),
    );
  };

  const handleMarkPaid = (debtId: string) => {
    setDebts((prev) =>
      prev.map((debt) => {
        if (debt.id !== debtId) return debt;
        const remaining = getDebtRemainingAmount(debt);
        if (remaining <= 0) return debt;
        return {
          ...debt,
          payments: [
            ...debt.payments,
            {
              id: generateId(),
              amount: remaining,
              date: getTodayISODate(),
              note: 'Pelunasan penuh',
            },
          ],
        };
      }),
    );
  };

  const handleRemoveDebt = (debtId: string) => {
    setDebts((prev) => prev.filter((d) => d.id !== debtId));
  };

  const handleClearPaidDebts = () => {
    setDebts((prev) => prev.filter((d) => getDebtRemainingAmount(d) > 0));
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:py-8">
        <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-3xl">
              Split Bill
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Bagi tagihan bersama dan pantau status hutang tiap orang.
            </p>
          </div>

          {activeTab === 'split' && (
            <button
              type="button"
              onClick={handleReset}
              className="cursor-pointer self-start rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-400 sm:self-auto"
            >
              Reset Tagihan
            </button>
          )}
        </header>

        {/* Navigasi Tab */}
        <nav
          aria-label="Navigasi utama"
          className="mb-6 inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            onClick={() => setActiveTab('split')}
            className={`cursor-pointer rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'split'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Split Bill
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tracker')}
            className={`cursor-pointer inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === 'tracker'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <span>Tracker Hutang</span>
            {activeUnpaidCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${
                  activeTab === 'tracker'
                    ? 'bg-white/20 text-white'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                }`}
              >
                {activeUnpaidCount}
              </span>
            )}
          </button>
        </nav>

        {activeTab === 'split' ? (
          <>
            <div className="mb-6">
              <label htmlFor="bill-title" className="sr-only">
                Judul Acara atau Tagihan
              </label>
              <input
                id="bill-title"
                type="text"
                value={billState.title}
                onChange={(e) =>
                  setBillState((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="Judul tagihan (opsional, mis. Makan Malam Jumat)"
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 placeholder-slate-400 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500"
              />
            </div>

            <main className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-7">
                <ParticipantManager
                  participants={billState.participants}
                  onAdd={handleAddParticipant}
                  onRemove={handleRemoveParticipant}
                />

                <ExpenseItemForm
                  participants={billState.participants}
                  onAddItem={handleAddItem}
                />

                <ExpenseItemList
                  items={billState.items}
                  participants={billState.participants}
                  onRemoveItem={handleRemoveItem}
                />

                <ExtraChargesForm
                  tax={billState.tax}
                  serviceCharge={billState.serviceCharge}
                  tip={billState.tip}
                  onChangeTax={handleUpdateCharge('tax')}
                  onChangeServiceCharge={handleUpdateCharge('serviceCharge')}
                  onChangeTip={handleUpdateCharge('tip')}
                />
              </div>

              <div className="lg:col-span-5">
                <div className="lg:sticky lg:top-6">
                  <SplitSummaryCard
                    state={billState}
                    summary={summary}
                    onSaveToTracker={handleSaveToTracker}
                  />
                </div>
              </div>
            </main>
          </>
        ) : (
          <DebtTrackerTab
            debts={debts}
            onAddManualDebt={handleAddManualDebt}
            onAddPayment={handleAddPayment}
            onMarkPaid={handleMarkPaid}
            onRemoveDebt={handleRemoveDebt}
            onClearPaidDebts={handleClearPaidDebts}
          />
        )}
      </div>
    </div>
  );
}

export default App;
