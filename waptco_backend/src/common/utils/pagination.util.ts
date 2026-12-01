export interface PageMeta {
  page: number;
  perPage: number;
  total: number;
  counts?: Record<string, number>;
}

export function buildPageMeta(
  page: number,
  perPage: number,
  total: number,
  counts?: Record<string, number>,
): PageMeta {
  return { page, perPage, total, ...(counts ? { counts } : {}) };
}

export function parsePaginationParams(
  query: { page?: unknown; perPage?: unknown; limit?: unknown },
  defaultLimit = 20,
  maxLimit = 100,
): { page: number; perPage: number } {
  const page = Math.max(1, Number(query.page) || 1);
  const rawLimit = query.perPage ?? query.limit;
  const numLimit = Number(rawLimit);
  const perPage =
    rawLimit == null || isNaN(numLimit)
      ? defaultLimit
      : Math.min(maxLimit, Math.max(1, numLimit));
  return { page, perPage };
}

export function parseSort(
  sort?: string,
): { field: string; order: 'ASC' | 'DESC' } | null {
  if (!sort) return null;
  if (sort.startsWith('-')) {
    return { field: sort.slice(1), order: 'DESC' };
  }
  return { field: sort, order: 'ASC' };
}
