// The API on Vercel (Task 8): Vercel runs this file for every request (see vercel.json) and
// hands it to our Express app, the same app that src/server.js runs on your laptop.
require('dotenv').config();
module.exports = require('../src/app');
