import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import { sendEmail } from '../utils/sendEmail.js';
import { validatePassword } from '../utils/validatePassword.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
const googleClient = new OAuth2Client();

const getClientBaseUrl = () => {
  const raw =
    process.env.CLIENT_URL ||
    process.env.CLIENT_ORIGIN?.split(',')[0] ||
    'http://localhost:5173';
  return raw.trim().replace(/\/+$/, '');
};

const hashResetToken = (rawToken) =>
  crypto.createHash('sha256').update(rawToken).digest('hex');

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
    const passwordCheck = validatePassword(rawPassword);
    if (!passwordCheck.valid) {
      errors.password = passwordCheck.message;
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

export const forgotPassword = async (req, res, next) => {
  const genericResponse = {
    message: 'If an account exists for that email, a reset link has been sent.',
  };

  try {
    const rawEmail =
      typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';

    if (!rawEmail || !EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({ message: 'Please provide a valid email address' });
    }

    const user = await User.findOne({ email: rawEmail }).select('+password');
    if (!user || !user.password) {
      return res.status(200).json(genericResponse);
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = hashResetToken(rawToken);
    user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${getClientBaseUrl()}/?resetToken=${rawToken}`;
    const subject = 'Reset your JobTrack password';
    const text = [
      'You requested a password reset for your JobTrack account.',
      '',
      `Reset your password here (valid for 30 minutes):`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n');

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; color: #18181b; background: #faf9f6;">
        <h2 style="font-weight: 600; font-size: 20px; margin: 0 0 12px;">Reset your JobTrack password</h2>
        <p style="font-size: 14px; line-height: 1.55; color: #52525b; margin: 0 0 20px;">
          We received a request to reset the password for your account. Click the button below to choose a new password. This link expires in 30 minutes.
        </p>
        <p style="margin: 0 0 24px;">
          <a href="${resetUrl}" style="display: inline-block; background: #18181b; color: #faf9f6; text-decoration: none; font-size: 14px; font-weight: 500; padding: 10px 18px; border-radius: 6px;">Reset password</a>
        </p>
        <p style="font-size: 12px; line-height: 1.5; color: #71717a; margin: 0;">
          If the button does not work, copy and paste this link:<br />
          <a href="${resetUrl}" style="color: #4f46e5;">${resetUrl}</a>
        </p>
        <p style="font-size: 12px; color: #71717a; margin: 16px 0 0;">
          If you did not request this, you can safely ignore this email.
        </p>
      </div>
    `;

    try {
      await sendEmail({ to: user.email, subject, text, html });
    } catch (emailError) {
      user.resetPasswordToken = null;
      user.resetPasswordExpires = null;
      await user.save({ validateBeforeSave: false });
      console.error('Failed to send password reset email:', emailError.message);
    }

    return res.status(200).json(genericResponse);
  } catch (error) {
    return next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const rawToken =
      typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    const rawPassword =
      typeof req.body?.password === 'string' ? req.body.password : '';

    if (!rawToken) {
      return res.status(400).json({
        message: 'This reset link is invalid or has expired.',
      });
    }

    const passwordCheck = validatePassword(rawPassword);
    if (!passwordCheck.valid) {
      return res.status(400).json({
        message: passwordCheck.message,
      });
    }

    const hashedToken = hashResetToken(rawToken);
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res.status(400).json({
        message: 'This reset link is invalid or has expired.',
      });
    }

    // Setting user.password triggers the User schema pre('save') bcrypt hook once
    user.password = rawPassword;
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save();

    return res.status(200).json({
      message: 'Password updated. You can now sign in.',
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
