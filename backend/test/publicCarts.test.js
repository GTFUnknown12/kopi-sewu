import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPublicCarts, GPS_FRESH_MS } from "../src/lib/publicCarts.js";

const base = {
  cart_id: "CRT-01",
  cart_name: "Gerobak 01",
  unit_type: "gerobak_keliling",
  staff_alias: "Rider A",
  is_authorized: true,
  is_active: true,
  current_latitude: null,
  current_longitude: null,
  last_updated_at: null,
  home_name: "Rumah",
  home_area: "A",
  home_lat: "1.100000",
  home_lng: "104.000000",
  cur_name: "Spot",
  cur_area: "B",
  cur_lat: "1.200000",
  cur_lng: "104.100000",
  shift_start: "2026-12-06 08:01:00",
};
const T0 = Date.parse("2026-12-06T02:00:00Z");

test("GPS segar -> live; DECIMAL (string dari pg) dikonversi ke angka", () => {
  const r = buildPublicCarts(
    [
      {
        ...base,
        current_latitude: "1.130000",
        current_longitude: "104.052900",
        last_updated_at: new Date(T0 - 30_000),
      },
    ],
    { nowMs: T0 },
  );
  const c = r.carts[0];
  assert.deepEqual(
    [c.lat, c.lng, c.position_source, c.live, c.status, c.open_since],
    [1.13, 104.0529, "gps", true, "aktif", "08:01"],
  );
  assert.equal(c.location_name, "Spot");
});

test("GPS basi -> live=false tetapi posisi terakhir tetap; batas tepat 120 detik masih live", () => {
  const row = (age) => ({
    ...base,
    current_latitude: "1.13",
    current_longitude: "104.05",
    last_updated_at: new Date(T0 - age),
  });
  assert.equal(
    buildPublicCarts([row(GPS_FRESH_MS)], { nowMs: T0 }).carts[0].live,
    true,
  );
  const stale = buildPublicCarts([row(GPS_FRESH_MS + 1)], { nowMs: T0 })
    .carts[0];
  assert.deepEqual([stale.live, stale.lat], [false, 1.13]);
});

test("tanpa GPS -> titik lokasi pilihan staf; tanpa lokasi -> titik asal", () => {
  assert.equal(
    buildPublicCarts([base], { nowMs: T0 }).carts[0].position_source,
    "lokasi",
  );
  const r = buildPublicCarts(
    [{ ...base, cur_lat: null, cur_lng: null, cur_name: null }],
    { nowMs: T0 },
  );
  assert.equal(r.carts[0].position_source, "home");
});

test("shift aktif tetap memakai GPS walau flag is_active tertinggal false", () => {
  const cart = buildPublicCarts(
    [
      {
        ...base,
        is_active: false,
        current_latitude: "1.13",
        current_longitude: "104.05",
        last_updated_at: new Date(T0),
      },
    ],
    { nowMs: T0 },
  ).carts[0];
  assert.deepEqual(
    [cart.status, cart.position_source, cart.lat, cart.lng],
    ["aktif", "gps", 1.13, 104.05],
  );
});

test("tutup, belum diizinkan admin, dan lewat jam closing", () => {
  const r = buildPublicCarts(
    [
      {
        ...base,
        is_active: false,
        shift_start: null,
        current_latitude: "9",
        current_longitude: "9",
      },
      { ...base, cart_id: "CRT-02", is_authorized: false },
    ],
    { nowMs: T0 },
  );
  assert.equal(r.carts.length, 0);
  assert.equal(r.closed.length, 1); // yang tidak diizinkan tidak tampil sama sekali
  assert.deepEqual(
    [r.closed[0].lat, r.closed[0].position_source, r.closed[0].open_since],
    [1.1, "home", null],
  ); // GPS lama TIDAK bocor
  const late = buildPublicCarts([base], { dayClosed: true, nowMs: T0 });
  assert.deepEqual(
    [late.carts.length, late.closed[0].status, late.day_closed],
    [0, "tutup", true],
  );
});

test("keluaran publik tidak memuat data internal", () => {
  const c = buildPublicCarts([base], { nowMs: T0 }).carts[0];
  for (const k of [
    "staff_user_id",
    "full_name",
    "username",
    "user_id",
    "password_hash",
    "is_authorized",
  ])
    assert.ok(!(k in c), k);
});
