// Simple, explainable estimates for one bike ride.
const CO2_G_PER_KM = 120;      // grams of CO2 an average car emits per km (saved by cycling instead)
const KCAL_PER_KM = 30;        // calories burned per km of casual cycling

// straight-line distance between two points on Earth (Haversine formula), in km
function distanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371; // Earth radius in km
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function rideImpact(km) {
  const round = (x) => Math.round(x * 100) / 100;
  return {
    distance_km: round(km),
    co2_saved_g: round(km * CO2_G_PER_KM),
    calories_burned: round(km * KCAL_PER_KM),
  };
}

module.exports = { distanceKm, rideImpact };
