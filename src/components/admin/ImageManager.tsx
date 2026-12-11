"use client";

import { useRef, useState } from "react";
import { ImagePlus, Star, Trash2 } from "lucide-react";
import { uploadImage } from "@/lib/client/image";

const MAX_IMAGES = 8;

/** First image is the main photo. The rest fill the product page gallery. Submits through two hidden inputs. */
export function ImageManager({ main, gallery }: { main: string | null; gallery: string[] }) {
  const [images, setImages] = useState<string[]>([...(main ? [main] : []), ...gallery]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [link, setLink] = useState("");
  const pick = useRef<HTMLInputElement>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError(null);
    const added: string[] = [];
    for (const f of Array.from(files)) {
      if (images.length + added.length >= MAX_IMAGES) {
        setError(`You can add up to ${MAX_IMAGES} images.`);
        break;
      }
      try {
        added.push(await uploadImage(f));
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed. Try again.");
        break;
      }
    }
    if (added.length) setImages((cur) => [...cur, ...added]);
    setBusy(false);
    if (pick.current) pick.current.value = "";
  }

  function addLink() {
    const v = link.trim();
    if (!/^https:\/\/\S+$/.test(v)) return setError("Paste a link that starts with https://");
    if (images.length >= MAX_IMAGES) return setError(`You can add up to ${MAX_IMAGES} images.`);
    setError(null);
    setImages((cur) => (cur.includes(v) ? cur : [...cur, v]));
    setLink("");
  }

  const makeMain = (i: number) => setImages((cur) => [cur[i], ...cur.filter((_, k) => k !== i)]);
  const remove = (i: number) => setImages((cur) => cur.filter((_, k) => k !== i));

  return (
    <fieldset className="space-y-3">
      <legend className="label">Photos (first one is the main photo)</legend>
      <input type="hidden" name="image_url" value={images[0] ?? ""} />
      <input type="hidden" name="gallery" value={images.slice(1).join("\n")} />

      {images.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {images.map((src, i) => (
            <li key={src} className="overflow-hidden rounded-2xl bg-ink/5 ring-1 ring-ink/10">
              <div className="relative aspect-square bg-cream">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-cream">Main</span>}
              </div>
              <div className="flex gap-1 p-1.5">
                {i > 0 && (
                  <button type="button" onClick={() => makeMain(i)} className="flex min-h-touch flex-1 items-center justify-center gap-1 rounded-full text-sm font-semibold text-silk-700">
                    <Star size={16} aria-hidden /> Main
                  </button>
                )}
                <button type="button" onClick={() => remove(i)} aria-label="Remove photo" className="flex min-h-touch flex-1 items-center justify-center gap-1 rounded-full text-sm font-semibold text-red-700">
                  <Trash2 size={16} aria-hidden /> Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" id="photo-pick" onChange={(e) => upload(e.target.files)} />
        <label htmlFor="photo-pick" className={`inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-full border border-ink/25 px-5 text-base font-semibold ${busy ? "pointer-events-none opacity-60" : ""}`}>
          <ImagePlus size={20} aria-hidden /> {busy ? "Uploading…" : "Upload photos"}
        </label>
        <span className="text-sm text-ink/70">JPG, PNG or WebP. Big photos are shrunk automatically.</span>
      </div>

      <div className="flex gap-2">
        <input className="field" type="url" inputMode="url" placeholder="Or paste an image link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} aria-label="Image link" />
        <button type="button" onClick={addLink} className="inline-flex min-h-touch shrink-0 items-center rounded-full border border-ink/25 px-5 text-base font-semibold">Add</button>
      </div>

      {error && <p role="alert" className="text-base text-red-700">{error}</p>}
      <p className="text-sm text-ink/70">Photos are saved with the product when you press Save.</p>
    </fieldset>
  );
}
