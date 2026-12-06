import { ZodError } from 'zod';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Global Express error handler returning { message, status, timestamp }.
 */
export function errorHandler(err, _req, res, _next) {
  let status = err.status || 500;
  let message = err.message || 'Internal server error';

  if (err instanceof ZodError) {
    status = 400;
    message = err.errors
      .map((issue) => {
        const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
        return `${path}${issue.message}`;
      })
      .join('; ');
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = err.name === 'TokenExpiredError' ? 'Session expired. Please sign in again.' : 'Invalid authentication token.';
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    status = 400;
    message = 'Malformed JSON request body.';
  } else if (err.name === 'MulterError') {
    status = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 5 MB size limit.'
        : err.message;
  } else if (err.code === 'P2002') {
    status = 409;
    const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field';
    message = `A record with this ${fields} already exists.`;
  } else if (err.code === 'P2025') {
    status = 404;
    message = 'Requested record was not found.';
  } else if (err.code === 'P2003') {
    status = 400;
    message = 'Referenced record does not exist.';
  }

  if (status >= 500) {
    console.error('[Error]', err);
  }

  res.status(status).json({
    message,
    status,
    timestamp: new Date().toISOString(),
  });
}
