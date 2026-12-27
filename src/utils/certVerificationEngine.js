/**
 * Verification Status Helper (Honest Manual Admin Review Only)
 * No fake government/NMC/NABH OCR checks or fabricated confidence scores.
 * Hospitals and doctors remain "Pending Verification" until an Admin approves them.
 */

export async function autoVerifyHospitalCertificate({ hospitalName, regNo, docType = 'REGISTRATION', approved = false }) {
  const cleanReg = (regNo || '').trim().toUpperCase();
  const isVerified = Boolean(approved);

  return {
    verified: isVerified,
    status: isVerified ? 'ADMIN_VERIFIED' : 'PENDING_VERIFICATION',
    badge: isVerified ? 'Verified by Admin' : 'Pending Verification',
    verificationId: isVerified ? `ADMIN-HOSP-${cleanReg || 'REVIEWED'}` : 'PENDING',
    details: {
      hospitalName: (hospitalName || '').trim() || 'Registered Hospital',
      regNumber: cleanReg || 'Not submitted',
      documentType: docType,
      reviewStatus: isVerified
        ? 'Manually reviewed and approved by platform administrator.'
        : 'Pending manual review by platform administrator.',
    },
    message: isVerified
      ? 'Approved by platform administrator.'
      : 'Pending Verification — awaiting manual admin review.',
  };
}

export async function autoVerifyDoctorLicense({ doctorName, regNo, qualification, specialization, approved = false }) {
  const cleanReg = (regNo || '').trim().toUpperCase();
  const isVerified = Boolean(approved);

  return {
    verified: isVerified,
    status: isVerified ? 'ADMIN_VERIFIED' : 'PENDING_VERIFICATION',
    badge: isVerified ? 'Verified by Admin' : 'Pending Verification',
    verificationId: isVerified ? `ADMIN-DOC-${cleanReg || 'REVIEWED'}` : 'PENDING',
    details: {
      doctorName: (doctorName || '').trim() || 'Doctor',
      councilRegNumber: cleanReg || 'Not submitted',
      degreeQualifications: (qualification || '').trim() || 'Not specified',
      specialityField: specialization || 'General Medicine',
      reviewStatus: isVerified
        ? 'Manually reviewed and approved by platform administrator.'
        : 'Pending manual review by platform administrator.',
    },
    message: isVerified
      ? 'Approved by platform administrator.'
      : 'Pending Verification — awaiting manual admin review.',
  };
}
