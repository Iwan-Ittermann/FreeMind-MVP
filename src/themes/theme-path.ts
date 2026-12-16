/** Resolve only explicit event paths; unrelated pages never inherit Berlin's settings. */
export function eventSlugForThemePath(pathname: string, events: readonly { slug: string }[]): string | undefined {
  const segments = pathname.toLowerCase().split('/').filter(Boolean);
  const candidate = segments[0] === 'admin' ? segments[1] : segments[0];
  if (!candidate) return undefined;
  return events.some((event) => event.slug === candidate) ? candidate : undefined;
}
