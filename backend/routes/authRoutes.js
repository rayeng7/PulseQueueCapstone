const express = require('express');
const bcrypt = require('bcryptjs');
const Clinic = require('../models/Clinic');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register-clinic
// Creates a new clinic and registers the initial ADMIN staff member
router.post('/register-clinic', async (req, res) => {
  try {
    const { clinicName, slug, avgConsultMin, adminName, email, password } = req.body;

    if (!clinicName || !slug || !adminName || !email || !password) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    const cleanSlug = slug.toLowerCase().trim().replace(/[^a-z0-9-]/g, '-');
    const existingClinic = await Clinic.findOne({ slug: cleanSlug });
    if (existingClinic) {
      return res.status(409).json({ message: 'Clinic URL slug is already taken.' });
    }

    const existingStaffEmail = await Clinic.findOne({ 'staff.email': email.toLowerCase().trim() });
    if (existingStaffEmail) {
      return res.status(409).json({ message: 'Email is already registered to a clinic.' });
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
          email: email.toLowerCase().trim(),
          password_hash,
          role: 'ADMIN',
        },
      ],
    });

    const adminUser = clinic.staff[0];
    req.session.user = {
      userId: adminUser._id,
      clinicId: clinic._id,
      clinicSlug: clinic.slug,
      clinicName: clinic.name,
      name: adminUser.name,
      email: adminUser.email,
      role: adminUser.role,
    };

    res.status(201).json({
      message: 'Clinic and Admin account created successfully.',
      user: req.session.user,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/login
// Authenticates staff/admin across embedded clinic staff sub-documents
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const clinic = await Clinic.findOne({ 'staff.email': normalizedEmail });
    if (!clinic) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const staffMember = clinic.staff.find((s) => s.email === normalizedEmail);
    const isMatch = await bcrypt.compare(password, staffMember.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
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

    res.json({
      message: 'Logged in successfully.',
      user: req.session.user,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: 'Failed to log out.' });
    }
    res.clearCookie('connect.sid');
    res.json({ message: 'Logged out successfully.' });
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ user: null });
  }
  res.json({ user: req.session.user });
});

// POST /api/auth/staff (Admin only: add receptionist or doctor to the clinic)
router.post('/staff', requireAuth, requireAdmin, async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const emailTaken = await Clinic.findOne({ 'staff.email': normalizedEmail });
    if (emailTaken) {
      return res.status(409).json({ message: 'Email already in use.' });
    }

    const clinic = await Clinic.findById(req.session.user.clinicId);
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    clinic.staff.push({
      name,
      email: normalizedEmail,
      password_hash,
      role: role === 'ADMIN' ? 'ADMIN' : 'STAFF',
    });

    await clinic.save();
    const added = clinic.staff[clinic.staff.length - 1];

    res.status(201).json({
      message: 'Staff member added.',
      staff: {
        _id: added._id,
        name: added.name,
        email: added.email,
        role: added.role,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
