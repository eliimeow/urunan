import { FormEvent, useState } from "react";
import { formatRupiah } from "@/lib/format";
import type { Campaign } from "@/types";
import { useDonate } from "../useDonate";

const PRESET_AMOUNTS = [25000, 50000, 100000, 250000];
const PAYMENT_METHODS = ["QRIS", "BCA", "BNI", "BRI", "OVO", "DANA"];

export function DonationForm({ campaign }: { campaign: Campaign }) {
  const { submit, donating, error, isLoggedIn } = useDonate(campaign);
  const [amount, setAmount] = useState(50000);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [message, setMessage] = useState("");

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    submit({ amount, is_anonymous: isAnonymous, message: message.trim() || null });
  }

  function submitLabel() {
    if (!isLoggedIn) return "Masuk untuk Donasi";
    return donating ? "Menyiapkan Midtrans..." : `Donasi ${formatRupiah(amount)}`;
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
      <div>
        <label className="mb-2 block text-xs font-bold text-slate-700">Pilih Nominal Donasi</label>
        <div className="grid grid-cols-2 gap-2">
          {PRESET_AMOUNTS.map((preset) => (
            <button
              type="button"
              key={preset}
              onClick={() => setAmount(preset)}
              className={`rounded-xl border py-2 text-xs font-bold transition ${
                amount === preset
                  ? "border-emerald-600 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {formatRupiah(preset)}
            </button>
          ))}
        </div>
        <input
          type="number"
          min={1000}
          step={1000}
          required
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
          className="mt-2.5 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-semibold focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-bold text-slate-700">
          Doa / Pesan Dukungan (opsional)
        </label>
        <textarea
          rows={2}
          maxLength={500}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Semoga lekas membaik dan lancar kuliahnya..."
          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-emerald-500 focus:outline-none"
        />
      </div>

      <label className="flex items-center gap-2 text-xs text-slate-700">
        <input
          type="checkbox"
          checked={isAnonymous}
          onChange={(e) => setIsAnonymous(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-emerald-600"
        />
        Sembunyikan nama saya (tampil sebagai Hamba Allah)
      </label>

      {error && (
        <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>
      )}

      <button
        type="submit"
        disabled={donating || campaign.status !== "active"}
        className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50"
      >
        {submitLabel()}
      </button>

      <div className="flex flex-wrap items-center justify-center gap-2 pt-1 opacity-75">
        {PAYMENT_METHODS.map((name) => (
          <img
            key={name}
            src={`/images/payment/${name.toLowerCase()}.svg`}
            alt={name}
            className="h-4"
          />
        ))}
      </div>
    </form>
  );
}
