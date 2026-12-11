/**
 * Decides whether the 3D scenes may run.
 * - failIfMajorPerformanceCaveat makes the browser say "no" when WebGL would run in software
 *   (graphics acceleration off, blocked GPU driver). Software 3D freezes the page, so those PCs get the plain version.
 * - Visiting any page with ?lite=1 turns 3D off on that device (?lite=0 turns it back on). It is a quick way to
 *   check whether the 3D parts are the problem on a PC where the site misbehaves.
 */
export function liteMode(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get("lite");
    if (q === "1") localStorage.setItem("ms-lite", "1");
    if (q === "0") localStorage.removeItem("ms-lite");
    return q === "1" || localStorage.getItem("ms-lite") === "1";
  } catch {
    return new URLSearchParams(window.location.search).get("lite") === "1";
  }
}

export function canUse3D(): boolean {
  try {
    if (liteMode()) return false;
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl2", { failIfMajorPerformanceCaveat: true }) || c.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    return !!gl;
  } catch {
    return false;
  }
}
