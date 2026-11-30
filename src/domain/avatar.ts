/** Only trust HTTPS avatar URLs served by Chess.com's own hosts. */
export function isTrustedChesscomAvatarUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  try {
    const { protocol, hostname } = new URL(value);
    return (
      protocol === 'https:' &&
      (hostname.endsWith('.chesscomfiles.com') ||
        hostname === 'www.chess.com' ||
        hostname === 'chess.com')
    );
  } catch {
    return false;
  }
}
