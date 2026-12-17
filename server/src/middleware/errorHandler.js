import { ZodError } from 'zod';

export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: err.errors[0]?.message || 'Validation failed',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({ error: `${field} is already in use` });
  }

  const status = err.status || 500;
  const message = status >= 500 ? 'Internal server error' : err.message;
  if (status >= 500) {
    console.error('[Server Error]', err);
  }
  return res.status(status).json({ error: message });
}
