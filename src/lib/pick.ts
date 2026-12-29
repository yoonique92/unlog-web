// 같은 seed에는 늘 같은 항목을 고른다.
export function pick<T>(items: T[], seed: number): T {
  return items[Math.abs(seed) % items.length];
}
