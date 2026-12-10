const express = require('express');
const crypto = require('crypto');
const Clinic = require('../models/Clinic');
const QueueEntry = require('../models/QueueEntry');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Helper to re-index WAITING positions sequentially (1, 2, 3...) and broadcast via Socket.io
async function recalculateAndBroadcast(clinicId, io) {
  const clinic = await Clinic.findById(clinicId);
  const waitingList = await QueueEntry.find({
    clinic_id: clinicId,
    status: 'WAITING',
  }).sort({ position: 1, joined_at: 1 });

  for (let i = 0; i < waitingList.length; i++) {
    const expectedPos = i + 1;
    if (waitingList[i].position !== expectedPos) {
      waitingList[i].position = expectedPos;
      await waitingList[i].save();
    }
  }

  const activeEntries = await QueueEntry.find({
    clinic_id: clinicId,
    status: { $in: ['WAITING', 'CALLED'] },
  }).sort({ status: 1, position: 1, called_at: -1 });

  const enriched = activeEntries.map((entry) => ({
    ...entry.toObject(),
    estimated_wait_min:
      entry.status === 'WAITING' ? entry.position * clinic.avg_consult_min : 0,
  }));

  if (io) {
    io.to(`clinic_${clinicId}`).emit('queue_updated', enriched);
  }
  return enriched;
}

