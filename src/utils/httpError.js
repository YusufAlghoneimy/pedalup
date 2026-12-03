// An error that carries an HTTP status code.
// Accepts both orders: new HttpError('Not found', 404) and new HttpError(404, 'Not found')
class HttpError extends Error {
  constructor(a, b) {
    const [statusCode, message] = typeof a === 'number' ? [a, b] : [b, a];
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode;
  }
}

module.exports = HttpError;
