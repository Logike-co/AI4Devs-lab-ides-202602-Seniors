import {
  candidateWhereFromQuery,
  parseCandidateListQuery,
} from '../candidateSearchParams';

describe('parseCandidateListQuery', () => {
  it('applies defaults', () => {
    const r = parseCandidateListQuery({});
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.params.page).toBe(1);
      expect(r.params.pageSize).toBe(10);
    }
  });

  it('clamps pageSize to max', () => {
    const r = parseCandidateListQuery({ pageSize: '500' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.params.pageSize).toBe(100);
  });

  it('rejects overly long search', () => {
    const r = parseCandidateListQuery({ search: 'x'.repeat(201) });
    expect(r.ok).toBe(false);
  });
});

describe('candidateWhereFromQuery', () => {
  it('returns empty object when no filters', () => {
    expect(candidateWhereFromQuery({ page: 1, pageSize: 10 })).toEqual({});
  });

  it('builds AND with search OR', () => {
    const w = candidateWhereFromQuery({
      page: 1,
      pageSize: 10,
      search: 'ana',
      email: 'gmail',
      phone: '600',
    });
    expect(w.AND).toHaveLength(3);
  });
});
