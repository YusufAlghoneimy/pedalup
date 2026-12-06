// Turns every error into one JSON shape: { success: false, error: "..." }
const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || err.status || 500;
  let message = err.message || 'Internal Server Error';

  // PostgreSQL errors that are the client's fault, not the server's
  if (err.code === '23505') { statusCode = 409; message = 'Already exists'; }                          // UNIQUE broken
  if (err.code === '23503') { statusCode = 400; message = 'Referenced row not found'; }               // foreign key broken
  if (err.code === '23514') { statusCode = 400; message = 'Value not allowed'; }                      // CHECK broken
  if (err.code === '22P02') { statusCode = 400; message = 'Invalid input (e.g. id must be a number)'; } // bad number
  if (err.code === '22003') { statusCode = 400; message = 'Number out of range'; }                     // e.g. id too large

  if (statusCode === 500) {
    console.error(err);                 // log unexpected errors for debugging
    message = 'Internal Server Error';  // never leak internal details to the client
  }

  res.status(statusCode).json({
    success: false,
    error: message,
  });
};

module.exports = errorHandler;
