require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const connectDB = require('./config/db');
const Clinic = require('./models/Clinic');
const QueueEntry = require('./models/QueueEntry');

const seed = async () => {
  await connectDB();
  await Clinic.deleteMany({});
  await QueueEntry.deleteMany({});

  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash('admin123', salt);
  const staffHash = await bcrypt.hash('staff123', salt);

  const clinic = await Clinic.create({
    name: 'Cedar Valley Family Clinic',
    slug: 'cedar-valley',
    avg_consult_min: 12,
    is_open: true,
    staff: [
      {
        name: 'Dr. Maya Haddad',
        email: 'admin@cedarvalley.com',
        password_hash: adminHash,
        role: 'ADMIN',
      },
      {
        name: 'Karim Nassar (Reception)',
        email: 'reception@cedarvalley.com',
        password_hash: staffHash,
        role: 'STAFF',
      },
    ],
  });

  await QueueEntry.insertMany([
    {
      clinic_id: clinic._id,
      patient_name: 'Nadia Khoury',
      phone_number: '70-111-222',
      reason: 'Annual Checkup',
      status: 'WAITING',
      position: 1,
      guest_token: crypto.randomBytes(16).toString('hex'),
    },
    {
      clinic_id: clinic._id,
      patient_name: 'Tarek Mansour',
      phone_number: '71-333-444',
      reason: 'Dental Pain',
      status: 'WAITING',
      position: 2,
      guest_token: crypto.randomBytes(16).toString('hex'),
    },
    {
      clinic_id: clinic._id,
      patient_name: 'Layla Saab',
      phone_number: '03-555-666',
      reason: 'Lab Results Review',
      status: 'WAITING',
      position: 3,
      guest_token: crypto.randomBytes(16).toString('hex'),
    },
  ]);

  console.log('Seed complete!');
  console.log('Clinic slug: cedar-valley');
  console.log('Admin login: admin@cedarvalley.com / admin123');
  console.log('Staff login: reception@cedarvalley.com / staff123');
  process.exit(0);
};

seed();
