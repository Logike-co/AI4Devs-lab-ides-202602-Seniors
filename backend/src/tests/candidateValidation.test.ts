import { validateCandidateBody } from '../candidateValidation';

describe('validateCandidateBody', () => {
  it('rejects empty required fields', () => {
    const r = validateCandidateBody({});
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.length).toBeGreaterThan(0);
  });

  it('rejects invalid email', () => {
    const r = validateCandidateBody({
      firstName: 'Ana',
      lastName: 'García',
      email: 'not-an-email',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.some((e) => e.includes('correo'))).toBe(true);
  });

  it('accepts valid payload', () => {
    const r = validateCandidateBody({
      firstName: 'Ana',
      lastName: 'García',
      email: 'ana@example.com',
      phone: '+34 600 000 000',
    });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.data.firstName).toBe('Ana');
      expect(r.data.email).toBe('ana@example.com');
    }
  });
});
