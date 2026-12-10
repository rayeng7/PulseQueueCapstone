import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterClinicPage() {
  const { registerClinic } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    clinicName: '',
    slug: '',
    avgConsultMin: 15,
    adminName: '',
    email: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
      ...(name === 'clinicName'
        ? { slug: value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') }
        : {}),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await registerClinic(form);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900 mb-1">Register Your Clinic</h1>
        <p className="text-sm text-slate-500 mb-6">
          Set up your virtual queue and Admin account in seconds.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm border border-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Clinic Name</label>
            <input
              name="clinicName"
              required
              value={form.clinicName}
              onChange={handleChange}
              placeholder="Cedar Valley Dental"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">URL Slug</label>
              <input
                name="slug"
                required
                value={form.slug}
                onChange={handleChange}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300 bg-slate-50 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Avg Consult (min)
              </label>
              <input
                name="avgConsultMin"
                type="number"
                min="1"
                required
                value={form.avgConsultMin}
                onChange={handleChange}
                className="w-full px-3.5 py-2 rounded-lg border border-slate-300"
              />
            </div>
          </div>

          <hr className="my-2 border-slate-200" />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Admin Full Name</label>
            <input
              name="adminName"
              required
              value={form.adminName}
              onChange={handleChange}
              placeholder="Dr. Maya Haddad"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Admin Email</label>
            <input
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="admin@clinic.com"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <input
              name="password"
              type="password"
              required
              value={form.password}
              onChange={handleChange}
              placeholder="Create a strong password"
              className="w-full px-3.5 py-2 rounded-lg border border-slate-300"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg transition"
          >
            {submitting ? 'Creating Clinic...' : 'Create Clinic & Launch Dashboard'}
          </button>
        </form>
      </div>
    </div>
  );
}
