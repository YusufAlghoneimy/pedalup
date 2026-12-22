// How to reach the database from a connection address (DATABASE_URL).
// On your laptop (localhost) the connection is plain. A cloud database (Neon, for the deployed
// app) only accepts encrypted connections, so those use SSL. Any ssl or channel-binding
// settings at the end of the address are left to this file, so the address can be pasted as
// the cloud gives it.
function connectionOptions(url) {
  if (!url) return { connectionString: url };
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  if (local) return { connectionString: url, ssl: false };
  const address = new URL(url);
  for (const key of ['sslmode', 'channel_binding', 'sslrootcert']) address.searchParams.delete(key);
  return { connectionString: address.toString(), ssl: { rejectUnauthorized: false } };
}

module.exports = { connectionOptions };
