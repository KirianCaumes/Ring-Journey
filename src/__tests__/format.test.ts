import { formatRelativeTime } from '../utils/format';

const S = 1000;
const M = 60 * S;
const H = 60 * M;
const D = 24 * H;

describe('formatRelativeTime', () => {
  const now = 1_000_000_000_000; // fixed reference "now"
  const ago = (ms: number) => formatRelativeTime(now - ms, now);

  it('says "just now" for very recent reads', () => {
    expect(ago(0)).toBe('just now');
    expect(ago(10 * S)).toBe('just now');
    expect(ago(44 * S)).toBe('just now');
  });

  it('treats a future timestamp (clock skew) as "just now"', () => {
    expect(formatRelativeTime(now + 5 * S, now)).toBe('just now');
  });

  it('reports minutes under an hour', () => {
    expect(ago(1 * M)).toBe('1m ago');
    expect(ago(5 * M)).toBe('5m ago');
    expect(ago(59 * M)).toBe('59m ago');
  });

  it('reports hours under a day', () => {
    expect(ago(1 * H)).toBe('1h ago');
    expect(ago(5 * H)).toBe('5h ago');
    expect(ago(23 * H)).toBe('23h ago');
  });

  it('says "yesterday" between 24h and 48h', () => {
    expect(ago(25 * H)).toBe('yesterday');
    expect(ago(47 * H)).toBe('yesterday');
  });

  it('reports days beyond 48h', () => {
    expect(ago(49 * H)).toBe('2d ago');
    expect(ago(3 * D)).toBe('3d ago');
  });
});
