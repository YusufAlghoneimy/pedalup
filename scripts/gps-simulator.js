// Simulates a bike's GPS unit by posting changing coordinates every 3 seconds.
// Run from the project root:  node scripts/gps-simulator.js [bikeId]
require('dotenv').config();

const BIKE_ID = process.argv[2] || 6; // Bike 6 is 'in_use' in seed data
const BASE_URL = `http://localhost:${process.env.PORT || 3000}/api`;
const DEVICE_KEY = process.env.DEVICE_KEY || 'bike-device-key-123';
const INTERVAL_MS = 3000;

// Starting coordinates at the Campus station, inside the GIU campus
let lat = 30.004600;
let lng = 31.701200;

async function sendLocation() {
  // Move slightly northeast each tick to simulate riding
  lat = Number((lat + 0.00015).toFixed(6));
  lng = Number((lng + 0.00012).toFixed(6));

  try {
    const res = await fetch(`${BASE_URL}/bikes/${BIKE_ID}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-device-key': DEVICE_KEY,
      },
      body: JSON.stringify({ latitude: lat, longitude: lng }),
    });

    const data = await res.json();
    if (!res.ok) {
      console.error(`[Error ${res.status}]`, data);
      return;
    }
    console.log(`[Bike ${BIKE_ID}] Updated -> lat: ${data.latitude}, lng: ${data.longitude} at ${data.last_location_at}`);
  } catch (err) {
    console.error('Failed to reach server:', err.message);
  }
}

console.log(`Starting GPS simulator for Bike #${BIKE_ID} (Ctrl+C to stop)...`);
sendLocation();
setInterval(sendLocation, INTERVAL_MS);