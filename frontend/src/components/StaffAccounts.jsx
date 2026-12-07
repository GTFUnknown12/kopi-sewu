import { useEffect, useState } from "react";
import Card from "./Card.jsx";
import PlaceholderBadge from "./PlaceholderBadge.jsx";
import { Pill, btnGhost } from "./ui.jsx";
import { api } from "../lib/api.js";
import { EP } from "../lib/endpoints.js";
import { STAFF_PLACEHOLDER } from "../lib/adminData.js";

const field =
  "mt-1 w-full rounded-xl border border-line bg-white px-3 py-2.5 text-sm text-espresso focus-visible:outline-2 focus-visible:outline-amber";
const EMPTY = {
  full_name: "",
  username: "",
  password: "",
  assigned_cart_id: "",
};
const isMissing = (e) => e.status === 404 || e.status === 501;

// Akun staf: daftar, tambah, hapus. Kontrak: GET/POST /admin/staff, DELETE /admin/staff/:user_id.
// Selama endpoint belum ada (404/501) layar berjalan dengan data contoh di memori (lencana "Data contoh").
export default function StaffAccounts({ carts }) {
  const [list, setList] = useState(null);
  const [dbCarts, setDbCarts] = useState(null); // gerobak asli dari DB (dikirim bersama daftar staf)
  const [demo, setDemo] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [formErr, setFormErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;
    api(EP.staffAccounts)
      .then((d) => {
        if (!alive) return;
        setList(d.staff);
        if (Array.isArray(d.carts)) setDbCarts(d.carts);
      })
      .catch((e) => {
        if (!alive) return;
        if (isMissing(e)) {
          setDemo(true);
          setList(STAFF_PLACEHOLDER);
        } else setLoadErr(e.message);
      });
    return () => {
      alive = false;
    };
  }, []);

  const cartOptions = dbCarts ?? carts;
  const cartName = (id) =>
    cartOptions.find((c) => c.cart_id === id)?.cart_name ?? id ?? "-";
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setFormErr("");
    setNotice("");
    setSaving(true);
    const body = {
      ...form,
      full_name: form.full_name.trim(),
      username: form.username.trim(),
    };
    try {
      const { staff } = await api(EP.staffAccounts, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setList((l) => [staff, ...l]);
      setNotice(
        `Akun ${staff.full_name} berhasil dibuat. Berikan username dan kata sandinya kepada yang bersangkutan.`,
      );
      setForm(EMPTY);
      setOpen(false);
    } catch (err) {
      if (isMissing(err)) {
        // Backend belum tersedia: simpan hanya di layar
        const staff = {
          user_id: `STF-${String(list.length + 1).padStart(3, "0")}`,
          full_name: body.full_name,
          username: body.username,
          assigned_cart_id: body.assigned_cart_id,
          cart_name: cartName(body.assigned_cart_id),
          is_account_active: true,
        };
        setDemo(true);
        setList((l) => [staff, ...l]);
        setNotice(
          "Contoh: akun hanya tampil di layar, belum tersimpan ke database.",
        );
        setForm(EMPTY);
        setOpen(false);
      } else setFormErr(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (s) => {
    setBusyId(s.user_id);
    setNotice("");
    try {
      const r = await api(EP.staffAccount(s.user_id), { method: "DELETE" });
      setList((l) => l.filter((x) => x.user_id !== s.user_id));
      setNotice(r.message ?? "Akun staf dihapus.");
    } catch (err) {
      if (isMissing(err) && demo) {
        setList((l) => l.filter((x) => x.user_id !== s.user_id));
      } else setNotice(`Gagal menghapus: ${err.message}`);
    } finally {
      setBusyId(null);
      setConfirmId(null);
    }
  };

  return (
    <Card
      title="Akun staf"
      subtitle="Daftarkan pegawai baru agar bisa login ke portal staf, atau hapus akun yang tidak dipakai"
      className="mt-4"
      action={
        <div className="flex items-center gap-2">
          <PlaceholderBadge show={demo} endpoint={EP.staffAccounts} />
          <button
            type="button"
            className={btnGhost}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
          >
            {open ? "Tutup" : "+ Daftarkan staf"}
          </button>
        </div>
      }
    >
      {notice && (
        <p
          role="status"
          className="mb-3 rounded-xl bg-amber-soft px-3 py-2 text-xs text-espresso"
        >
          {notice}
        </p>
      )}

      {open && (
        <form
          onSubmit={submit}
          className="mb-4 grid gap-3 rounded-2xl bg-cream p-4 sm:grid-cols-2"
        >
          <label className="text-xs font-semibold text-espresso">
            Nama lengkap
            <input
              className={field}
              value={form.full_name}
              onChange={set("full_name")}
              maxLength={80}
              required
              autoComplete="off"
            />
          </label>
          <label className="text-xs font-semibold text-espresso">
            Username
            <input
              className={field}
              value={form.username}
              onChange={set("username")}
              minLength={3}
              maxLength={40}
              pattern="[A-Za-z0-9._\-]+"
              title="Huruf, angka, titik, garis bawah, strip"
              required
              autoComplete="off"
            />
          </label>
          <label className="text-xs font-semibold text-espresso">
            Kata sandi awal (min. 8 karakter)
            <input
              className={field}
              type="password"
              value={form.password}
              onChange={set("password")}
              minLength={8}
              maxLength={72}
              required
              autoComplete="new-password"
            />
          </label>
          <label className="text-xs font-semibold text-espresso">
            Gerobak tugas
            <select
              className={field}
              value={form.assigned_cart_id}
              onChange={set("assigned_cart_id")}
              required
            >
              <option value="">Pilih gerobak…</option>
              {cartOptions.map((c) => (
                <option key={c.cart_id} value={c.cart_id}>
                  {c.cart_name ?? c.cart_id}
                </option>
              ))}
            </select>
          </label>
          {dbCarts && !dbCarts.length && (
            <p
              role="alert"
              className="text-xs font-semibold text-red sm:col-span-2"
            >
              Tabel gerobak di database masih kosong. Minta tim backend
              menjalankan seed data gerobak (CRT-00 sampai CRT-04).
            </p>
          )}
          {formErr && (
            <p
              role="alert"
              className="text-xs font-semibold text-red sm:col-span-2"
            >
              {formErr}
            </p>
          )}
          <div className="flex gap-2 sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-10 rounded-xl bg-gradient-amber px-4 text-sm font-semibold text-espresso shadow-cta disabled:opacity-50"
            >
              {saving ? "Menyimpan…" : "Simpan akun"}
            </button>
            <button
              type="button"
              className={btnGhost}
              onClick={() => {
                setOpen(false);
                setFormErr("");
              }}
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {loadErr && (
        <p role="alert" className="text-sm text-red">
          Gagal memuat akun staf: {loadErr}
        </p>
      )}
      {!list && !loadErr && (
        <p className="text-sm text-muted">Memuat akun staf…</p>
      )}
      {list && !list.length && (
        <p className="py-6 text-center text-sm text-muted">
          Belum ada akun staf. Klik “+ Daftarkan staf” untuk menambah.
        </p>
      )}

      {list && list.length > 0 && (
        <ul className="divide-y divide-line">
          {list.map((s) => (
            <li
              key={s.user_id}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold text-espresso">{s.full_name}</p>
                <p className="text-xs text-muted">
                  <span className="font-semibold">{s.user_id}</span> • @
                  {s.username} •{" "}
                  {s.assigned_cart_id
                    ? (s.cart_name ?? cartName(s.assigned_cart_id))
                    : "Belum ditugaskan ke gerobak"}
                </p>
              </div>
              {confirmId === s.user_id ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted">Hapus akun ini?</span>
                  <button
                    type="button"
                    disabled={busyId === s.user_id}
                    onClick={() => remove(s)}
                    className="min-h-9 rounded-xl bg-red px-3 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    {busyId === s.user_id ? "Menghapus…" : "Ya, hapus"}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setConfirmId(null)}
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Pill tone="ok">Aktif</Pill>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setConfirmId(s.user_id)}
                    aria-label={`Hapus akun ${s.full_name}`}
                  >
                    Hapus
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
