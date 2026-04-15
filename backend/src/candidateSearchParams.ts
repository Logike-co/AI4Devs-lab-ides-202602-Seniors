import { Prisma } from '@prisma/client';

export interface CandidateListQuery {
  page: number;
  pageSize: number;
  search?: string;
  email?: string;
  phone?: string;
  education?: string;
}

const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE_SIZE = 10;

export function parseCandidateListQuery(
  query: Record<string, string | undefined>,
): { ok: true; params: CandidateListQuery } | { ok: false; errors: string[] } {
  const errors: string[] = [];

  let page = parseInt(String(query.page ?? '1'), 10);
  if (Number.isNaN(page) || page < 1) page = 1;

  let pageSize = parseInt(String(query.pageSize ?? String(DEFAULT_PAGE_SIZE)), 10);
  if (Number.isNaN(pageSize) || pageSize < 1) pageSize = DEFAULT_PAGE_SIZE;
  if (pageSize > MAX_PAGE_SIZE) pageSize = MAX_PAGE_SIZE;

  const search = query.search?.trim() || undefined;
  const email = query.email?.trim() || undefined;
  const phone = query.phone?.trim() || undefined;
  const education = query.education?.trim() || undefined;

  if (search && search.length > 200) errors.push('El texto de búsqueda es demasiado largo.');
  if (email && email.length > 320) errors.push('El filtro de correo es demasiado largo.');
  if (phone && phone.length > 80) errors.push('El filtro de teléfono es demasiado largo.');
  if (education && education.length > 500) errors.push('El filtro de educación es demasiado largo.');

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    params: { page, pageSize, search, email, phone, education },
  };
}

export function candidateWhereFromQuery(q: CandidateListQuery): Prisma.CandidateWhereInput {
  const and: Prisma.CandidateWhereInput[] = [];

  if (q.search) {
    and.push({
      OR: [
        { firstName: { contains: q.search, mode: 'insensitive' } },
        { lastName: { contains: q.search, mode: 'insensitive' } },
        { email: { contains: q.search, mode: 'insensitive' } },
      ],
    });
  }
  if (q.email) {
    and.push({ email: { contains: q.email, mode: 'insensitive' } });
  }
  if (q.phone) {
    and.push({ phone: { contains: q.phone, mode: 'insensitive' } });
  }
  if (q.education) {
    and.push({ education: { contains: q.education, mode: 'insensitive' } });
  }

  if (and.length === 0) return {};
  return { AND: and };
}

export { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE };
