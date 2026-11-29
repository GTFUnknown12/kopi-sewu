export const rupiah = (n) =>
  "Rp " + Math.round(Number(n)).toLocaleString("id-ID");
export const num = (n) => Number(n).toLocaleString("id-ID");
/** 134.000 -> "134rb", 1.250.000 -> "1,25jt" */
export const ringkas = (n) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(n % 1_000_000 ? 1 : 0).replace(".", ",")}jt`
    : `${Math.round(n / 1000)}rb`;
/** 57.1 -> "57,1" */
export const persen = (n) => String(n).replace(".", ",");
/** CRT-01 -> "G01", outlet tetap CRT-00 -> "Outlet" */
export const cartLabel = (id) =>
  id === "CRT-00" ? "Outlet" : id.replace("CRT-", "G");
