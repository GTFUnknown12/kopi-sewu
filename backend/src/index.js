import { createApp } from "./app.js";
import { env } from "./config/env.js";

if (env.jwtSecret && env.jwtSecret.length < 32) {
  console.warn(
    "[karsa-backend] PERINGATAN: JWT_SECRET kurang dari 32 karakter. Pakai acak panjang: node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"",
  );
}
if (!env.jwtSecret) {
  console.warn(
    "[karsa-backend] PERINGATAN: JWT_SECRET belum diisi di .env, login tidak akan berfungsi.",
  );
}

createApp().listen(env.port, () => {
  console.log(
    `[karsa-backend] http://localhost:${env.port}/api/v1/health (mock=${env.useMockData})`,
  );
});
