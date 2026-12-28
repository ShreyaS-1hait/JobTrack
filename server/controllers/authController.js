import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const googleClient = new OAuth2Client();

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

export const googleAuth = async (req, res, next) => {
  try {
    const credential =
      typeof req.body?.credential === 'string' ? req.body.credential.trim() : '';

    if (!credential) {
      return res.status(400).json({ message: 'Google credential token is required' });
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      console.error('GOOGLE_CLIENT_ID is not configured in server environment');
      return res.status(500).json({ message: 'Google Sign-In is not configured' });
    }

    let payload;
    try {
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: clientId,
      });
      payload = ticket.getPayload();
    } catch {
      return res.status(401).json({ message: 'Invalid or expired Google credential' });
    }

    const googleId = payload?.sub;
    const email =
      typeof payload?.email === 'string' ? payload.email.trim().toLowerCase() : '';
    const displayName =
      typeof payload?.name === 'string' && payload.name.trim()
        ? payload.name.trim()
        : email.split('@')[0];

    if (!googleId || !email) {
      return res.status(401).json({ message: 'Google account did not provide an email' });
    }

    if (payload.email_verified === false) {
      return res.status(401).json({ message: 'Google email is not verified' });
    }

    let user = await User.findOne({ email });
    if (user) {
      if (user.googleId && user.googleId !== googleId) {
        return res.status(401).json({
          message: 'This email is already linked to a different Google account',
        });
      }
      if (!user.googleId) {
        user.googleId = googleId;
        await user.save();
      }
    } else {
      user = await User.create({
        name: displayName,
        email,
        googleId,
      });
    }

    const token = signToken(user._id);

    return res.status(200).json({
      token,
      user: formatUser(user),
    });
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({
        message: 'Account conflict while signing in with Google. Please try again.',
      });
    }
    return next(error);
  }
};

export const getMe = async (req, res) => {
  return res.status(200).json({
    user: formatUser(req.user),
  });
};
