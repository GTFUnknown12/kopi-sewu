const validCoordinate = (value) =>
  value !== null &&
  value !== undefined &&
  value !== "" &&
  Number.isFinite(Number(value));

const coordinatePair = (latitude, longitude) =>
  validCoordinate(latitude) && validCoordinate(longitude)
    ? [Number(latitude), Number(longitude)]
    : null;

export function getAdminCartPosition(cart, locations) {
  const gps = coordinatePair(cart.current_latitude, cart.current_longitude);
  if (gps) return gps;

  const selectedLocation = coordinatePair(
    cart.current_location_latitude,
    cart.current_location_longitude,
  );
  if (selectedLocation) return selectedLocation;

  const location = locations.find(
    (item) => item.location_name === cart.location_name,
  );
  return location
    ? coordinatePair(location.latitude, location.longitude)
    : null;
}
