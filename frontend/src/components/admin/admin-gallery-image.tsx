'use client';

import { useEffect, useState } from 'react';
import { Play } from 'lucide-react';
import { BASE_PATH } from '@/lib/api';
import { getAdminToken } from '@/lib/admin-api';
import { photoUrl, type GalleryPhoto } from '@/lib/album-gallery';

export function AdminGalleryImage({ photo, className = '' }: { photo: GalleryPhoto; className?: string }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (photo.legacyUrl || (photo.mediaType === 'VIDEO' && !photo.hasPoster)) return;
    let active = true, objectUrl = '';
    fetch(BASE_PATH + '/api/v1/admin/gallery-photos/' + photo.id + '?size=thumb', { headers: { Authorization: 'Bearer ' + getAdminToken() } })
      .then(r => { if (!r.ok) throw new Error(); return r.blob(); })
      .then(blob => { if (active) { objectUrl = URL.createObjectURL(blob); setUrl(objectUrl); } }).catch(() => {});
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [photo.id, photo.legacyUrl, photo.mediaType, photo.hasPoster]);
  const src = photo.legacyUrl ? photoUrl(photo, true) : photo.mediaType === 'VIDEO' && !photo.hasPoster ? photo.posterUrl : url;
  return src ? <img src={src} alt={photo.caption || ''} className={className} /> : <div className={'flex items-center justify-center bg-slate-100 ' + className}>{photo.mediaType === 'VIDEO' && <Play className="text-green-700" />}</div>;
}
