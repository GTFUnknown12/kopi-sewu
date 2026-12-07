// Frontend HANYA bicara ke Express. Dilarang memanggil layanan AI/Gemini langsung.
const BASE = `${import.meta.env.VITE_API_URL ?? ""}/api/v1`;
export const SESSION_KEY = "ks_session";

export class ApiError extends Error {
  constructor(message, status = 0, code = "") {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export function getToken() {
  try {
    return JSON.parse(sessionStorage.getItem(SESSION_KEY))?.token ?? null;
  } catch {
    return null;
  }
}

/**
 * @param {string} path  contoh: '/dashboard/summary'
 * @param {RequestInit & {auth?: boolean}} options  auth=false untuk endpoint publik (mis. login)
 */
export async function api(path, { auth = true, headers, ...options } = {}) {
  const token = auth ? getToken() : null;
  let res;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...headers,
      },
    });
  } catch {
    throw new ApiError(
      "Tidak dapat terhubung ke server. Periksa koneksi Anda lalu coba lagi.",
    );
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    // Token ditolak -> beri tahu AuthProvider agar logout otomatis
    if (res.status === 401 && auth && token)
      window.dispatchEvent(new Event("ks:unauthorized"));
    throw new ApiError(
      body.message ?? `Terjadi kesalahan (HTTP ${res.status})`,
      res.status,
      body.error ?? "",
    );
  }
  return res.json();
}
