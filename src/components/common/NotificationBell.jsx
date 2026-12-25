import React, { useState, useEffect, useRef } from 'react';
import { useDb } from '../../context/DbContext';
import { useAuth } from '../../context/AuthContext';
import { Bell, X, CheckCheck } from 'lucide-react';

export default function NotificationBell() {
  const { currentUser } = useAuth();
  const { notifications, markNotificationRead, clearNotifications, bookings, addNotification } = useDb();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  const myNotifs = notifications.filter(n => n.userId === currentUser?._id || n.userId === currentUser?.phone);
  const unread = myNotifs.filter(n => !n.read).length;

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  // Check upcoming appointments within 48h and create reminder notifications
  useEffect(() => {
    if (!currentUser || currentUser.role !== 'USER') return;

    const today = new Date();
    const userBookings = bookings.filter(b =>
      (b.userId === currentUser._id || b.userPhone === currentUser.phone) && b.status === 'Confirmed'
    );

    userBookings.forEach(b => {
      const apptDate = new Date(b.date);
      const diffHours = (apptDate - today) / (1000 * 60 * 60);

      if (diffHours > 0 && diffHours <= 48) {
        const alreadyExists = notifications.some(n =>
          n.bookingId === b._id && n.type === 'REMINDER'
        );
        if (!alreadyExists) {
          addNotification({
            userId: currentUser._id,
            type: 'REMINDER',
            bookingId: b._id,
            icon: '📅',
            title: 'Upcoming Appointment Reminder',
            message: `Your OP with ${b.doctorName} at ${b.hospitalName} is on ${b.date} at ${b.time}.`,
          });
        }
      }
    });
  }, [bookings, currentUser]);

  if (!currentUser) return null;

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label="Notifications"
        className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 hover:bg-white hover:border-cyan-400 text-slate-600 hover:text-cyan-700 transition-all cursor-pointer shadow-sm"
      >
        <Bell className="w-4 h-4" />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 bg-rose-600 text-white text-[9px] font-extrabold rounded-full flex items-center justify-center shadow-sm ring-2 ring-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {open && (
        <div className="absolute right-0 top-12 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden animate-fadeIn">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/70">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Bell className="w-4 h-4 text-cyan-700" />
              Notifications
              {unread > 0 && (
                <span className="bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unread} new
                </span>
              )}
            </h4>
            <div className="flex items-center gap-2">
              {myNotifs.length > 0 && (
                <button
                  type="button"
                  onClick={clearNotifications}
                  className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" /> Clear all
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-0.5 rounded-lg hover:bg-slate-200/60 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {myNotifs.length === 0 ? (
              <div className="py-10 px-6 text-center text-slate-400 text-xs">
                <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="font-semibold text-slate-600">You're all caught up</p>
                <p className="mt-0.5 text-[11px]">New booking alerts and reminders will appear here.</p>
              </div>
            ) : (
              myNotifs.map(n => (
                <div
                  key={n._id}
                  onClick={() => markNotificationRead(n._id)}
                  className={`p-3.5 cursor-pointer hover:bg-slate-50 transition-colors ${!n.read ? 'bg-cyan-50/50 border-l-2 border-cyan-600' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-lg leading-none mt-0.5">{n.icon || '🔔'}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900">{n.title}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1 tabular-nums">{new Date(n.createdAt).toLocaleString('en-IN')}</p>
                    </div>
                    {!n.read && <div className="w-2 h-2 bg-cyan-600 rounded-full mt-1.5 shrink-0" />}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
