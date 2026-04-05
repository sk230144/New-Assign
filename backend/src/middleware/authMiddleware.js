import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';

export const protect = async (req, _res, next) => {
  const header = req.headers.authorization;
  const queryToken = req.query.token;

  if (!header?.startsWith('Bearer ') && !queryToken) {
    next(new ApiError(401, 'Authentication required'));
    return;
  }

  const token = header?.startsWith('Bearer ') ? header.split(' ')[1] : queryToken;

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(decoded.userId);

    if (!user) {
      next(new ApiError(401, 'User no longer exists'));
      return;
    }

    req.user = user;
    next();
  } catch {
    next(new ApiError(401, 'Invalid token'));
  }
};

export const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user.role)) {
    next(new ApiError(403, 'Forbidden'));
    return;
  }

  next();
};
