import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import { BellRing, Clock, CheckCircle2, XCircle } from 'lucide-react';

const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export default function TicketTrackerPage() {
  const { entryId } = useParams();
  const navigate = useNavigate();
  const [ticket, setTicket] = useState(null);
  const [calledBanner, setCalledBanner] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTicket = async () => {
    try {
      const res = await fetch(`${API_URL}/api/queue/ticket/${entryId}`);
      if (!res.ok) return;
      const data = await res.json();
      setTicket(data.entry);
      if (data.entry.status === 'CALLED') {
        setCalledBanner(true);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTicket();
  }, [entryId]);

  useEffect(() => {
    if (!ticket?.clinic_id?._id) return;

    const socket = io(API_URL || undefined, { withCredentials: true });
    socket.emit('join_clinic_room', ticket.clinic_id._id);
    socket.emit('join_ticket_room', entryId);

    socket.on('queue_updated', () => {
      fetchTicket();
    });

    socket.on('patient_called', (payload) => {
      if (payload.entryId === entryId) {
        setCalledBanner(true);
        fetchTicket();
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [ticket?.clinic_id?._id, entryId]);

  const handleLeaveQueue = async () => {
    const guest_token = localStorage.getItem(`pq_token_${entryId}`);
    if (!guest_token) return alert('Guest session token missing.');
    await fetch(`${API_URL}/api/queue/ticket/${entryId}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ guest_token }),
    });
    navigate('/');
  };

  if (loading) return <div className="p-10 text-center text-slate-500">Loading your live ticket...</div>;
  if (!ticket) return <div className="p-10 text-center text-red-600">Ticket not found.</div>;

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      {calledBanner && ticket.status === 'CALLED' && (
        <div className="mb-6 p-5 rounded-2xl bg-emerald-600 text-white shadow-lg animate-pulse flex items-center gap-4">
          <BellRing className="w-10 h-10 shrink-0" />
          <div>
            <h2 className="font-extrabold text-lg">It's Your Turn!</h2>
            <p className="text-sm text-emerald-100">
              Please proceed to the front desk / exam room now.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-600 mb-1">
          {ticket.clinic_id?.name}
        </p>
        <h1 className="text-2xl font-bold text-slate-900 mb-6">{ticket.patient_name}</h1>

        {ticket.status === 'WAITING' && (
          <>
            <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 mb-6">
              <p className="text-sm text-slate-500 mb-1">Your Live Position</p>
              <div className="text-6xl font-black text-teal-600">#{ticket.position}</div>
              <div className="mt-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-sm font-medium">
                <Clock className="w-4 h-4" />
                <span>Est. Wait: ~{ticket.estimated_wait_min} mins</span>
              </div>
            </div>

            <p className="text-xs text-slate-400 mb-6">
              Keep this tab open — your position updates automatically in real time without refreshing.
            </p>

            <button
              onClick={handleLeaveQueue}
              className="w-full py-2.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 text-sm font-medium transition"
            >
              Leave Queue
            </button>
          </>
        )}

        {ticket.status === 'CALLED' && (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
            <BellRing className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
            <p className="font-bold text-lg">You Have Been Called</p>
            <p className="text-sm text-emerald-700 mt-1">Head inside for your appointment.</p>
          </div>
        )}

        {ticket.status === 'COMPLETED' && (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700">
            <CheckCircle2 className="w-10 h-10 text-teal-600 mx-auto mb-2" />
            <p className="font-bold text-lg">Visit Completed</p>
            <p className="text-sm text-slate-500 mt-1">Thank you for visiting {ticket.clinic_id?.name}.</p>
          </div>
        )}

        {ticket.status === 'NO_SHOW' && (
          <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-800">
            <XCircle className="w-10 h-10 text-red-500 mx-auto mb-2" />
            <p className="font-bold text-lg">Removed / No-Show</p>
            <p className="text-sm text-red-600 mt-1">Your ticket is no longer active.</p>
          </div>
        )}
      </div>
    </div>
  );
}