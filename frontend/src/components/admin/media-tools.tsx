'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { BASE_PATH } from '@/lib/api';
import { getAdminToken } from '@/lib/admin-api';
import { FileImage, X } from 'lucide-react';

export async function sendMediaForm(path: string, method: 'POST' | 'PATCH', data: FormData) {
  const response = await fetch(BASE_PATH + '/api/v1' + path, {
    method, body: data, headers: { Authorization: 'Bearer ' + getAdminToken() },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { message?: string | string[] };
    throw new Error(Array.isArray(body.message) ? body.message.join(', ') : body.message || 'Could not save.');
  }
  return response.json();
}
export function AdminMediaLogo({ path }: { path?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    setUrl('');
    if (path) fetch(BASE_PATH + '/api/v1' + path, { headers: { Authorization: 'Bearer ' + getAdminToken() } })
      .then(r => { if (!r.ok) throw new Error(); return r.blob(); })
      .then(blob => { if (active) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch(() => {});
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [path]);
  return <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border bg-slate-50 p-2">
    {url ? <img src={url} alt="Media logo" className="h-full w-full object-contain" /> : <FileImage size={20} className="text-slate-400" />}
  </div>;
}
export function LogoPicker({ file, setFile, remove, setRemove, existing }: {
  file: File | null; setFile: (file: File | null) => void; remove: boolean; setRemove: (v: boolean) => void; existing?: string;
}) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file); setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return <div className="space-y-2">
    <span className="block text-sm font-semibold">Media logo</span>
    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-slate-50 p-3">
      {preview ? <img src={preview} alt="Selected logo" className="h-14 w-24 rounded-lg border bg-white object-contain p-2" />
        : !remove && existing ? <AdminMediaLogo path={existing} /> : null}
      <label className="cursor-pointer rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white hover:bg-green-800">
        Choose logo<input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e => {
          const next = e.target.files?.[0]; if (!next) return;
          if (!['image/png', 'image/jpeg', 'image/webp'].includes(next.type) || next.size > 2 * 1024 * 1024) {
            setError('Choose a PNG, JPG or WebP up to 2 MB.'); e.target.value = ''; return;
          }
          setError(''); setFile(next); setRemove(false);
        }} />
      </label>
      <span className="text-sm text-slate-600">{file?.name || 'PNG, JPG or WebP · up to 2 MB'}</span>
      {file && <button type="button" onClick={() => setFile(null)} aria-label="Remove selected logo"><X size={16} /></button>}
      {existing && !file && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={remove} onChange={e => setRemove(e.target.checked)} /> Remove current logo</label>}
    </div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
  </div>;
}
export function MediaDialog({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented) close(); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [close]);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={close}>
    <section role="dialog" aria-modal="true" aria-label={title} onMouseDown={e => e.stopPropagation()}
      className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6">
      <div className="mb-5 flex items-center justify-between"><h2 className="text-xl font-bold">{title}</h2>
        <button type="button" onClick={close} aria-label="Close" className="rounded-lg p-2 hover:bg-slate-100"><X size={20} /></button></div>
      {children}
    </section>
  </div>;
}
