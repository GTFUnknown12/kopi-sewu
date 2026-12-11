import { useState } from "react";
import Icon from "../Icon.jsx";
import { Sheet } from "./Overlays.jsx";
import { rupiah } from "../../lib/format.js";

/** Peringatan jam closing: muncul 30 menit sebelum closing dan setelahnya. */
export function ClosingNotice({ clock }) {
  if (!clock) return null;
  if (clock.closed)
    return (
      <div
        role="status"
        className="mb-3 flex items-start gap-2.5 rounded-2xl border border-red/25 bg-red-soft p-3 text-sm text-red"
      >
        <Icon name="lock" size={18} className="mt-0.5" />
        <p className="font-semibold">
          Sudah lewat jam closing ({clock.closingTime}). Transaksi baru dan
          perubahan riwayat dikunci. Anda masih bisa menyelesaikan shift.
        </p>
      </div>
    );
  if (clock.minutesLeft <= 30)
    return (
      <div
        role="status"
        className="mb-3 flex items-start gap-2.5 rounded-2xl border border-amber/30 bg-amber-soft p-3 text-sm text-amber-deep"
      >
        <Icon name="clock" size={18} className="mt-0.5" />
        <p className="font-semibold">
          Jam closing {clock.closingTime} — {clock.minutesLeft} menit lagi.
          Setelah itu transaksi tidak bisa diubah. Selesaikan shift tepat waktu.
        </p>
      </div>
    );
  return null;
}

function NumberField({ label, hint, value, onChange, autoFocus, placeholder = "0", max = 9 }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-muted">
        {label}
      </span>
      <input
        inputMode="numeric"
        pattern="[0-9]*"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        onFocus={(e) => e.target.select()}
        onChange={(e) =>
          onChange(e.target.value.replace(/\D/g, "").slice(0, max))
        }
        className="h-12 w-full rounded-xl border-2 border-line bg-white px-3.5 text-base font-bold tabular-nums text-espresso outline-none focus:border-amber"
      />
      {hint && (
        <span className="mt-1 block text-[11px] font-medium text-muted">
          {hint}
        </span>
      )}
    </label>
  );
}

function ErrorBox({ children }) {
  if (!children) return null;
  return (
    <p
      role="alert"
      className="mt-3 rounded-xl bg-red-soft p-3 text-sm font-semibold text-red"
    >
      {children}
    </p>
  );
}

const primary =
  "bg-gradient-amber mt-4 h-14 w-full rounded-xl text-base font-bold text-white shadow-cta active:scale-[.98] disabled:opacity-50";
const ghost =
  "mt-2 h-12 w-full rounded-xl text-sm font-bold text-muted active:scale-[.98]";

