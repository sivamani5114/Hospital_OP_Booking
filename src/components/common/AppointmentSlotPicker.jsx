// AppointmentSlotPicker.jsx — doctor-aware slot picker.
// Slots come from the doctor's availableDays/availableTime roster;
// past, booked/full and leave-day slots are disabled.
import React, { useState } from 'react';
import { Clock, ChevronLeft, ChevronRight, CheckCircle2, XCircle } from 'lucide-react';
import { generateSlots, doctorAvailableOnDay, isDoctorOnLeave } from '../../utils/validation';

function localDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getNext14Days() {
  const days = [];
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    days.push({
      dateStr: localDateStr(d),
      dateObj: d,
      label: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short' }),
      day: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      isWeekend: d.getDay() === 0 || d.getDay() === 6,
    });
  }
  return days;
}

function SlotButton({ slot, selected, onSelect }) {
  const disabled = slot.isFull || slot.isPast;
  const isSelected = selected === slot.time;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => !disabled && onSelect(slot.time)}
      className={`
        relative px-3 py-2 rounded-xl text-[11px] font-semibold border transition-all flex items-center gap-1
        ${disabled
          ? 'bg-rose-500/5 border-rose-500/20 text-rose-400/50 cursor-not-allowed line-through'
          : isSelected
            ? 'bg-cyan-500 border-cyan-400 text-white shadow-lg shadow-cyan-500/30'
            : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-300'
        }
      `}
    >
      {disabled ? <XCircle className="w-3 h-3" /> : isSelected ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3 opacity-50" />}
      {slot.time}
      {slot.isFull && <span className="absolute -top-2 -right-2 bg-rose-500 text-white text-[8px] px-1 rounded-full font-bold">FULL</span>}
      {!slot.isFull && slot.isPast && <span className="absolute -top-2 -right-2 bg-slate-500 text-white text-[8px] px-1 rounded-full font-bold">PAST</span>}
    </button>
  );
}

export default function AppointmentSlotPicker({ doctor, doctorId, existingBookings = [], selectedDate, selectedTime, onDateChange, onTimeChange }) {
  const days = getNext14Days();
  const [dayOffset, setDayOffset] = useState(0);
  const effectiveDoctor = doctor || { _id: doctorId };

  const selectedDateObj = selectedDate ? new Date(`${selectedDate}T00:00:00`) : null;
  const doctorOff = selectedDateObj && doctor ? !doctorAvailableOnDay(doctor, selectedDateObj) : false;
  const onLeave = selectedDate && doctor ? isDoctorOnLeave(doctor, selectedDate) : false;
  const slots = selectedDate && !doctorOff && !onLeave
    ? generateSlots(effectiveDoctor, selectedDate, existingBookings)
    : [];
  const freeCount = slots.filter((s) => !s.isFull && !s.isPast).length;
  const groups = [
    { label: '🌅 Morning', cls: 'text-amber-400', items: slots.filter((s) => s.minutes < 12 * 60) },
    { label: '☀️ Afternoon', cls: 'text-orange-400', items: slots.filter((s) => s.minutes >= 12 * 60 && s.minutes < 16 * 60) },
    { label: '🌙 Evening', cls: 'text-indigo-400', items: slots.filter((s) => s.minutes >= 16 * 60) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      <div>
        <div className="flex justify-between items-center mb-2">
          <label className="text-slate-400 font-semibold text-xs">📅 Select Appointment Date (Next 2 Weeks)</label>
          <span className="text-[10px] text-cyan-400 font-mono">14 Days Advance Window</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDayOffset(Math.max(0, dayOffset - 1))}
            disabled={dayOffset === 0}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 disabled:opacity-30 hover:border-cyan-500/40 hover:text-white cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <div className="flex-1 grid grid-cols-4 gap-1.5 overflow-hidden">
            {days.slice(dayOffset, dayOffset + 4).map((d) => {
              const off = doctor ? !doctorAvailableOnDay(doctor, d.dateObj) || isDoctorOnLeave(doctor, d.dateStr) : false;
              return (
                <button
                  key={d.dateStr}
                  type="button"
                  disabled={off}
                  title={off ? 'Doctor not available on this day' : ''}
                  onClick={() => { onDateChange(d.dateStr); onTimeChange(''); }}
                  className={`p-2 rounded-xl text-center transition-all border ${
                    off
                      ? 'bg-slate-950 border-slate-800 text-slate-600 cursor-not-allowed line-through'
                      : selectedDate === d.dateStr
                        ? 'bg-cyan-500 border-cyan-400 text-white shadow-lg shadow-cyan-500/20 cursor-pointer'
                        : d.isWeekend
                          ? 'bg-slate-900 border-amber-500/20 text-amber-400 hover:border-amber-500/40 cursor-pointer'
                          : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-cyan-500/30 cursor-pointer'
                  }`}
                >
                  <div className="text-[10px] font-bold">{d.label}</div>
                  <div className="text-[11px] mt-0.5">{d.day}</div>
                  {off && <div className="text-[8px] font-bold no-underline">OFF</div>}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setDayOffset(Math.min(days.length - 4, dayOffset + 1))}
            disabled={dayOffset >= days.length - 4}
            className="p-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-400 disabled:opacity-30 hover:border-cyan-500/40 hover:text-white cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
        {doctor?.availableDays && (
          <p className="text-[10px] text-slate-500 mt-1.5">Doctor available: {doctor.availableDays}{doctor.availableTime ? ` · ${doctor.availableTime}` : ''}</p>
        )}
      </div>

      {selectedDate && (doctorOff || onLeave) && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold rounded-2xl px-4 py-3">
          {onLeave ? 'Doctor is on leave on this date. Please pick another date.' : `Doctor is not available on this day (${doctor?.availableDays || ''}). Please pick another date.`}
        </div>
      )}

      {selectedDate && !doctorOff && !onLeave && (
        <>
          <div className="flex items-center gap-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-cyan-500 inline-block" /> Selected</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-700 inline-block" /> Available</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500 inline-block" /> Booked / Past</span>
            <span className="ml-auto font-semibold">{freeCount} slots free</span>
          </div>

          {slots.length === 0 ? (
            <p className="text-xs text-slate-500 font-semibold">No slots for this date. Please pick another date.</p>
          ) : freeCount === 0 ? (
            <p className="text-xs text-rose-600 font-semibold">All slots are booked or past for this date. Please pick another date.</p>
          ) : null}

          <div className="space-y-3">
            {groups.map((g) => (
              <div key={g.label}>
                <div className="flex items-center gap-2 mb-2">
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${g.cls}`}>{g.label}</span>
                  <span className="text-[10px] text-slate-500">({g.items.filter((s) => !s.isFull && !s.isPast).length} slots free)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((s) => (
                    <SlotButton key={s.time} slot={s} selected={selectedTime} onSelect={onTimeChange} />
                  ))}
                </div>
              </div>
            ))}
          </div>
          {!selectedTime && freeCount > 0 && (
            <p className="text-[11px] text-amber-600 font-semibold">Please select a time slot to continue.</p>
          )}
        </>
      )}
    </div>
  );
}
