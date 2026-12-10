/** Rough transit estimate from pincode prefixes. Part 6 replaces this with Shiprocket's serviceability API. */
export function estimateTransitDays(originPin: string, destPin: string): number {
  if (originPin.slice(0, 3) === destPin.slice(0, 3)) return 2;
  if (originPin.slice(0, 2) === destPin.slice(0, 2)) return 3;
  if (originPin[0] === destPin[0]) return 4;
  return 6;
}
