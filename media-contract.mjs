export const formats = {
  '16x9': { path: 'horizontal', label: 'Horizontal', ratio: '16:9' },
  '9x16': { path: 'vertical', label: 'Vertical', ratio: '9:16' },
};

export const captions = {
  'com-legendas': { label: 'Com legendas', detail: 'Legendas gravadas na imagem' },
  'sem-legendas': { label: 'Sem legendas', detail: 'Legendas opcionais no player' },
};

export const qualities = {
  hd: { label: 'Full HD', detail: '1080p' },
  leve: { label: 'Leve', detail: 'WhatsApp' },
};

export const variants = Object.keys(formats).flatMap(format =>
  Object.keys(captions).flatMap(caption =>
    Object.keys(qualities).map(quality => ({ format, caption, quality })),
  ),
);

export function videoId(id) {
  const value = String(id).toLowerCase();
  if (!/^v(?:0[1-9]|1[0-2])$/.test(value)) throw new Error(`ID de vídeo inválido: ${value}`);
  return value;
}

export function videoFile(id, { format, caption, quality }) {
  return `${videoId(id)}-${format}-${quality}-${caption}.mp4`;
}

export function videoRoute(video, variant) {
  const base = `/videos/${video.slug}/`;
  if (!variant) return base;
  return `${base}${formats[variant.format].path}/${variant.caption}/${variant.quality}/`;
}

export function socialImage(id, variant) {
  return `/assets/social/${videoFile(id, variant).replace(/\.mp4$/, '.jpg')}`;
}

export function videoReleaseTag(site) {
  return site.videoReleaseTag || site.releaseTag;
}

export function videoReleaseUrl(site, file) {
  return `${site.repository}/releases/download/${encodeURIComponent(videoReleaseTag(site))}/${encodeURIComponent(file)}`;
}

export function versionedVideoAsset(site, url) {
  return videoReleaseTag(site) === site.releaseTag ? url : `${url}?v=${encodeURIComponent(videoReleaseTag(site))}`;
}

export function byteLabel(bytes) {
  const units = bytes < 1_000_000 ? [1_000, 'KB'] : bytes < 1_000_000_000 ? [1_000_000, 'MB'] : [1_000_000_000, 'GB'];
  return `${new Intl.NumberFormat('pt-BR', { maximumFractionDigits: units[1] === 'GB' ? 1 : 0 }).format(bytes / units[0])} ${units[1]}`;
}

export function durationLabel(seconds) {
  const value = Math.round(seconds);
  return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
}
