import { getSupabase, isBackendConfigured } from '../lib/supabaseClient';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const asUuidOrNull = (v) => (typeof v === 'string' && UUID_RE.test(v) ? v : null);

function mapDbPaymentStatus(booking) {
  const method = String(booking?.paymentMethod || '');
  if (/counter|cash/i.test(method)) return 'pay_at_counter';
  // Never mark simulated/demo checkout as 'paid' in the database
  return 'pending';
}

export async function syncAppointmentToBackend(booking) {
  if (!isBackendConfigured || !booking) return { success: false, backendConfigured: false };
  try {
    const supabase = await getSupabase();
    const { data: sessionData } = await supabase.auth.getSession();
    const patientId = sessionData?.session?.user?.id;
    if (!patientId) return { success: false, error: 'No backend session.' };

    const row = {
      patient_id: patientId,
      hospital_id: asUuidOrNull(booking.hospitalId),
      doctor_id: asUuidOrNull(booking.doctorId),
      hospital_name: booking.hospitalName || null,
      doctor_name: booking.doctorName || null,
      // Fix empty fields bug: support userName/userPhone/opFee from UserPortal
      patient_name: booking.userName || booking.patientName || booking.fullName || null,
      patient_mobile: booking.userPhone || booking.patientPhone || booking.phone || null,
      appointment_date: String(booking.date || '').slice(0, 10) || null,
      slot_time: booking.time || booking.slotTime || null,
      token: booking.tokenNumber || booking.token || null,
      status: (booking.status || 'Confirmed').toLowerCase().includes('cancel') ? 'cancelled' : 'confirmed',
      fee: Number(booking.opFee ?? booking.fee ?? booking.amount ?? booking.totalAmount) || 0,
      payment_status: mapDbPaymentStatus(booking),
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

    if (error) return { success: false, error: error.message, code: error.code };
    return { success: true, appointment: data };
  } catch (e) {
    return { success: false, error: e?.message || 'Backend sync failed.' };
  }
}

export async function listMyBackendAppointments() {
  if (!isBackendConfigured) return { success: false, backendConfigured: false, appointments: [] };
  try {
    const supabase = await getSupabase();
    const { data: sessionData } = await supabase.auth.getSession();
    const patientId = sessionData?.session?.user?.id;
    if (!patientId) return { success: false, error: 'No backend session.', appointments: [] };
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('patient_id', patientId)
      .order('appointment_date', { ascending: false });
    if (error) return { success: false, error: error.message, appointments: [] };
    return { success: true, appointments: data || [] };
  } catch (e) {
    return { success: false, error: e?.message || 'Failed to load appointments.', appointments: [] };
  }
}

export async function listHospitalBackendAppointments(hospitalId) {
  if (!isBackendConfigured || !asUuidOrNull(hospitalId)) {
    return { success: false, appointments: [] };
  }
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('hospital_id', hospitalId)
      .order('appointment_date', { ascending: false });
    if (error) return { success: false, error: error.message, appointments: [] };
    return { success: true, appointments: data || [] };
  } catch (e) {
    return { success: false, error: e?.message || 'Failed to load hospital appointments.', appointments: [] };
  }
}

export async function listBackendHospitals() {
  if (!isBackendConfigured) return { success: false, hospitals: [] };
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from('hospitals').select('*').order('created_at', { ascending: false });
    if (error) return { success: false, error: error.message, hospitals: [] };
    const mapped = (data || []).map((h) => ({
      _id: h.id,
      hospitalName: h.name,
      email: h.email || '',
      phone: h.mobile || '',
      city: h.city || '',
      address: h.address || '',
      area: h.city || '',
      facilities: Array.isArray(h.facilities) ? h.facilities : [],
      opFee: Number(h.op_fee) || 0,
      slotDurationMinutes: h.slot_duration_minutes || 15,
      status: String(h.status || 'pending').toUpperCase(),
      backend: true,
      createdAt: String(h.created_at || '').slice(0, 10),
    }));
    return { success: true, hospitals: mapped };
  } catch (e) {
    return { success: false, error: e?.message || 'Failed to load hospitals.', hospitals: [] };
  }
}

export async function listBackendDoctors() {
  if (!isBackendConfigured) return { success: false, doctors: [] };
  try {
    const supabase = await getSupabase();
    const { data, error } = await supabase.from('doctors').select('*').order('created_at', { ascending: false });
    if (error) return { success: false, error: error.message, doctors: [] };
    const mapped = (data || []).map((d) => ({
      _id: d.id,
      hospitalId: d.hospital_id,
      doctorName: d.name,
      specialization: d.specialization || 'General Medicine',
      department: d.specialization || 'General Medicine',
      qualification: d.qualification || '',
      experience: d.experience_years || 0,
      opFee: Number(d.fee) || 0,
      availableDays: Array.isArray(d.working_days) && d.working_days.length ? d.working_days.join(', ') : 'Monday - Saturday',
      availableTime: d.start_time && d.end_time ? `${d.start_time.slice(0, 5)} - ${d.end_time.slice(0, 5)}` : '09:00 - 17:00',
      maxPatients: d.daily_cap || 20,
      status: String(d.status || 'active').toUpperCase(),
      backend: true,
    }));
    return { success: true, doctors: mapped };
  } catch (e) {
    return { success: false, error: e?.message || 'Failed to load doctors.', doctors: [] };
  }
}

export async function cancelBackendAppointment(appointmentId) {
  if (!isBackendConfigured) return { success: false, backendConfigured: false };
  try {
    const supabase = await getSupabase();
    const { error } = await supabase
      .from('appointments')
      .update({ status: 'cancelled' })
      .eq('id', appointmentId);
    return error ? { success: false, error: error.message } : { success: true };
  } catch (e) {
    return { success: false, error: e?.message || 'Cancel failed.' };
  }
}

export function mapBackendAppointmentToLocal(row) {
  return {
    _id: row.id,
    bookingId: row.local_booking_id || `OP-${String(row.id).slice(0, 6).toUpperCase()}`,
    userId: row.patient_id,
    userName: row.patient_name || 'User',
    userPhone: row.patient_mobile || '',
    hospitalId: row.hospital_id,
    hospitalName: row.hospital_name || 'Hospital',
    doctorId: row.doctor_id,
    doctorName: row.doctor_name || 'Doctor',
    date: String(row.appointment_date || '').slice(0, 10),
    time: row.slot_time || '',
    tokenNumber: row.token || '',
    opFee: Number(row.fee) || 0,
    paymentMethod: row.payment_status === 'pay_at_counter' ? 'Pay at Counter' : 'Demo (Not Paid)',
    paymentStatus: row.payment_status || 'pending',
    status: row.status === 'cancelled' ? 'Cancelled' : row.status === 'completed' ? 'Completed' : 'Confirmed',
    backend: true,
  };
}
