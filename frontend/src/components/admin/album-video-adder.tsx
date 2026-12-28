'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { Film, Link2, Upload } from 'lucide-react';
import { adminFetch, getAdminToken } from '@/lib/admin-api';
import { BASE_PATH } from '@/lib/api';
import { galleryInput, videoEmbed, type GalleryPhoto } from '@/lib/album-gallery';
import { sendMediaForm } from './media-tools';

function putPart(albumId: string, uploadId: string, index: number, part: Blob, progress: (n: number) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', BASE_PATH + '/api/v1/admin/albums/' + albumId + '/video-uploads/' + uploadId + '/parts/' + index);
    xhr.setRequestHeader('Authorization', 'Bearer ' + getAdminToken());
    xhr.upload.onprogress = e => { if (e.lengthComputable) progress(e.loaded / e.total); };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve();
      else { let message = 'Video part failed.'; try { message = JSON.parse(xhr.responseText).message || message; } catch {} reject(new Error(String(message))); }
    };
    xhr.onerror = () => reject(new Error('Video upload connection failed.'));
    const data = new FormData(); data.set('part', part, 'part.bin'); xhr.send(data);
  });
}
function embedPreview(url: string) {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^www\./, '');
    const sourceType = ['youtube.com', 'm.youtube.com', 'youtu.be'].includes(host) ? 'YOUTUBE'
      : ['vimeo.com', 'player.vimeo.com'].includes(host) ? 'VIMEO' : 'EXTERNAL_URL';
    return videoEmbed({ externalUrl: url, sourceType } as GalleryPhoto);
  } catch { return ''; }
}
function captureVideo(file: File): Promise<{ poster: File | null; duration?: number }> {
  return new Promise(resolve => {
    const video = document.createElement('video');
    const url = URL.createObjectURL(file);
    let duration: number | undefined;
    let finished = false;
    const finish = (poster: File | null) => {
      if (finished) return;
      finished = true; window.clearTimeout(timer);
      video.removeAttribute('src'); video.load(); URL.revokeObjectURL(url);
      resolve({ poster, duration });
    };
    const timer = window.setTimeout(() => finish(null), 12000);
    video.muted = true; video.preload = 'auto';
    video.onerror = () => finish(null);
    video.onloadedmetadata = () => {
      if (Number.isFinite(video.duration) && video.duration >= 1) duration = Math.floor(video.duration);
      video.currentTime = Math.min(1, video.duration / 2 || 0);
    };
    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1280 / Math.max(video.videoWidth, video.videoHeight));
        canvas.width = Math.round(video.videoWidth * scale); canvas.height = Math.round(video.videoHeight * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx || !canvas.width || !canvas.height) { finish(null); return; }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => finish(blob ? new File([blob], 'video-poster.jpg', { type: 'image/jpeg' }) : null), 'image/jpeg', 0.85);
      } catch { finish(null); }
    };
    video.src = url;
  });
}
export async function saveVideoPoster(albumId: string, mediaId: string, file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024)
    throw new Error('Choose a JPG, PNG or WebP poster up to 10 MB.');
  const data = new FormData(); data.set('poster', file);
  await sendMediaForm('/admin/albums/' + albumId + '/media/' + mediaId + '/poster', 'POST', data);
}
export function AlbumVideoAdder({ albumId, onAdded, onBusyChange }: { albumId: string; onAdded: () => Promise<unknown>; onBusyChange?: (busy: boolean) => void }) {
  const [mode, setMode] = useState<'link' | 'upload'>('link');
  const [url, setUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [poster, setPoster] = useState<File | null>(null);
  const [caption, setCaption] = useState('');
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [formKey, setFormKey] = useState(0);
  const [posterPreview, setPosterPreview] = useState('');
  useEffect(() => {
    if (!poster) { setPosterPreview(''); return; }
    const url = URL.createObjectURL(poster); setPosterPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [poster]);
  const preview = embedPreview(url);
  async function save(e: FormEvent) {
    e.preventDefault(); setError(''); setMessage('');
    if (mode === 'upload' && (!file || !['video/mp4', 'video/webm'].includes(file.type) || file.size > 256 * 1024 * 1024)) {
      setError('Choose an MP4 or WebM up to 256 MB.'); return;
    }
    setBusy(true); onBusyChange?.(true); setProgress(0);
    let uploadId = '';
    try {
      let media: GalleryPhoto;
      let selectedPoster = poster;
      if (mode === 'link') {
        media = await adminFetch<GalleryPhoto>('/admin/albums/' + albumId + '/videos', {
          method: 'POST', body: JSON.stringify({ url, caption }),
        });
      } else {
        const video = file!;
        const preview = await captureVideo(video);
        selectedPoster ||= preview.poster;
        const upload = await adminFetch<{ id: string; chunkSize: number }>('/admin/albums/' + albumId + '/video-uploads', {
          method: 'POST', body: JSON.stringify({ mime: video.type, size: video.size }),
        });
        uploadId = upload.id;
        const count = Math.ceil(video.size / upload.chunkSize);
        for (let i = 0; i < count; i++) {
          const start = i * upload.chunkSize, part = video.slice(start, Math.min(video.size, start + upload.chunkSize));
          await putPart(albumId, uploadId, i, part, fraction => setProgress(Math.round((start + fraction * part.size) / video.size * 95)));
          setProgress(Math.round(Math.min(video.size, start + part.size) / video.size * 95));
        }
        media = await adminFetch<GalleryPhoto>('/admin/albums/' + albumId + '/video-uploads/' + uploadId + '/complete', {
          method: 'POST', body: JSON.stringify({ caption, durationSeconds: preview.duration }),
        });
        uploadId = ''; setProgress(100);
      }
      if (selectedPoster) {
        try { await saveVideoPoster(albumId, media.id, selectedPoster); }
        catch (e) { setError('Video added. Poster could not be saved. ' + (e instanceof Error ? e.message : '')); }
      }
      setUrl(''); setFile(null); setPoster(null); setCaption(''); setFormKey(n => n + 1); setMessage('Video added.'); await onAdded();
    } catch (e) {
      if (uploadId) await adminFetch('/admin/albums/' + albumId + '/video-uploads/' + uploadId, { method: 'DELETE' }).catch(() => {});
      setError(e instanceof Error ? e.message : 'Could not add video.');
    } finally { setBusy(false); onBusyChange?.(false); }
  }
  return <section className="space-y-4 rounded-2xl border bg-white p-5">
    <h2 className="text-lg font-bold">Add videos</h2>
    <div className="flex gap-2">{(['link', 'upload'] as const).map(v => <button key={v} type="button" disabled={busy}
      onClick={() => { setMode(v); setError(''); setMessage(''); }} className={'rounded-xl px-4 py-2 text-sm font-semibold ' + (mode === v ? 'bg-green-700 text-white' : 'border')}>
      {v === 'link' ? <Link2 size={16} className="mr-1 inline" /> : <Upload size={16} className="mr-1 inline" />}{v === 'link' ? 'Video link' : 'Direct upload'}</button>)}</div>
    <form key={formKey} onSubmit={save} className="space-y-3">
      {mode === 'link' ? <label className="block text-sm font-semibold">YouTube, Vimeo or other video URL<input type="url" required value={url}
        onChange={e => setUrl(e.target.value)} className={galleryInput} placeholder="https://…" /></label>
        : <label className="block text-sm font-semibold">MP4 or WebM · up to 256 MB<input type="file" required accept="video/mp4,video/webm"
          onChange={e => setFile(e.target.files?.[0] || null)} className={galleryInput + ' cursor-pointer'} /></label>}
      {mode === 'link' && preview && <iframe src={preview} title="Video preview" allowFullScreen className="aspect-video w-full max-w-lg rounded-xl" />}
      {mode === 'link' && url && !preview && <p className="text-sm text-slate-600">Other video links open on their original site.</p>}
      <label className="block text-sm font-semibold">Caption<input maxLength={255} value={caption} onChange={e => setCaption(e.target.value)} className={galleryInput} /></label>
      <label className="block text-sm font-semibold">Poster image (optional)<input type="file" accept="image/jpeg,image/png,image/webp"
        onChange={e => setPoster(e.target.files?.[0] || null)} className={galleryInput + ' cursor-pointer'} /></label>
      {posterPreview && <img src={posterPreview} alt="Poster preview" className="aspect-video w-40 rounded-lg object-cover" />}
      {mode === 'upload' && !poster && <p className="text-xs text-slate-600">A thumbnail will be captured from the video when supported by your browser.</p>}
      {busy && mode === 'upload' && <div><progress className="w-full accent-green-700" value={progress} max={100} /><p className="text-xs">{progress}%</p></div>}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}{message && <p role="status" className="text-sm text-green-800">{message}</p>}
      <button disabled={busy} className="rounded-xl bg-green-700 px-4 py-2 font-semibold text-white"><Film size={16} className="mr-1 inline" />{busy ? 'Adding video…' : 'Add video'}</button>
    </form>
  </section>;
}
