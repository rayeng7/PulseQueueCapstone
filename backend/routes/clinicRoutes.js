const express = require('express');
const Clinic = require('../models/Clinic');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// GET /api/clinics - List all clinics (public directory)
router.get('/', async (req, res) => {
  try {
    const clinics = await Clinic.find({}, 'name slug avg_consult_min is_open');
    res.json(clinics);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/clinics/:slug - Public clinic info for patient check-in page
router.get('/:slug', async (req, res) => {
  try {
    const clinic = await Clinic.findOne(
      { slug: req.params.slug.toLowerCase() },
      'name slug avg_consult_min is_open'
    );
    if (!clinic) {
      return res.status(404).json({ message: 'Clinic not found.' });
    }
    res.json(clinic);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/clinics/manage/details - Authenticated clinic details including staff list
router.get('/manage/details', requireAuth, async (req, res) => {
  try {
    const clinic = await Clinic.findById(req.session.user.clinicId).select('-staff.password_hash');
    if (!clinic) {
      return res.status(404).json({ message: 'Clinic not found.' });
    }
    res.json(clinic);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/clinics/manage/settings - Toggle open/pause check-ins or update avg consultation time
router.patch('/manage/settings', requireAuth, async (req, res) => {
  try {
    const { is_open, avg_consult_min } = req.body;
    const clinic = await Clinic.findById(req.session.user.clinicId);
    if (!clinic) {
      return res.status(404).json({ message: 'Clinic not found.' });
    }

    if (typeof is_open === 'boolean') {
      clinic.is_open = is_open;
    }
    if (avg_consult_min !== undefined && Number(avg_consult_min) >= 1) {
      clinic.avg_consult_min = Number(avg_consult_min);
    }

    await clinic.save();

    const io = req.app.get('io');
    io.to(`clinic_${clinic._id}`).emit('clinic_updated', {
      is_open: clinic.is_open,
      avg_consult_min: clinic.avg_consult_min,
    });

    res.json({
      message: 'Clinic settings updated.',
      clinic: {
        _id: clinic._id,
        name: clinic.name,
        slug: clinic.slug,
        is_open: clinic.is_open,
        avg_consult_min: clinic.avg_consult_min,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/clinics/manage/staff/:staffId - Admin removes a staff member
router.delete('/manage/staff/:staffId', requireAuth, requireAdmin, async (req, res) => {
  try {
    const clinic = await Clinic.findById(req.session.user.clinicId);
    if (req.params.staffId === String(req.session.user.userId)) {
      return res.status(400).json({ message: 'Cannot remove your own admin account.' });
    }
    clinic.staff = clinic.staff.filter((s) => String(s._id) !== req.params.staffId);
    await clinic.save();
    res.json({ message: 'Staff member removed.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
