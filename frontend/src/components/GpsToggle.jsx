import { useState } from "react";
import { api } from "../lib/api.js";
import { EP } from "../lib/endpoints.js";
import Switch from "./Switch.jsx";

// Izin GPS staf. Kontrak: PATCH /admin/staff/:staff_id/gps { allowed }.
// Selama endpoint belum ada (404/501) perubahan hanya berlaku di layar; error lain mengembalikan toggle.
export default function GpsToggle({ staffId, name, initial }) {
  const [on, setOn] = useState(Boolean(initial));
  const [err, setErr] = useState("");
  const change = async (v) => {
    setOn(v);
    setErr("");
    try {
      await api(EP.staffGps(staffId), {
        method: "PATCH",
        body: JSON.stringify({ allowed: v }),
      });
    } catch (e) {
      if (e.status !== 404 && e.status !== 501) {
        setOn(!v);
        setErr("Gagal menyimpan");
      }
    }
  };
  return (
    <span className="flex items-center gap-2">
      <span
        className={`text-xs ${err ? "text-red" : on ? "text-emerald" : "text-muted"}`}
      >
        {err || (on ? "Diizinkan" : "Nonaktif")}
      </span>
      <Switch on={on} onChange={change} label={`Izin lokasi ${name}`} />
    </span>
  );
}