// POST /api/queue/:slug/join - Patient joins virtual queue (no SMS, uses guest session token)
router.post('/:slug/join', async (req, res) => {
  try {
    const { patient_name, phone_number, reason } = req.body;
    if (!patient_name || !patient_name.trim()) {
      return res.status(400).json({ message: 'Patient name is required.' });
    }

    const clinic = await Clinic.findOne({ slug: req.params.slug.toLowerCase() });
    if (!clinic) {
      return res.status(404).json({ message: 'Clinic not found.' });
    }
    if (!clinic.is_open) {
      return res.status(403).json({ message: 'Check-ins are currently paused for this clinic.' });
    }

    const waitingCount = await QueueEntry.countDocuments({
      clinic_id: clinic._id,
      status: 'WAITING',
    });

    const guestToken = crypto.randomBytes(16).toString('hex');

    const entry = await QueueEntry.create({
      clinic_id: clinic._id,
      patient_name: patient_name.trim(),
      phone_number: phone_number ? phone_number.trim() : '',
      reason: reason ? reason.trim() : 'General Consultation',
      status: 'WAITING',
      position: waitingCount + 1,
      guest_token: guestToken,
    });

    const io = req.app.get('io');
    await recalculateAndBroadcast(clinic._id, io);

    res.status(201).json({
      message: 'Joined queue successfully.',
      entry: {
        ...entry.toObject(),
        estimated_wait_min: entry.position * clinic.avg_consult_min,
      },
      clinic: {
        name: clinic.name,
        slug: clinic.slug,
        avg_consult_min: clinic.avg_consult_min,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/queue/ticket/:entryId - Live patient ticket status
router.get('/ticket/:entryId', async (req, res) => {
  try {
    const entry = await QueueEntry.findById(req.params.entryId).populate(
      'clinic_id',
      'name slug avg_consult_min is_open'
    );
    if (!entry) {
      return res.status(404).json({ message: 'Queue ticket not found.' });
    }

    const estimated_wait_min =
      entry.status === 'WAITING' ? entry.position * entry.clinic_id.avg_consult_min : 0;

    res.json({
      entry: {
        ...entry.toObject(),
        estimated_wait_min,
      },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/queue/ticket/:entryId/leave - Patient leaves queue voluntarily
router.post('/ticket/:entryId/leave', async (req, res) => {
  try {
    const { guest_token } = req.body;
    const entry = await QueueEntry.findById(req.params.entryId);
    if (!entry) {
      return res.status(404).json({ message: 'Ticket not found.' });
    }
    if (entry.guest_token !== guest_token) {
      return res.status(403).json({ message: 'Invalid guest token.' });
    }

    entry.status = 'NO_SHOW';
    entry.position = 0;
    await entry.save();

    const io = req.app.get('io');
    await recalculateAndBroadcast(entry.clinic_id, io);

    res.json({ message: 'You have left the queue.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/queue/manage/active - Staff dashboard: get active WAITING and CALLED patients
router.get('/manage/active', requireAuth, async (req, res) => {
  try {
    const clinicId = req.session.user.clinicId;
    const clinic = await Clinic.findById(clinicId);
    const activeEntries = await QueueEntry.find({
      clinic_id: clinicId,
      status: { $in: ['WAITING', 'CALLED'] },
    }).sort({ status: 1, position: 1, called_at: -1 });

    const enriched = activeEntries.map((entry) => ({
      ...entry.toObject(),
      estimated_wait_min:
        entry.status === 'WAITING' ? entry.position * clinic.avg_consult_min : 0,
    }));

    res.json(enriched);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/queue/manage/call-next - Staff calls the next WAITING patient in line
router.post('/manage/call-next', requireAuth, async (req, res) => {
  try {
    const clinicId = req.session.user.clinicId;
    const nextPatient = await QueueEntry.findOne({
      clinic_id: clinicId,
      status: 'WAITING',
    }).sort({ position: 1, joined_at: 1 });

    if (!nextPatient) {
      return res.status(404).json({ message: 'No waiting patients in the queue.' });
    }

    nextPatient.status = 'CALLED';
    nextPatient.position = 0;
    nextPatient.called_at = new Date();
    await nextPatient.save();

    const io = req.app.get('io');
    io.to(`ticket_${nextPatient._id}`).emit('patient_called', {
      entryId: nextPatient._id,
      patient_name: nextPatient.patient_name,
    });

    const updatedQueue = await recalculateAndBroadcast(clinicId, io);
    res.json({ message: `Called ${nextPatient.patient_name}`, called: nextPatient, queue: updatedQueue });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/queue/manage/:entryId/status - Call specific patient, mark COMPLETED, or NO_SHOW
router.patch('/manage/:entryId/status', requireAuth, async (req, res) => {
  try {
    const { status } = req.body;
    const allowed = ['WAITING', 'CALLED', 'COMPLETED', 'NO_SHOW'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ message: 'Invalid status.' });
    }

    const clinicId = req.session.user.clinicId;
    const entry = await QueueEntry.findOne({ _id: req.params.entryId, clinic_id: clinicId });
    if (!entry) {
      return res.status(404).json({ message: 'Queue entry not found.' });
    }

    entry.status = status;
    if (status === 'CALLED') {
      entry.position = 0;
      entry.called_at = new Date();
    } else if (status === 'COMPLETED' || status === 'NO_SHOW') {
      entry.position = 0;
    }
    await entry.save();

    const io = req.app.get('io');
    if (status === 'CALLED') {
      io.to(`ticket_${entry._id}`).emit('patient_called', {
        entryId: entry._id,
        patient_name: entry.patient_name,
      });
    }

    const updatedQueue = await recalculateAndBroadcast(clinicId, io);
    res.json({ message: `Status updated to ${status}`, queue: updatedQueue });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// PATCH /api/queue/manage/:entryId/prioritize - Move an urgent case to position #1
router.patch('/manage/:entryId/prioritize', requireAuth, async (req, res) => {
  try {
    const clinicId = req.session.user.clinicId;
    const entry = await QueueEntry.findOne({
      _id: req.params.entryId,
      clinic_id: clinicId,
      status: 'WAITING',
    });
    if (!entry) {
      return res.status(404).json({ message: 'Waiting entry not found.' });
    }

    // Shift everyone currently ahead down by 1
    await QueueEntry.updateMany(
      {
        clinic_id: clinicId,
        status: 'WAITING',
        position: { $lt: entry.position },
      },
      { $inc: { position: 1 } }
    );

    entry.position = 1;
    await entry.save();

    const io = req.app.get('io');
    const updatedQueue = await recalculateAndBroadcast(clinicId, io);
    res.json({ message: `${entry.patient_name} prioritized to #1`, queue: updatedQueue });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
