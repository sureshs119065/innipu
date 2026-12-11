/** Shrinks big phone photos to WebP (max 1600 px) in the browser so uploads stay small and fast. */
export async function shrinkImage(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")?.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", 0.85));
    return blob ?? file;
  } catch {
    return file;
  }
}

/** Uploads one image to the admin upload route and returns its public URL. */
export async function uploadImage(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", await shrinkImage(file), "photo.webp");
  const res = await fetch("/api/admin/upload", { method: "POST", body }).catch(() => null);
  const j = (await res?.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (!res?.ok || !j?.url) throw new Error(j?.error ?? "Upload failed. Try again.");
  return j.url;
}
