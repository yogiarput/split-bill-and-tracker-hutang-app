import type { ChargeMode, ExtraCharge } from '../types/splitBill';

interface ChargeRowProps {
  idPrefix: string;
  label: string;
  charge: ExtraCharge;
  onChange: (next: ExtraCharge) => void;
}

function ChargeRow({ idPrefix, label, charge, onChange }: ChargeRowProps) {
  const handleModeChange = (mode: ChargeMode) => {
    onChange({ ...charge, mode });
  };

  const handleValueChange = (raw: string) => {
    if (raw === '') {
      onChange({ ...charge, value: 0 });
      return;
    }
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed >= 0) {
      onChange({ ...charge, value: parsed });
    }
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
      <label className="inline-flex cursor-pointer items-center gap-2.5">
        <input
          id={`${idPrefix}-enabled`}
          type="checkbox"
          checked={charge.enabled}
          onChange={(e) => onChange({ ...charge, enabled: e.target.checked })}
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 dark:border-slate-700"
        />
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
          {label}
        </span>
      </label>

      {charge.enabled && (
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleModeChange('percent')}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
                charge.mode === 'percent'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              %
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('fixed')}
              className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition ${
                charge.mode === 'fixed'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Rp
            </button>
          </div>

          <input
            id={`${idPrefix}-value`}
            type="number"
            min={0}
            step={charge.mode === 'percent' ? '0.5' : '1'}
            inputMode="decimal"
            value={charge.value === 0 ? '' : charge.value}
            onChange={(e) => handleValueChange(e.target.value)}
            placeholder="0"
            aria-label={`Nilai ${label}`}
            className="w-28 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-right text-sm tabular-nums text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          />
        </div>
      )}
    </div>
  );
}

interface ExtraChargesFormProps {
  tax: ExtraCharge;
  serviceCharge: ExtraCharge;
  tip: ExtraCharge;
  onChangeTax: (next: ExtraCharge) => void;
  onChangeServiceCharge: (next: ExtraCharge) => void;
  onChangeTip: (next: ExtraCharge) => void;
}

export function ExtraChargesForm({
  tax,
  serviceCharge,
  tip,
  onChangeTax,
  onChangeServiceCharge,
  onChangeTip,
}: ExtraChargesFormProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-3">
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
          3. Biaya Tambahan (Opsional)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Dibagi proporsional sesuai total item masing-masing peserta.
        </p>
      </div>

      <div className="space-y-2.5">
        <ChargeRow idPrefix="tax" label="Pajak (PB1 / PPN)" charge={tax} onChange={onChangeTax} />
        <ChargeRow
          idPrefix="service"
          label="Service Charge"
          charge={serviceCharge}
          onChange={onChangeServiceCharge}
        />
        <ChargeRow idPrefix="tip" label="Tip" charge={tip} onChange={onChangeTip} />
      </div>
    </section>
  );
}
