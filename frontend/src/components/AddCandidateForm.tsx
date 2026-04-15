import React, { useState } from 'react';

const EDUCATION_SUGGESTIONS = [
  'ESO / Bachillerato',
  'Formación profesional',
  'Grado universitario',
  'Máster',
  'Doctorado',
  'Bootcamp / certificación técnica',
];

const EXPERIENCE_SUGGESTIONS = [
  'Sin experiencia previa',
  '1–2 años',
  '3–5 años',
  '5+ años',
  'Prácticas / internship',
];

type Props = {
  onCancel: () => void;
};

export function AddCandidateForm({ onCancel }: Props) {
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const validateClient = (form: HTMLFormElement) => {
    const next: Record<string, string> = {};
    const firstName = (form.elements.namedItem('firstName') as HTMLInputElement).value.trim();
    const lastName = (form.elements.namedItem('lastName') as HTMLInputElement).value.trim();
    const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim();
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    if (!firstName) next.firstName = 'El nombre es obligatorio.';
    if (!lastName) next.lastName = 'El apellido es obligatorio.';
    if (!email) next.email = 'El correo es obligatorio.';
    else if (!emailOk) next.email = 'Introduce un correo electrónico válido.';

    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccess(null);
    setServerError(null);
    const form = e.currentTarget;
    if (!validateClient(form)) return;

    setSubmitting(true);
    const fd = new FormData(form);

    try {
      const res = await fetch('/api/candidates', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        setSuccess(
          typeof data.message === 'string'
            ? data.message
            : 'El candidato ha sido añadido exitosamente al sistema.',
        );
        form.reset();
        setFieldErrors({});
      } else if (res.status === 400 && Array.isArray(data.errors)) {
        const map: Record<string, string> = {};
        data.errors.forEach((msg: string, i: number) => {
          map[`server-${i}`] = msg;
        });
        setFieldErrors(map);
      } else if (typeof data.error === 'string') {
        setServerError(data.error);
      } else {
        setServerError('No se pudo completar la operación. Comprueba tu conexión e inténtalo de nuevo.');
      }
    } catch {
      setServerError(
        'Error de conexión con el servidor. Comprueba que el backend está en marcha e inténtalo de nuevo.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="form-page" aria-labelledby="form-title">
      <header className="form-header">
        <button type="button" className="btn-link" onClick={onCancel}>
          ← Volver al panel
        </button>
        <h1 id="form-title">Añadir candidato</h1>
      </header>

      {success && (
        <div className="alert alert-success" role="status" aria-live="polite">
          {success}
        </div>
      )}
      {serverError && (
        <div className="alert alert-error" role="alert" aria-live="assertive">
          {serverError}
        </div>
      )}
      {Object.keys(fieldErrors).length > 0 && !serverError && (
        <div className="alert alert-error" role="alert" aria-live="polite">
          <ul className="error-list">
            {Object.entries(fieldErrors).map(([k, v]) => (
              <li key={k}>{v}</li>
            ))}
          </ul>
        </div>
      )}

      <form className="candidate-form" onSubmit={onSubmit} noValidate>
        <div className="field-row">
          <label htmlFor="firstName">
            Nombre <span className="req">*</span>
          </label>
          <input
            id="firstName"
            name="firstName"
            type="text"
            autoComplete="given-name"
            aria-invalid={!!fieldErrors.firstName}
            aria-describedby={fieldErrors.firstName ? 'err-firstName' : undefined}
          />
          {fieldErrors.firstName && (
            <span id="err-firstName" className="field-error">
              {fieldErrors.firstName}
            </span>
          )}
        </div>
        <div className="field-row">
          <label htmlFor="lastName">
            Apellido <span className="req">*</span>
          </label>
          <input
            id="lastName"
            name="lastName"
            type="text"
            autoComplete="family-name"
            aria-invalid={!!fieldErrors.lastName}
          />
          {fieldErrors.lastName && <span className="field-error">{fieldErrors.lastName}</span>}
        </div>
        <div className="field-row">
          <label htmlFor="email">
            Correo electrónico <span className="req">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            aria-invalid={!!fieldErrors.email}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </div>
        <div className="field-row">
          <label htmlFor="phone">Teléfono</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" />
        </div>
        <div className="field-row">
          <label htmlFor="address">Dirección</label>
          <textarea id="address" name="address" rows={2} autoComplete="street-address" />
        </div>
        <div className="field-row">
          <label htmlFor="education">Educación</label>
          <input id="education" name="education" list="education-list" autoComplete="off" />
          <datalist id="education-list">
            {EDUCATION_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="field-row">
          <label htmlFor="workExperience">Experiencia laboral</label>
          <input id="workExperience" name="workExperience" list="experience-list" autoComplete="off" />
          <datalist id="experience-list">
            {EXPERIENCE_SUGGESTIONS.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div className="field-row">
          <label htmlFor="cv">CV (PDF o DOCX)</label>
          <input
            id="cv"
            name="cv"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          />
          <span className="hint">Opcional. Tamaño máximo 5 MB.</span>
        </div>
        <div className="form-actions">
          <button type="button" className="btn-secondary" onClick={onCancel} disabled={submitting}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Guardando…' : 'Guardar candidato'}
          </button>
        </div>
      </form>
    </main>
  );
}
