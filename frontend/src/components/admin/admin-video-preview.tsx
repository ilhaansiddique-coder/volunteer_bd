'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { galleryInput, videoEmbed, type GalleryPhoto } from '@/lib/album-gallery';
import { MediaDialog } from './media-tools';

export function AdminVideoPreview({ albumId, media, close, onUpdated }: {
  albumId: string; media: GalleryPhoto; close: () => void; onUpdated: () => Promise<unknown>;
}) {
  const [src, setSrc] = useState('');
  const [url, setUrl] = useState(media.externalUrl || '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (media.sourceType !== 'UPLOAD') return;
    let active = true, objectUrl = '';
    fetch(BASE_PATH + '/api/v1/admin/gallery-videos/' + media.id, { headers: { Authorization: 'Bearer ' + getAdminToken() } })
      .then(r => { if (!r.ok) throw new Error('Could not load video.'); return r.blob(); })
      .then(blob => { if (active) { objectUrl = URL.createObjectURL(blob); setSrc(objectUrl); } })
      .catch(e => { if (active) setError(e.message); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [media.id, media.sourceType]);
  async function save(e: FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await adminFetch('/admin/albums/' + albumId + '/media/' + media.id, { method: 'PATCH', body: JSON.stringify({ externalUrl: url }) });
      await onUpdated(); close();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update video.'); } finally { setBusy(false); }
  }
  const embed = videoEmbed(media);
  return <MediaDialog title="Video preview" close={close}>
    <div className="space-y-4">
      {media.sourceType === 'UPLOAD' ? (src ? <video src={src} controls playsInline className="aspect-video w-full rounded-xl bg-black" /> : <p>Loading video…</p>)
        : embed ? <iframe src={embed} title="Video preview" allowFullScreen className="aspect-video w-full rounded-xl" />
          : <a href={media.externalUrl || undefined} target="_blank" rel="noopener noreferrer" className="text-green-800 underline">Open original video</a>}
      {media.sourceType !== 'UPLOAD' && <form onSubmit={save} className="space-y-3">
        <label className="block text-sm font-semibold">Video URL<input type="url" required value={url} onChange={e => setUrl(e.target.value)} className={galleryInput} /></label>
        <button disabled={busy} className="rounded-lg bg-green-700 px-4 py-2 text-white">Save link</button>
      </form>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  </MediaDialog>;
}
