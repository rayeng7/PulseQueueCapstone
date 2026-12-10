const mongoose = require('mongoose');

const staffSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true,
  },
  password_hash: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['ADMIN', 'STAFF'],
    default: 'STAFF',
  },
});

const clinicSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    avg_consult_min: {
      type: Number,
      default: 15,
      min: 1,
    },
    is_open: {
      type: Boolean,
      default: true,
    },
    staff: [staffSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Clinic', clinicSchema);
