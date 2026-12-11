/** Reads a JSON body, refusing anything larger than maxBytes. Returns null when the body is too big or not valid JSON. */
export async function readJson(req: Request, maxBytes = 32 * 1024): Promise<unknown | null> {
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return null;
  const text = await req.text().catch(() => "");
  if (text.length > maxBytes) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
