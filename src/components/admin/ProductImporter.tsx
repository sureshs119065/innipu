"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, ImagePlus, XCircle } from "lucide-react";
import { importProducts, type ImportResult } from "@/app/admin/products/import/actions";
import { uploadImage } from "@/lib/client/image";
import { MAX_IMAGES, TEMPLATE_ROWS, buildDrafts, matchImageFiles, parseCsv, toCsv, type Draft } from "@/lib/import/products";

const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent("\uFEFF" + toCsv(TEMPLATE_ROWS))}`;
const btn = "inline-flex min-h-touch items-center justify-center gap-2 rounded-full px-5 text-base font-semibold";

export function ProductImporter() {
  const [csvName, setCsvName] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<ImportResult[] | null>(null);

  async function readCsv(f: File | undefined) {
    setResults(null);
    setError(null);
    if (!f) return;
    setCsvName(f.name);
    const out = buildDrafts(parseCsv(await f.text()));
    setDrafts(out.drafts);
    setFileErrors(out.fileErrors);
  }

  const byName = useMemo(() => new Map(files.map((f) => [f.name, f])), [files]);
  const matches = useMemo(() => matchImageFiles(drafts.map((d) => d.slug), files.map((f) => f.name)), [drafts, files]);
  const thumbs = useMemo(() => new Map(files.map((f) => [f.name, URL.createObjectURL(f)])), [files]);
  useEffect(() => () => thumbs.forEach((u) => URL.revokeObjectURL(u)), [thumbs]);

  const rows = drafts.map((d) => {
    const imgs = (matches.get(d.slug) ?? []).slice(0, MAX_IMAGES);
    const linkCount = d.data?.images.length ?? 0;
    const notes: string[] = [];
    if (d.data) {
      if (!imgs.length && !linkCount) notes.push("No photos matched. Name files like " + d.slug + "-1.webp");
      if (d.data.variants.every((v) => v.stock === 0)) notes.push("No stock. It will show as Sold out until you add stock");
    }
    return { d, imgs, linkCount, notes };
  });
  const blocked = fileErrors.length > 0 || rows.some((r) => r.d.errors.length > 0) || rows.length === 0;

  async function run() {
    setBusy(true);
    setError(null);
    setResults(null);
    try {
      const total = rows.reduce((n, r) => n + r.imgs.length, 0);
      let done = 0;
      const payload = [];
      for (const { d, imgs } of rows) {
        const urls: string[] = [];
        for (const m of imgs) {
          const file = byName.get(m.name);
          if (!file) continue;
          setProgress(`Uploading photo ${++done} of ${total}…`);
          try {
            urls.push(await uploadImage(file));
          } catch (e) {
            throw new Error(`${m.name}: ${e instanceof Error ? e.message : "upload failed"}`);
          }
        }
        if (d.data) payload.push({ ...d.data, images: urls.length ? urls : d.data.images });
      }
      setProgress("Saving products…");
      const res = await importProducts(JSON.stringify(payload));
      if (res.error) setError(res.error);
      setResults(res.results);
    } catch (e) {
      setError(`${e instanceof Error ? e.message : "Import failed."} Nothing was saved.`);
    }
    setBusy(false);
    setProgress("");
  }

  return (
    <div className="space-y-5">
      <ol className="list-decimal space-y-1 pl-5 text-base text-ink/80">
        <li>Download the template and fill one row per size. A product with two sizes uses two rows with the same slug.</li>
        <li>Name each photo after the slug: <code className="rounded bg-ink/10 px-1">pan-candy-1.webp</code>, <code className="rounded bg-ink/10 px-1">pan-candy-2.webp</code> and so on. Number 1 is the main photo.</li>
        <li>Choose the CSV and all the photos below, check the preview, then import.</li>
      </ol>

      <div className="flex flex-wrap gap-2">
        <a href={TEMPLATE_HREF} download="mother-select-products-template.csv" className={`${btn} border border-ink/25`}>
          <Download size={18} aria-hidden /> Download template
        </a>
        <label className={`${btn} cursor-pointer border border-ink/25`}>
          <FileSpreadsheet size={18} aria-hidden /> {csvName || "Choose CSV"}
          <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => readCsv(e.target.files?.[0])} />
        </label>
        <label className={`${btn} cursor-pointer border border-ink/25`}>
          <ImagePlus size={18} aria-hidden /> {files.length ? `${files.length} photos chosen` : "Choose photos"}
          <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={(e) => { setFiles(Array.from(e.target.files ?? [])); setResults(null); }} />
        </label>
      </div>

      {fileErrors.length > 0 && (
        <ul role="alert" className="space-y-1 rounded-2xl bg-flavor-halwa px-4 py-3 text-base font-medium text-ink">
          {fileErrors.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}

      {rows.length > 0 && (
        <ul className="space-y-3">
          {rows.map(({ d, imgs, linkCount, notes }) => (
            <li key={d.slug} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
              <div className="flex items-start gap-2">
                {d.errors.length ? <XCircle size={22} aria-hidden className="mt-0.5 shrink-0 text-red-700" /> : <CheckCircle2 size={22} aria-hidden className="mt-0.5 shrink-0 text-silk-700" />}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-lg font-bold leading-tight">{d.name}</p>
                  <p className="text-sm text-ink/70">
                    {d.slug}
                    {d.data ? ` · ${d.data.variants.map((v) => `${v.label} ₹${v.price}`).join(", ")}` : ""}
                  </p>
                </div>
                <span className="shrink-0 text-sm text-ink/70">{imgs.length || linkCount} photo{(imgs.length || linkCount) === 1 ? "" : "s"}</span>
              </div>
              {imgs.length > 0 && (
                <ul className="mt-2 flex gap-2 overflow-x-auto">
                  {imgs.map((m, i) => (
                    <li key={m.name} className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-cream ring-1 ring-ink/10" title={m.name}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={thumbs.get(m.name)} alt="" className="h-full w-full object-cover" />
                      {i === 0 && <span className="absolute left-1 top-1 rounded-full bg-ink px-1.5 text-[10px] font-semibold text-cream">Main</span>}
                    </li>
                  ))}
                </ul>
              )}
              {d.errors.map((m) => <p key={m} className="mt-2 text-sm font-medium text-red-700">{m}</p>)}
              {notes.map((m) => (
                <p key={m} className="mt-2 flex items-start gap-1.5 text-sm text-ink/80"><AlertTriangle size={16} aria-hidden className="mt-0.5 shrink-0 text-amber-600" /> {m}</p>
              ))}
            </li>
          ))}
        </ul>
      )}

      {blocked && rows.some((r) => r.d.errors.length) && <p className="text-base font-medium text-red-700">Fix the rows marked in red in your CSV, then choose it again.</p>}

      <button type="button" onClick={run} disabled={busy || blocked} className={`${btn} bg-flavor-mysore text-ink disabled:opacity-50`}>
        {busy ? progress || "Working…" : `Import ${rows.length || ""} product${rows.length === 1 ? "" : "s"}`}
      </button>

      {error && <p role="alert" className="rounded-2xl bg-flavor-halwa px-4 py-3 text-base font-medium text-ink">{error}</p>}

      {results && (
        <div role="status" className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-ink/10">
          <h3 className="mb-2 font-display text-xl font-bold">Result</h3>
          <ul className="space-y-1 text-base">
            {results.map((r) => (
              <li key={r.slug} className="flex items-start gap-2">
                {r.ok ? <CheckCircle2 size={20} aria-hidden className="mt-0.5 shrink-0 text-silk-700" /> : <XCircle size={20} aria-hidden className="mt-0.5 shrink-0 text-red-700" />}
                <span><strong>{r.slug}</strong>: {r.message}</span>
              </li>
            ))}
          </ul>
          <Link href="/admin/products" className="mt-3 inline-flex min-h-touch items-center font-semibold text-silk-700 underline">Go to Products</Link>
        </div>
      )}
    </div>
  );
}
