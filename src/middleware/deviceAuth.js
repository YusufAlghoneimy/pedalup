// Checks the x-device-key header sent by the bike's lock or GPS hardware.
function deviceAuth(req, res, next) {
  const deviceKey = req.headers['x-device-key'];

  if (!deviceKey || deviceKey !== process.env.DEVICE_KEY) {
    return res.status(401).json({ error: 'Invalid or missing device key' });
  }

  next();
}

module.exports = deviceAuth;