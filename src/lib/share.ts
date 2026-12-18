/** The address of a piece, for sharing. Uses the current site address. */
export function productLink(path: string): string {
  return `${window.location.origin}${path}`;
}