export function StartShiftSheet({
  locationName,
  fixedLocation = false,
  defaultMode,
  busy,
  error,
  onSubmit,
  onClose,
}) {
  const [cups, setCups] = useState("");
  const [bottles, setBottles] = useState("");
  const [mode, setMode] = useState(
    fixedLocation ? "tetap" : (defaultMode ?? "mangkal"),
  );
  const [weather, setWeather] = useState(null);
  const n = Number(cups);
  const valid = n >= 1 && n <= 500 && Number(bottles) <= 500;
  return (
    <Sheet onClose={onClose} label="Mulai shift">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" />
      <h2 className="text-2xl text-espresso">Mulai jualan</h2>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
        <Icon name="pin" size={14} /> {locationName}
      </p>
      <div className="mt-4 space-y-4 rounded-2xl bg-white p-4 shadow-card">
        <NumberField
          label="Jumlah cup yang dibawa"
          autoFocus
          max={3}
          value={cups}
          onChange={setCups}
          hint="Dipakai untuk mencocokkan stok saat shift selesai."
        />
        <NumberField
          label="Jumlah botol yang dibawa"
          placeholder="0"
          max={3}
          value={bottles}
          onChange={setBottles}
          hint="Dipakai untuk mencocokkan stok saat shift selesai."
        />
        {fixedLocation ? (
          <div className="rounded-xl bg-cream p-3 text-xs font-semibold text-muted">
            Mode operasi tetap · lokasi outlet tidak dapat dipindah.
          </div>
        ) : (
          <label className="block text-xs font-semibold text-muted">
            Mode operasi
            <select value={mode} onChange={(e) => setMode(e.target.value)} className="mt-1 block h-12 w-full rounded-xl border-2 border-line bg-white px-3 text-base text-espresso">
              <option value="tetap">Tetap</option>
              <option value="mangkal">Mangkal</option>
              <option value="keliling">Keliling</option>
            </select>
          </label>
        )}
        <div>
          <div className="mb-1.5 text-xs font-semibold text-muted">
            Cuaca <span className="font-medium">(opsional)</span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {["Cerah", "Berawan", "Hujan"].map((w) => (
              <button
                key={w}
                type="button"
                aria-pressed={weather === w}
                onClick={() => setWeather(weather === w ? null : w)}
                className={`h-11 rounded-full border-2 text-[13px] font-bold ${
                  weather === w
                    ? "border-espresso bg-espresso text-cream"
                    : "border-line bg-cream text-muted"
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>
      </div>
      <ErrorBox>{error}</ErrorBox>
      <button
        type="button"
        disabled={!valid || busy}
        onClick={() => onSubmit({ cup_dibawa: n, botol_dibawa: Number(bottles), mode_operasi: mode, weather })}
        className={primary}
      >
        {busy ? "Memulai…" : "Mulai Shift"}
      </button>
      <button type="button" onClick={onClose} className={ghost}>
        Batal
      </button>
    </Sheet>
  );
}

export function EndShiftSheet({ shift, soldCup, soldBottles, busy, error, onSubmit, onClose }) {
  const [sisaCup, setSisaCup] = useState("");
  const [sisaBottles, setSisaBottles] = useState("");
  const [tunai, setTunai] = useState("");
  const [qris, setQris] = useState("");
  const n = Number(sisaCup);
  const dibawa = shift.botol_dibawa ?? 0;
  const sisa = Number(sisaBottles);
  const valid = sisaCup !== "" && n <= shift.cup_dibawa && (dibawa === 0 || sisaBottles !== "") && sisa <= dibawa;
  return (
    <Sheet onClose={onClose} label="Selesai shift">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" />
      <h2 className="text-2xl text-espresso">Selesai shift</h2>
      <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-amber/30 bg-amber-soft p-3 text-sm text-amber-deep">
        <Icon name="lock" size={18} className="mt-0.5" />
        <p className="font-semibold">
          Setelah shift selesai, transaksi shift ini dikunci dan tidak bisa
          diubah lagi. Periksa riwayat dulu bila perlu.
        </p>
      </div>
      <div className="mt-3 space-y-4 rounded-2xl bg-white p-4 shadow-card">
        <p className="text-xs font-medium text-muted">
          Dibawa {shift.cup_dibawa} cup {dibawa} botol · tercatat terjual {soldCup} cup {soldBottles} botol
        </p>
        <NumberField
          label="Sisa cup"
          autoFocus
          max={3}
          value={sisaCup}
          onChange={setSisaCup}
          hint={
            sisaCup !== "" && n > shift.cup_dibawa
              ? `Tidak boleh lebih dari ${shift.cup_dibawa}`
              : "Hitung cup kosong yang belum terpakai."
          }
        />
        <NumberField
          label="Sisa botol"
          placeholder="0"
          max={3}
          value={sisaBottles}
          onChange={setSisaBottles}
          hint={
            sisaBottles !== "" && sisa > dibawa
              ? `Tidak boleh lebih dari ${dibawa}`
              : "Hitung botol kosong yang belum terpakai."
          }
        />
        <NumberField
          label="Setoran tunai fisik (Rp, opsional)"
          value={tunai}
          onChange={setTunai}
        />
        <NumberField
          label="Mutasi QRIS aktual (Rp, opsional)"
          value={qris}
          onChange={setQris}
        />
      </div>
      <ErrorBox>{error}</ErrorBox>
      <button
        type="button"
        disabled={!valid || busy}
        onClick={() =>
          onSubmit({
            cup_sisa: n,
            botol_sisa: sisa,
            setoran_tunai_fisik: tunai === "" ? null : Number(tunai),
            mutasi_qris_aktual: qris === "" ? null : Number(qris),
          })
        }
        className={primary}
      >
        {busy ? "Menyimpan…" : "Selesaikan & Kunci Shift"}
      </button>
      <button type="button" onClick={onClose} className={ghost}>
        Kembali
      </button>
    </Sheet>
  );
}

const STATUS = {
  cocok: ["Cocok", "bg-emerald-soft text-emerald"],
  perlu_cek: ["Perlu dicek", "bg-amber-soft text-amber-deep"],
  selisih_tinggi: ["Selisih tinggi", "bg-red-soft text-red"],
  data_tidak_lengkap: ["Data tidak lengkap", "bg-sand text-muted"],
};

export function ShiftResultSheet({ result, onClose }) {
  const r = result.reconciliation;
  const [label, tone] = STATUS[r.status] ?? STATUS.data_tidak_lengkap;
  const Row = ({ k, v }) => (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-muted">{k}</span>
      <span className="font-bold tabular-nums text-espresso">{v}</span>
    </div>
  );
  const sign = (n) => (n > 0 ? `+${n}` : String(n));
  return (
    <Sheet onClose={onClose} label="Shift selesai">
      <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-black/15 sm:hidden" />
      <h2 className="text-2xl text-espresso">Shift selesai</h2>
      <div className="mt-3 flex items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${tone}`}>
          Rekonsiliasi: {label}
        </span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
          <Icon name="lock" size={13} /> Terkunci
        </span>
      </div>
      <div className="mt-3 space-y-2 rounded-2xl bg-white p-4 shadow-card">
        <Row k="Cup terpakai (fisik)" v={r.cup_terpakai_fisik ?? "—"} />
        <Row k="Cup tercatat di sistem" v={r.cup_tercatat_sistem} />
        <Row
          k="Selisih cup"
          v={r.selisih_cup === null ? "—" : sign(r.selisih_cup)}
        />
        <div className="my-1 border-t border-line" />
        <Row k="Tunai menurut sistem" v={rupiah(r.expected_tunai_sistem)} />
        <Row
          k="Selisih setoran tunai"
          v={
            r.selisih_tunai_idr === null
              ? "tidak diisi"
              : rupiah(r.selisih_tunai_idr)
          }
        />
        <Row k="Omzet shift" v={rupiah(result.summary.omzet)} />
      </div>
      <button type="button" onClick={onClose} autoFocus className={primary}>
        Selesai
      </button>
    </Sheet>
  );
}
