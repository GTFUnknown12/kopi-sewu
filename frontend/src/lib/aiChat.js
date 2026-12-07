import { api } from "./api.js";
import { EP } from "./endpoints.js";

/* ------------------------------------------------------------------------------------------
 * KONTRAK ASISTEN AI (untuk Backend & Tim AE). Frontend HANYA memanggil Express, tidak pernah AI.
 *
 * POST /api/v1/ai/chat            (Express meneruskan ke FastAPI POST /chat)
 *   body  { session_id: string, question: string, date_range?: { start: "YYYY-MM-DD", end: "YYYY-MM-DD" } }
 *   200   {
 *           answer: string,                 // WAJIB — teks jawaban
 *           fallback_used?: boolean,        // true -> UI menampilkan "Mode cadangan"
 *           is_out_of_context?: boolean,    // true -> pertanyaan ditolak guardrail (ditandai di UI)
 *           intent?: string,                // mis. "tanya_omzet_penjualan"
 *           confidence?: number,            // 0..1
 *           data_sources_used?: string[]    // mis. ["kpi_summary","top_menus"] -> tampil sebagai "Sumber"
 *         }
 *   Field bertanda ? opsional; UI otomatis menampilkannya jika ada.
 *
 * Selama endpoint belum ada (404/501), jawaban contoh dipakai dan ditandai `demo: true`.
 * Error lain (500, jaringan, timeout) dilempar ke pemanggil -> UI menampilkan mode cadangan.
 * ---------------------------------------------------------------------------------------- */

export async function askAi({ sessionId, question, dateRange }) {
  try {
    const r = await api(EP.aiChat, {
      method: "POST",
      body: JSON.stringify({
        session_id: sessionId,
        question,
        ...(dateRange && { date_range: dateRange }),
      }),
    });
    return { ...r, demo: false };
  } catch (e) {
    if (e.status === 404 || e.status === 501) {
      return {
        answer:
          "Ini jawaban contoh: Asisten AI belum tersambung ke server. Setelah endpoint /ai/chat aktif, pertanyaan Anda akan dijawab dari data periode terpilih.",
        fallback_used: false,
        demo: true,
      };
    }
    throw e;
  }
}
