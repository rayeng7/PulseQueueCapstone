const mongoose = require('mongoose');

const queueEntrySchema = new mongoose.Schema(
  {
    clinic_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Clinic',
      required: true,
      index: true,
    },
    patient_name: {
      type: String,
      required: true,
      trim: true,
    },
    phone_number: {
      type: String,
      trim: true,
      default: '',
    },
    reason: {
      type: String,
      trim: true,
      default: 'General Consultation',
    },
    status: {
      type: String,
      enum: ['WAITING', 'CALLED', 'COMPLETED', 'NO_SHOW'],
      default: 'WAITING',
      index: true,
    },
    position: {
      type: Number,
      required: true,
    },
    guest_token: {
      type: String,
      required: true,
    },
    joined_at: {
      type: Date,
      default: Date.now,
    },
    called_at: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('QueueEntry', queueEntrySchema);
