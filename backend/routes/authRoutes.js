
const express = require('express');
const bcrypt = require('bcryptjs');
const Clinic = require('../models/Clinic');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Register a new clinic and its admin
router.post('/register-clinic', async (req, res) => {
  try {
    const {
      clinicName,
      slug,
      avgConsultMin,
      adminName,
      email,
      password,
    } = req.body;

    if (!clinicName || !slug || !adminName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const cleanSlug = slug
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]/g, '-');

    const normalizedEmail = email.toLowerCase().trim();

    const existingClinic = await Clinic.findOne({ slug: cleanSlug });

    if (existingClinic) {
      return res.status(409).json({
        message: 'Clinic URL slug is already taken.',
      });
    }

    const existingStaffEmail = await Clinic.findOne({
      'staff.email': normalizedEmail,
    });

    if (existingStaffEmail) {
      return res.status(409).json({
        message: 'Email is already registered to a clinic.',
      });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const clinic = await Clinic.create({
      name: clinicName,
      slug: cleanSlug,
      avg_consult_min: Number(avgConsultMin) || 15,
      is_open: true,
      staff: [
        {
          name: adminName,
          email: normalizedEmail,
          password_hash,
          role: 'ADMIN',
        },
      ],
    });

    const adminUser = clinic.staff[0];

    // Regenerate the session before authenticating
    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({
          message: 'Failed to create session.',
        });
      }

      req.session.user = {
        userId: adminUser._id,
        clinicId: clinic._id,
        clinicSlug: clinic.slug,
        clinicName: clinic.name,
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      };

      // Save the session before sending the response
      req.session.save((saveErr) => {
        if (saveErr) {
          return res.status(500).json({
            message: 'Failed to save session.',
          });
        }

        res.status(201).json({
          message: 'Clinic and Admin account created successfully.',
          user: req.session.user,
        });
      });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: 'Email and password are required.',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();

    const clinic = await Clinic.findOne({
      'staff.email': normalizedEmail,
    });

    if (!clinic) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    const staffMember = clinic.staff.find(
      (staff) => staff.email === normalizedEmail
    );

    const isMatch = await bcrypt.compare(
      password,
      staffMember.password_hash
    );

    if (!isMatch) {
      return res.status(401).json({
        message: 'Invalid email or password.',
      });
    }

    // Regenerate the session after successful authentication
    req.session.regenerate((err) => {
      if (err) {
        return res.status(500).json({
          message: 'Failed to create session.',
        });
      }

      req.session.user = {
        userId: staffMember._id,
        clinicId: clinic._id,
        clinicSlug: clinic.slug,
        clinicName: clinic.name,
        name: staffMember.name,
        email: staffMember.email,
        role: staffMember.role,
      };

      // Save the session before sending the response
      req.session.save((saveErr) => {
        if (saveErr) {
          return res.status(500).json({
            message: 'Failed to save session.',
          });
        }

        res.json({
          message: 'Logged in successfully.',
          user: req.session.user,
        });
      });
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({
        message: 'Failed to log out.',
      });
    }

    // Keep this name aligned with your server.js session configuration.
    // If you did not set a custom session name, use connect.sid.
    const cookieName = process.env.SESSION_COOKIE_NAME || 'connect.sid';

    res.clearCookie(cookieName, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite:
        process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    });

    res.json({ message: 'Logged out successfully.' });
  });
});

// Get current logged-in user
router.get('/me', (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ user: null });
  }

  res.json({ user: req.session.user });
});

// Create staff (Admin only)
router.post('/staff', requireAuth, requireAdmin, async (req, res) => {
  // Keep your existing staff creation implementation here.
});

module.exports = router;
