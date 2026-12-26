import { getSupabase, isBackendConfigured } from '../lib/supabaseClient';

// Appointments sync (Phase 1). Used as fire-and-forget sync after a local
// booking succeeds, only when the backend is configured AND a backend
// patient session exists. It never blocks or breaks the local booking flow.
// Hospital/doctor are stored as name snapshots plus optional uuid FKs,
// because local sample hospitals/doctors do not have backend uuids yet
// (that mapping is Phase 1b).

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuidOrNull = (v) => (typeof v === 'string' && UUID_RE.test(v) ? v : null);

export async function syncAppointmentToBackend(booking) {
  if (!isBackendConfigured || !booking) return { success: false, backendConfigured: false };
  try {
    const supabase = await getSupabase();
    const { data: sessionData } = await supabase.auth.getSession();
    const patientId = sessionData?.session?.user?.id;
    if (!patientId) return { success: false, error: 'No backend patient session.' };

    const row = {
      patient_id: patientId,
      hospital_id: asUuidOrNull(booking.hospitalId),
      doctor_id: asUuidOrNull(booking.doctorId),
      hospital_name: booking.hospitalName || null,
      doctor_name: booking.doctorName || null,
      patient_name: booking.patientName || booking.fullName || null,
      patient_mobile: booking.patientPhone || booking.phone || null,
      appointment_date: String(booking.date || '').slice(0, 10) || null,
      slot_time: booking.time || booking.slotTime || null,
      token: booking.tokenNumber || booking.token || null,
      status: (booking.status || 'Confirmed').toLowerCase().includes('cancel') ? 'cancelled' : 'confirmed',
      fee: Number(booking.fee ?? booking.amount ?? booking.totalAmount) || null,
      payment_status: booking.paymentStatus || 'pending',
      local_booking_id: booking._id || booking.bookingId || null,
    };
    if (!row.appointment_date || !row.slot_time) {
      return { success: false, error: 'Missing date/slot for backend sync.' };
    }
    const { data, error } = await supabase
      .from('appointments')
      .insert(row)
      .select()
      .single();
    if (error) return { success: false, error: error.message };
    return { success: true, appointment: data };
  } catch (e) {
    return { success: false, error: e?.message || 'Backend sync failed.' };
  }
}

export async function listMyBackendAppointments() {
  const supabase = await getSupabase();
  if (!isBackendConfigured) return { success: false, backendConfigured: false, appointments: [] };
  const { data: sessionData } = await supabase.auth.getSession();
  const patientId = sessionData?.session?.user?.id;
  if (!patientId) return { success: false, error: 'No backend patient session.', appointments: [] };
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('patient_id', patientId)
    .order('appointment_date', { ascending: false });
  if (error) return { success: false, error: error.message, appointments: [] };
  return { success: true, appointments: data || [] };
}

export async function cancelBackendAppointment(appointmentId) {
  const supabase = await getSupabase();
  if (!isBackendConfigured) return { success: false, backendConfigured: false };
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'cancelled' })
    .eq('id', appointmentId);
  return error ? { success: false, error: error.message } : { success: true };
}
