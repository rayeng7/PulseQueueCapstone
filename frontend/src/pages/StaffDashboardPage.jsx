import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { QRCodeSVG } from 'qrcode.react';
import {
  Megaphone,
  CheckCircle,
  UserX,
  ArrowUpCircle,
  PauseCircle,
  PlayCircle,
  UserPlus,
  QrCode,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function StaffDashboardPage() {
  const { user } = useAuth();
  const [clinic, setClinic] = useState(null);
  const [queue, setQueue] = useState([]);
  const [showQR, setShowQR] = useState(false);

  // Admin: add new staff member state
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState('STAFF');
  const [staffMsg, setStaffMsg] = useState('');

  const loadData = async () => {
    const [clinicRes, queueRes] = await Promise.all([
      fetch(`${API_URL}/api/clinics/manage/details`, { credentials: 'include' }),
      fetch(`${API_URL}/api/queue/manage/active`, { credentials: 'include' }),
    ]);
    if (clinicRes.ok) setClinic(await clinicRes.json());
    if (queueRes.ok) setQueue(await queueRes.json());
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!user?.clinicId) return;
    const socket = io(API_URL || undefined, { withCredentials: true });
    socket.emit('join_clinic_room', user.clinicId);

    socket.on('queue_updated', (updatedQueue) => {
      setQueue(updatedQueue);
    });

    socket.on('clinic_updated', (updates) => {
      setClinic((prev) => (prev ? { ...prev, ...updates } : prev));
    });

    return () => socket.disconnect();
  }, [user?.clinicId]);

  const handleCallNext = async () => {
    const res = await fetch(`${API_URL}/api/queue/manage/call-next`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      const data = await res.json();
      alert(data.message);
    }
  };

  const handleStatusChange = async (entryId, status) => {
    await fetch(`${API_URL}/api/queue/manage/${entryId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
  };

  const handlePrioritize = async (entryId) => {
    await fetch(`${API_URL}/api/queue/manage/${entryId}/prioritize`, {
      method: 'PATCH',
      credentials: 'include',
    });
  };

  const handleToggleOpen = async () => {
    if (!clinic) return;
    await fetch(`${API_URL}/api/clinics/manage/settings`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ is_open: !clinic.is_open }),
    });
  };

  const handleAddStaff = async (e) => {
    e.preventDefault();
    setStaffMsg('');
    const res = await fetch(`${API_URL}/api/auth/staff`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        name: staffName,
        email: staffEmail,
        password: staffPassword,
        role: staffRole,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setStaffMsg('Staff member added!');
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
      loadData();
    } else {
      setStaffMsg(data.message);
    }
  };

  const waitingPatients = queue.filter((q) => q.status === 'WAITING');
  const calledPatients = queue.filter((q) => q.status === 'CALLED');
  const checkInUrl = clinic ? `${window.location.origin}/clinic/${clinic.slug}` : '';

  if (!clinic) return <div className="p-10 text-center text-slate-500">Loading dashboard...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      {/* Top Header & Controls */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{clinic.name}</h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                clinic.is_open ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
              }`}
            >
              {clinic.is_open ? 'Check-Ins Open' : 'Check-Ins Paused'}
            </span>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Logged in as <strong>{user.name}</strong> ({user.role}) • Avg Consult: {clinic.avg_consult_min} min
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setShowQR(!showQR)}
            className="px-4 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium text-sm flex items-center gap-2"
          >
            <QrCode className="w-4 h-4" />
            <span>{showQR ? 'Hide Lobby QR' : 'Lobby QR Code'}</span>
          </button>

          <button
            onClick={handleToggleOpen}
            className={`px-4 py-2.5 rounded-lg font-medium text-sm flex items-center gap-2 border ${
              clinic.is_open
                ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                : 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            {clinic.is_open ? (
              <>
                <PauseCircle className="w-4 h-4" />
                <span>Pause Check-Ins</span>
              </>
            ) : (
              <>
                <PlayCircle className="w-4 h-4" />
                <span>Resume Check-Ins</span>
              </>
            )}
          </button>

          <button
            onClick={handleCallNext}
            className="px-5 py-2.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm flex items-center gap-2 shadow-sm"
          >
            <Megaphone className="w-4 h-4" />
            <span>Call Next Patient</span>
          </button>
        </div>
      </div>

      {/* Printable Lobby QR Code Drawer */}
      {showQR && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8 flex flex-col sm:flex-row items-center gap-6">
          <div className="p-4 bg-white border border-slate-200 rounded-xl">
            <QRCodeSVG value={checkInUrl} size={140} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Lobby Check-In QR Code</h3>
            <p className="text-sm text-slate-600 mt-1 mb-3">
              Patients can scan this QR code or visit the direct link below to join the queue:
            </p>
            <code className="px-3 py-1.5 bg-slate-100 rounded text-xs text-teal-700 font-mono">
              {checkInUrl}
            </code>
          </div>
        </div>
      )}

      {/* Main Queue Columns */}
      <div className="grid lg:grid-cols-3 gap-8">
        {/* Waiting List (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-800">
            Waiting Room ({waitingPatients.length})
          </h2>

          {waitingPatients.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-500">
              No patients currently waiting.
            </div>
          ) : (
            <div className="space-y-3">
              {waitingPatients.map((patient) => (
                <div
                  key={patient._id}
                  className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-teal-50 text-teal-700 font-bold flex items-center justify-center shrink-0">
                      #{patient.position}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{patient.patient_name}</h3>
                      <p className="text-xs text-slate-500">
                        {patient.reason} • Est. wait: ~{patient.estimated_wait_min}m
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {patient.position > 1 && (
                      <button
                        onClick={() => handlePrioritize(patient._id)}
                        title="Move to #1 (Urgent)"
                        className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-medium flex items-center gap-1"
                      >
                        <ArrowUpCircle className="w-3.5 h-3.5" />
                        <span>Urgent</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleStatusChange(patient._id, 'CALLED')}
                      className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium"
                    >
                      Call
                    </button>
                    <button
                      onClick={() => handleStatusChange(patient._id, 'NO_SHOW')}
                      title="Mark No-Show"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                    >
                      <UserX className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Currently Called / In Consultation (1 col) */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-800">
            Currently Called ({calledPatients.length})
          </h2>

          {calledPatients.length === 0 ? (
            <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-sm text-slate-500">
              No patients currently called.
            </div>
          ) : (
            <div className="space-y-3">
              {calledPatients.map((patient) => (
                <div
                  key={patient._id}
                  className="bg-emerald-50/60 p-4 rounded-xl border border-emerald-200"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase text-emerald-700">Called Now</span>
                    <span className="text-xs text-slate-500">{patient.reason}</span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-lg mb-3">{patient.patient_name}</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleStatusChange(patient._id, 'COMPLETED')}
                      className="flex-1 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle className="w-4 h-4" />
                      <span>Complete Visit</span>
                    </button>
                    <button
                      onClick={() => handleStatusChange(patient._id, 'NO_SHOW')}
                      className="px-3 py-2 rounded-lg bg-white border border-red-200 text-red-600 hover:bg-red-50 text-xs font-medium"
                    >
                      No-Show
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Admin-only RBAC Staff Management Panel */}
          {user.role === 'ADMIN' && (
            <div className="mt-8 bg-white p-5 rounded-2xl border border-slate-200">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 mb-3">
                <Users className="w-4 h-4 text-teal-600" />
                <span>Clinic Staff (Admin RBAC)</span>
              </h3>

              <ul className="divide-y divide-slate-100 mb-4 text-sm">
                {clinic.staff?.map((s) => (
                  <li key={s._id} className="py-2 flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-800">{s.name}</p>
                      <p className="text-xs text-slate-400">{s.email}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700">
                      {s.role}
                    </span>
                  </li>
                ))}
              </ul>

              <form onSubmit={handleAddStaff} className="space-y-2.5 pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                  <UserPlus className="w-3.5 h-3.5" /> Add Staff Member
                </p>
                {staffMsg && <p className="text-xs text-teal-600">{staffMsg}</p>}
                <input
                  required
                  placeholder="Full Name"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300"
                />
                <input
                  required
                  type="email"
                  placeholder="Email"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full px-3 py-1.5 text-sm rounded-lg border border-slate-300"
                />
                <div className="flex gap-2">
                  <input
                    required
                    type="password"
                    placeholder="Password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    className="flex-1 px-3 py-1.5 text-sm rounded-lg border border-slate-300"
                  />
                  <select
                    value={staffRole}
                    onChange={(e) => setStaffRole(e.target.value)}
                    className="px-2 py-1.5 text-sm rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="STAFF">STAFF</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  Add Staff Account
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}