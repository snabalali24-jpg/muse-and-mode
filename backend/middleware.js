const jwt = require('jsonwebtoken');
const { isValidObjectId } = require('mongoose');
const fail = (status, message) => Object.assign(new Error(message), { status });
function auth(req, res, next) {
  try {
    req.user = jwt.verify(/(?:^|; )token=([^;]+)/.exec(req.headers.cookie || '')?.[1], process.env.JWT_SECRET);
    next();
  } catch {
    next(fail(401, 'Please log in'));
  }
}
const admin = (req, res, next) => next(req.user.role === 'admin' ? undefined : fail(403, 'Admins only'));
const validId = (req, res, next, id) => next(isValidObjectId(id) ? undefined : fail(400, 'Invalid id'));
function errorHandler(err, req, res, next) {
  const status = err.status || (err.name === 'ValidationError' || err.name === 'CastError' ? 400 : 500);
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
}
module.exports = { fail, auth, admin, validId, errorHandler };
