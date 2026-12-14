export function notFound(req, res) {
  res
    .status(404)
    .json({ success: false, error: { code: 'NOT_FOUND', message: 'Resource not found' } });
}
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status =
    err.type === 'entity.too.large' ? 413 : [400, 415].includes(err.status) ? 400 : 500;
  if (status === 500) req.log.error('Unexpected server error');
  const error =
    status === 500
      ? { code: 'INTERNAL_ERROR', message: 'Unexpected server error' }
      : {
          code: 'VALIDATION_ERROR',
          message: status === 413 ? 'Body exceeds 10 KB' : 'Invalid request',
        };
  res.status(status).json({ success: false, error });
}
