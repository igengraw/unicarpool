import { log } from '../shared/logger.js';

export function notFound(req, res) {
  res.status(404).json({ error: 'Not found' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) log('error', 'request_failed', { method: req.method, path: req.path, message: err.message });
  res.status(status).json({ error: status >= 500 ? 'Internal server error' : err.message });
}
