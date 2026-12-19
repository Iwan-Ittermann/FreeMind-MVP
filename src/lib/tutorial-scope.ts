/** Event rows override shared defaults by logical key, including disabled steps. */
export function resolveTutorialRows<T extends { event_slug: string }>(rows: readonly T[], slug: string, key: (row: T) => string): T[] {
  const resolved = new Map<string, T>();
  for (const row of rows) if (row.event_slug === '') resolved.set(key(row), row);
  if (slug) for (const row of rows) if (row.event_slug === slug) resolved.set(key(row), row);
  return [...resolved.values()];
}
