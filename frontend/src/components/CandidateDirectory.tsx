import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { CandidateListItem, CandidateListResponse } from '../types/candidate';

type FilterState = {
  search: string;
  email: string;
  phone: string;
  education: string;
};

const PAGE_SIZE_OPTIONS = [10, 25, 50] as const;

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString('es', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

type Props = {
  onAddCandidate: () => void;
};

export function CandidateDirectory({ onAddCandidate }: Props) {
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    email: '',
    phone: '',
    education: '',
  });
  const [debounced, setDebounced] = useState<FilterState>(filters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [data, setData] = useState<CandidateListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const filterFirstRun = useRef(true);

  useEffect(() => {
    if (filterFirstRun.current) {
      filterFirstRun.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      setDebounced(filters);
      setPage(1);
    }, 400);
    return () => window.clearTimeout(t);
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set('page', String(page));
    params.set('pageSize', String(pageSize));
    if (debounced.search) params.set('search', debounced.search);
    if (debounced.email) params.set('email', debounced.email);
    if (debounced.phone) params.set('phone', debounced.phone);
    if (debounced.education) params.set('education', debounced.education);

    try {
      const res = await fetch(`/api/candidates?${params.toString()}`);
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          Array.isArray(json?.errors) && json.errors.length
            ? json.errors.join(' ')
            : typeof json?.error === 'string'
              ? json.error
              : 'No se pudo cargar el directorio.';
        setError(msg);
        setData(null);
        return;
      }
      setData(json as CandidateListResponse);
    } catch {
      setError('Error de conexión con el servidor.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debounced.search, debounced.email, debounced.phone, debounced.education]);

  useEffect(() => {
    load();
  }, [load]);

  const items: CandidateListItem[] = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <main className="directory" aria-labelledby="directory-title">
      <header className="dashboard-header directory-header">
        <div>
          <h1 id="directory-title">Directorio de candidatos</h1>
          <p className="dashboard-lead">
            Busca y revisa el talent pool. Los filtros se aplican al escribir (breve espera).
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={onAddCandidate}>
          Añadir nuevo candidato
        </button>
      </header>

      <section className="filters-card" aria-label="Filtros de búsqueda">
        <div className="filters-grid">
          <div className="field-row">
            <label htmlFor="filter-search">Buscar (nombre o correo)</label>
            <input
              id="filter-search"
              type="search"
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value }))}
              placeholder="Ej. García o ana@"
              autoComplete="off"
            />
          </div>
          <div className="field-row">
            <label htmlFor="filter-email">Correo contiene</label>
            <input
              id="filter-email"
              type="text"
              inputMode="email"
              value={filters.email}
              onChange={(e) => setFilters((f) => ({ ...f, email: e.target.value }))}
              placeholder="Filtrar por fragmento de email"
              autoComplete="off"
            />
          </div>
          <div className="field-row">
            <label htmlFor="filter-phone">Teléfono contiene</label>
            <input
              id="filter-phone"
              type="tel"
              value={filters.phone}
              onChange={(e) => setFilters((f) => ({ ...f, phone: e.target.value }))}
              placeholder="Ej. 600"
              autoComplete="off"
            />
          </div>
          <div className="field-row">
            <label htmlFor="filter-education">Educación contiene</label>
            <input
              id="filter-education"
              type="text"
              value={filters.education}
              onChange={(e) => setFilters((f) => ({ ...f, education: e.target.value }))}
              placeholder="Ej. Grado, Máster…"
              autoComplete="off"
            />
          </div>
          <div className="field-row field-row-inline">
            <label htmlFor="page-size">Por página</label>
            <select
              id="page-size"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              {PAGE_SIZE_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
          <button type="button" className="btn-link btn-inline-retry" onClick={() => load()}>
            Reintentar
          </button>
        </div>
      )}

      <div className="table-wrap" role="region" aria-live="polite" aria-busy={loading}>
        {loading && <p className="table-status">Cargando…</p>}
        {!loading && !error && (
          <>
            <p className="table-meta">
              {total === 0
                ? 'Sin resultados con los filtros actuales.'
                : `Mostrando ${items.length} de ${total} candidato${total === 1 ? '' : 's'} (página ${page} de ${totalPages}).`}
            </p>
            <table className="candidate-table">
              <caption className="sr-only">
                Listado de candidatos del directorio con paginación
              </caption>
              <thead>
                <tr>
                  <th scope="col">Nombre</th>
                  <th scope="col">Correo</th>
                  <th scope="col">Teléfono</th>
                  <th scope="col">Educación</th>
                  <th scope="col">CV</th>
                  <th scope="col">Actualizado</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      {c.firstName} {c.lastName}
                    </td>
                    <td>
                      <a href={`mailto:${c.email}`}>{c.email}</a>
                    </td>
                    <td>{c.phone ?? '—'}</td>
                    <td className="cell-clamp" title={c.education ?? undefined}>
                      {c.education ?? '—'}
                    </td>
                    <td>{c.hasCv ? 'Sí' : 'No'}</td>
                    <td>{formatDate(c.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </div>

      {!loading && !error && totalPages > 1 && (
        <nav className="pagination" aria-label="Paginación">
          <button
            type="button"
            className="btn-secondary"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Anterior
          </button>
          <span className="pagination-info">
            Página {page} / {totalPages}
          </span>
          <button
            type="button"
            className="btn-secondary"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
          >
            Siguiente
          </button>
        </nav>
      )}
    </main>
  );
}
