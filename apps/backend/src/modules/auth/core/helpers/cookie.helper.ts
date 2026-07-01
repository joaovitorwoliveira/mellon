export function parseCookies(
  header: string | undefined,
): Record<string, string> {
  if (!header) {
    return {};
  }

  return Object.fromEntries(
    header.split(';').flatMap((part) => {
      const trimmed = part.trim();
      if (!trimmed) {
        return [];
      }
      const separator = trimmed.indexOf('=');
      if (separator === -1) {
        return [];
      }
      const key = trimmed.slice(0, separator);
      const value = trimmed.slice(separator + 1);
      return [[key, decodeURIComponent(value)]];
    }),
  );
}
