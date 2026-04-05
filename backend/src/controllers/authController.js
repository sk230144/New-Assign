import { User } from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/apiError.js';
import { createToken } from '../utils/jwt.js';

const buildAuthResponse = (user) => ({
  token: createToken({ userId: user._id.toString() }),
  user: {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    tenantId: user.tenantId,
  },
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role = 'viewer', tenantId } = req.body;

  if (!name || !email || !password || !tenantId) {
    throw new ApiError(400, 'Name, email, password, and tenantId are required');
  }

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, 'Email already registered');
  }

  const user = await User.create({
    name,
    email,
    password,
    role,
    tenantId,
  });

  res.status(201).json(buildAuthResponse(user));
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }

  res.json(buildAuthResponse(user));
});

export const me = asyncHandler(async (req, res) => {
  res.json({
    user: {
      id: req.user._id.toString(),
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      tenantId: req.user.tenantId,
    },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const users =
    req.user.role === 'admin'
      ? await User.find().sort({ createdAt: -1 })
      : await User.find({ tenantId: req.user.tenantId }).sort({ createdAt: -1 });

  res.json({
    users: users.map((user) => ({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
    })),
  });
});
