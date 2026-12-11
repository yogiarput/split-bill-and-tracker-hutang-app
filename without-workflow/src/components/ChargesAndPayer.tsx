import { Percent, Wallet } from 'lucide-react';
import type { ChargeConfig, Participant } from '../types/splitbill';

interface ChargesAndPayerProps {
  tax: ChargeConfig;
  serviceCharge: ChargeConfig;
  discount: ChargeConfig;
  payerId: string;
  participants: Participant[];
  onChangeTax: (config: ChargeConfig) => void;
  onChangeService: (config: ChargeConfig) => void;
  onChangeDiscount: (config: ChargeConfig) => void;
  onChangePayer: (payerId: string) => void;
}

interface ChargeInputRowProps {
  label: string;
  config: ChargeConfig;
  onChange: (config: ChargeConfig) => void;
}

function ChargeInputRow({ label, config, onChange }: ChargeInputRowProps) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-1.5">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => onChange({ ...config, type: 'percent' })}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              config.type === 'percent'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            %
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...config, type: 'fixed' })}
            className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
              config.type === 'fixed'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Rp
          </button>
        </div>

        <input
          type="number"
          min="0"
          step={config.type === 'percent' ? '0.5' : '500'}
          value={config.value === 0 ? '' : config.value}
          placeholder="0"
          onChange={(e) =>
            onChange({
              ...config,
              value: Math.max(0, Number(e.target.value) || 0),
            })
          }
          className="w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-right text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none"
        />
      </div>
    </div>
  );
}

export function ChargesAndPayer({
  tax,
  serviceCharge,
  discount,
  payerId,
  participants,
  onChangeTax,
  onChangeService,
  onChangeDiscount,
  onChangePayer,
}: ChargesAndPayerProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <Percent className="h-5 w-5 text-emerald-600" />
        <h2 className="text-base font-semibold text-slate-900">
          Biaya Tambahan, Diskon & Pembayar
        </h2>
      </div>

      <div className="space-y-3">
        <ChargeInputRow label="Diskon / Promo" config={discount} onChange={onChangeDiscount} />
        <ChargeInputRow
          label="Service Charge"
          config={serviceCharge}
          onChange={onChangeService}
        />
        <ChargeInputRow label="Pajak (PB1 / PPN)" config={tax} onChange={onChangeTax} />
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <label
          htmlFor="payer-select"
          className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-700"
        >
          <Wallet className="h-4 w-4 text-emerald-600" />
          <span>Siapa yang membayar tagihan lebih dulu?</span>
        </label>
        <select
          id="payer-select"
          value={payerId}
          onChange={(e) => onChangePayer(e.target.value)}
          disabled={participants.length === 0}
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none disabled:opacity-50"
        >
          {participants.length === 0 ? (
            <option value="">Tambahkan peserta terlebih dahulu</option>
          ) : (
            participants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))
          )}
        </select>
      </div>
    </section>
  );
}
