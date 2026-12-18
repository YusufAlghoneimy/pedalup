const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const HttpError = require('./utils/httpError');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// CORS_ORIGIN (on the deployed API) lists the sites allowed to call the API, comma-separated,
// for example https://pedalup-app.onrender.com. Not set (on your laptop): any site may call it.
const allowedOrigins = process.env.CORS_ORIGIN?.split(',').map((origin) => origin.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : true }));
app.use(express.json());

app.use('/api', routes);

app.use((req, res, next) => {
  next(new HttpError(`Cannot find ${req.originalUrl} on this server`, 404));
});

app.use(errorHandler);

module.exports = app;