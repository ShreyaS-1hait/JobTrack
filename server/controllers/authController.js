import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    const err = new Error('Authentication is not configured');
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
});

export const register = async (req, res, next) => {
  try {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawEmail =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';

    const errors = {};
    if (!rawName) errors.name = 'Name is required';
    if (!rawEmail) {
      errors.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(rawEmail)) {
      errors.email = 'Please provide a valid email address';
    }
    if (!rawPassword) {
      errors.password = 'Password is required';
    } else if (rawPassword.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Validation failed', errors });
    }

    const existingUser = await User.findOne({ email: rawEmail });
    if (existingUser) {
      return res.status(400).json({
        message: 'An account with this email already exists',
      });
    }

    const user = await User.create({
      name: rawName,
      email: rawEmail,
      password: rawPassword,
    });

    const token = signToken(user._id);

    return res.status(201).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(400).json({
        message: 'An account with this email already exists',
      });
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const rawEmail =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawEmail || !rawPassword) {
      return res.status(400).json({
        message: 'Email and password are required',
      });
    }

    const user = await User.findOne({ email: rawEmail }).select('+password');
    if (!user || !(await user.comparePassword(rawPassword))) {
      return res.status(401).json({
        message: 'Invalid email or password',
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    user: formatUser(req.user),
  });
};
