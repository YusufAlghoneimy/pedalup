// Only add this if Task 1 hasn't created it yet. Register it LAST in app.js:
// app.use(errorHandler);
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Internal server error' : err.message });
}

module.exports = errorHandler;
