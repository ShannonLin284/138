// An error that knows which HTTP status and error code to send back.
// Throw one from any route or service; the error handler turns it into JSON.
export class HttpError extends Error {
  /**
   * @param {number} status  HTTP status, e.g. 400
   * @param {string} code    Short machine-readable code, e.g. "username_taken"
   * @param {string} message Friendly sentence the frontend can show as-is
   */
  constructor(status, code, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (message, code = 'invalid_input') => new HttpError(400, code, message);
export const unauthorized = (message = 'Please log in first.') => new HttpError(401, 'not_logged_in', message);
export const notFound = (message = 'Nothing here.') => new HttpError(404, 'not_found', message);
export const conflict = (message, code = 'conflict') => new HttpError(409, code, message);
