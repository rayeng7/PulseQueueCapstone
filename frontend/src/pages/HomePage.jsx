
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight, Building2 } from 'lucide-react';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function HomePage() {
  const [clinics, setClinics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadClinics = async () => {
      try {
        const res = await fetch(`${API_URL}/api/clinics`);

        if (!res.ok) {
          throw new Error('Could not load available clinics.');
        }

        const data = await res.json();
        setClinics(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading clinics:', err);
        setError('Unable to load clinics. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    loadClinics();
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <div className="text-center max-w-2xl mx-auto mb-12">
        <span className="inline-block px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-xs font-semibold uppercase tracking-wide mb-3">
          Live Virtual Waiting Room
        </span>
        <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-4">
          Skip the crowded lobby. Track your clinic turn in real time.
        </h1>
        <p className="text-slate-600 text-lg">
          Join a local clinic queue from your phone, watch live wait times update automatically via WebSockets, and walk in right when called.
        </p>
      </div>

      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-teal-600" />
          Available Clinics
        </h2>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading clinics...</p>
      ) : error ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
          <p className="text-red-600">{error}</p>
        </div>
      ) : clinics.length === 0 ? (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center">
          <p className="text-slate-600 mb-4">No clinics registered yet.</p>
          <Link
            to="/register"
            className="inline-block px-5 py-2.5 bg-teal-600 text-white font-medium rounded-lg hover:bg-teal-700"
          >
            Create the First Clinic
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {clinics.map((clinic) => (
            <div
              key={clinic._id}
              className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      clinic.is_open
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {clinic.is_open ? 'Queue Open' : 'Check-Ins Paused'}
                  </span>
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> ~{clinic.avg_consult_min}m / visit
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-900 mb-1">
                  {clinic.name}
                </h3>
                <p className="text-xs text-slate-400 mb-6">
                  /clinic/{clinic.slug}
                </p>
              </div>

              <Link
                to={`/clinic/${clinic.slug}`}
                className="w-full py-2.5 px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-medium text-sm flex items-center justify-center gap-2 transition"
              >
                <span>Virtual Check-In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

