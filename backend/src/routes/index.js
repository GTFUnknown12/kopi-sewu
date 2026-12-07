import { Router } from "express";
import health from "./health.js";
import auth from "./auth.js";
import dashboard from "./dashboard.js";
import staff from "./staff.js";
import admin from "./admin.js";
import menu from "./menu.js";
import authMw from "../middleware/authMiddleware.js";

const router = Router();
router.use("/health", health); // publik
router.use("/menu", menu); // publik (katalog menu dari DB)
router.use("/auth", auth); // publik (login) + /me (token)
router.use(
  "/dashboard",
  authMw.verifyToken,
  authMw.requireRole("admin"),
  dashboard,
); // khusus admin
router.use(
  "/admin/staff",
  authMw.verifyToken,
  authMw.requireRole("admin"),
  staff,
); // kelola akun staf (admin)
router.use("/admin", authMw.verifyToken, authMw.requireRole("admin"), admin); // armada, transaksi, menu (admin)
// Berikutnya (lihat docs/KONTRAK_API.md): /carts/active (publik), /menu, /shifts, /transactions, /ai/chat, /export

export default router;
