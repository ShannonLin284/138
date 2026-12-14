// Turns any error into a tidy JSON answer: { error: { code, message } }.
import { HttpError } from '../lib/http-error.js';

export function apiNotFound(_req, res) {
  res.status(404).json({ error: { code: 'not_found', message: 'No such API route.' } });
}

// Express knows this is an error handler because it takes four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(error, _req, res, _next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: { code: error.code, message: error.message } });
  }
  // Bad JSON in a request body, or a body that's too large.
  if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
    return res.status(400).json({ error: { code: 'bad_request', message: 'That request body could not be read.' } });
  }
  console.error(error);
  res.status(500).json({ error: { code: 'server_error', message: 'Something went wrong on our side.' } });
}
