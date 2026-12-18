// Prints the SQL to create an admin with a real bcrypt hash.
// Run from the project root:  node scripts/make-admin.js admin2@giu-uni.de Admin12345
// Then paste the printed line into pgAdmin's Query Tool and press F5.
const bcrypt = require('bcryptjs');

const [email, password] = process.argv.slice(2);
if (!email || !password) {
  console.log('Usage: node scripts/make-admin.js <email> <password>');
  process.exit(1);
}
const hash = bcrypt.hashSync(password, 10);
console.log(`INSERT INTO admins (admin_email, password_hash) VALUES ('${email.toLowerCase()}', '${hash}');`);
