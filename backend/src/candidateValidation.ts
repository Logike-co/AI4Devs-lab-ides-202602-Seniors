export interface CandidatePayload {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  education?: string;
  workExperience?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCandidateBody(body: Record<string, unknown>): { ok: true; data: CandidatePayload } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const firstName = String(body.firstName ?? '').trim();
  const lastName = String(body.lastName ?? '').trim();
  const email = String(body.email ?? '').trim();
  const phone = String(body.phone ?? '').trim();
  const address = String(body.address ?? '').trim();
  const education = String(body.education ?? '').trim();
  const workExperience = String(body.workExperience ?? '').trim();

  if (!firstName) errors.push('El nombre es obligatorio.');
  if (!lastName) errors.push('El apellido es obligatorio.');
  if (!email) errors.push('El correo electrónico es obligatorio.');
  else if (!EMAIL_REGEX.test(email)) errors.push('El correo electrónico no tiene un formato válido.');

  if (errors.length) return { ok: false, errors };

  const data: CandidatePayload = { firstName, lastName, email };
  if (phone) data.phone = phone;
  if (address) data.address = address;
  if (education) data.education = education;
  if (workExperience) data.workExperience = workExperience;
  return { ok: true, data };
}
