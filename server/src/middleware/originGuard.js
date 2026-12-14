export const originGuard = (origins) => (req, res, next) => {
  if (
    ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) &&
    (!origins.includes(req.get('origin')) ||
      req.get('x-requested-with') !== 'taskflow' ||
      req.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json')
  ) {
    return res
      .status(403)
      .json({ success: false, error: { code: 'CSRF_REJECTED', message: 'Request rejected' } });
  }
  next();
};
