import { useState } from "react";
import { api } from "../../lib/api.js";
import { EP } from "../../lib/endpoints.js";
import Switch from "../Switch.jsx";

// Izin gerobak tampil di peta publik (carts.is_authorized). Mencabut izin juga mematikan status aktif gerobak.
// Perubahan disimpan ke DB (PATCH /admin/carts/:cart_id/authorization); bila gagal, saklar dikembalikan.
export default function CartAuthToggle({ cartId, name, initial, onChanged }) {
  const [on, setOn] = useState(Boolean(initial));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const change = async (v) => {
    setBusy(true);
    setErr("");
    setOn(v);
    try {
      await api(EP.cartAuth(cartId), {
        method: "PATCH",
        body: JSON.stringify({ allowed: v }),
      });
      onChanged?.(cartId, v);
    } catch (e) {
      setOn(!v);
      setErr(e.message || "Gagal menyimpan");
    } finally {
      setBusy(false);
    }
  };
  return (
    <span className={`flex items-center gap-2 ${busy ? "opacity-60" : ""}`}>
      <span
        role={err ? "alert" : undefined}
        className={`text-xs ${err ? "text-red" : on ? "text-emerald" : "text-muted"}`}
      >
        {err || (on ? "Diizinkan" : "Diblokir")}
      </span>
      <Switch
        on={on}
        onChange={(v) => !busy && change(v)}
        label={`Izin tampil ${name}`}
      />
    </span>
  );
}
