import { test } from "node:test";
import assert from "node:assert/strict";
import { getAdminCartPosition } from "../src/lib/adminMap.js";

test("admin cart position follows selected shift location before historical name matching", () => {
  const cart = {
    location_name: "Historical location",
    current_location_latitude: "1.2",
    current_location_longitude: "104.2",
  };
  const locations = [
    { location_name: "Historical location", latitude: 1.1, longitude: 104.1 },
  ];

  assert.deepEqual(getAdminCartPosition(cart, locations), [1.2, 104.2]);
});

test("fresh cart GPS takes precedence over the selected location", () => {
  assert.deepEqual(
    getAdminCartPosition(
      {
        current_latitude: "1.3",
        current_longitude: "104.3",
        current_location_latitude: 1.2,
        current_location_longitude: 104.2,
      },
      [],
    ),
    [1.3, 104.3],
  );
});

test("admin cart position falls back to the known location or returns null", () => {
  const locations = [
    { location_name: "Current location", latitude: "1.4", longitude: "104.4" },
  ];

  assert.deepEqual(
    getAdminCartPosition({ location_name: "Current location" }, locations),
    [1.4, 104.4],
  );
  assert.equal(getAdminCartPosition({ location_name: "Missing" }, locations), null);
});
