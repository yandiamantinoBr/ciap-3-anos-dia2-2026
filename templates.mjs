import { byteLabel, captions, durationLabel, formats, qualities, socialImage, variants, versionedVideoAsset, videoFile, videoReleaseUrl, videoRoute } from './media-contract.mjs';

const iconPaths = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  external: '<path d="M7 17 17 7M7 7h10v10"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4M5 16v4h14v-4"/>',
  play: '<path d="m9 5 11 7-11 7z" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2m-3-7-1 1M6 18l-1 1m0-14 1 1m12 12 1 1"/>',
  moon: '<path d="M20 15A8 8 0 0 1 9 4a8.6 8.6 0 1 0 11 11Z"/>',
  copy: '<rect x="8" y="8" width="11" height="12" rx="2"/><path d="M15 8V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1"/>',
  share: '<path d="M12 15V3m-4 4 4-4 4 4M5 12v7h14v-7"/>',
  close: '<path d="m5 5 14 14M19 5 5 19"/>',
  expand: '<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 4v5m8-5v5M4 11h16"/>',
  place: '<path d="M19 10c0 5-7 10-7 10S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
};

const defaultVariant = { format: '16x9', caption: 'com-legendas', quality: 'leve' };
const icon = name => `<svg class="icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconPaths[name]}</svg>`;
const xml = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const json = value => JSON.stringify(value).replaceAll('<', '\\u003c');
const absolute = (site, local) => new URL(local, site.origin).href;
const releaseUrl = (site, name) => `${site.repository}/releases/download/${site.releaseTag}/${encodeURIComponent(name)}`;
const captionPath = (site, video, extension) => versionedVideoAsset(site, `/assets/legendas/${video.id}.${extension}`);
const revised = (src, video) => video.posterRevision ? `${src}?v=${video.posterRevision}` : src;
const posterPath = (video, variant) => revised(`/assets/filmes/${video.id}-${variant.format}-${variant.caption}.webp`, video);
const socialPath = (video, variant) => revised(variant ? socialImage(video.id, variant) : `/assets/social/${video.id}.jpg`, video);
const thumbnailPath = photo => `/assets/miniaturas/${photo.id}.webp`;
const photoPath = photo => `/assets/galeria/${photo.id}.webp`;
export const photoRoute = photo => `/fotos/${photo.id}/`;
const whatsApp = (title, url) => `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
const external = 'target="_blank" rel="noopener noreferrer"';

function image(src, alt, options = '') {
  return `<img src="${xml(src)}" alt="${xml(alt)}" ${options}>`;
}

function links(group) {
  return `<ul>${group.links.map(link => `<li><a href="${xml(link.url)}" ${external}>${xml(link.name)}<span class="sr-only"> · ${xml(group.name)}</span></a></li>`).join('')}</ul>`;
}

function header(site) {
  return `<a class="skip" href="#main">Pular para o conteúdo</a>
  <header class="top"><div class="wrap top-inner">
    <a class="brand" href="/" aria-label="3 anos do CIAP, Dia 2, início">
      ${image(site.logos.ciap, 'CIAP', 'class="logo logo-light" width="82" height="34"')}
      ${image(site.logos.ciapDark, '', 'class="logo logo-dark" width="82" height="34"')}
      <span class="brand-rule" aria-hidden="true"></span>
      ${image(site.logos.ufg, 'UFG', 'class="logo logo-ufg logo-light" width="58" height="37"')}
      ${image(site.logos.ufgDark, '', 'class="logo logo-ufg logo-dark" width="58" height="37"')}
    </a>
    <nav class="top-nav" aria-label="Navegação principal">
      <a href="/#videos">Vídeos</a><a href="/#fotos">Fotos</a><a class="nav-cross-day" data-cross-day="nav" href="${xml(site.crossDay.url)}" aria-label="Cobertura do ${xml(site.crossDay.label)}">${xml(site.crossDay.label)} ${icon('arrow')}</a>
    </nav>
    <button class="theme" type="button" aria-label="Alternar tema" hidden>${icon('moon')}${icon('sun')}</button>
  </div></header>`;
}

function footer(site) {
  return `<footer class="footer"><div class="wrap">
    <a class="cross-day-cta" data-cross-day="end" href="${xml(site.crossDay.url)}"><div>
      <p class="eyebrow">${xml(site.crossDay.label)} · ${xml(site.crossDay.date)}</p>
      <h2>${xml(site.crossDay.title)}</h2><p>${xml(site.crossDay.description)}</p></div>${icon('arrow')}</a>
    <div class="footer-grid"><div class="footer-title"><a href="/">${xml(site.title)}</a><p>III Encontro Nacional do CIAP/UFG</p></div>
    ${site.institutions.map(group => `<div class="footer-group"><a class="footer-name" href="${xml(group.url)}" ${external}>${xml(group.name)} ${icon('external')}</a>${links(group)}</div>`).join('')}
    <div class="footer-group"><p class="footer-name">${xml(site.creator.name)}</p><p>Captação, edição e desenvolvimento</p>${links(site.creator)}<a class="music-credit" href="${xml(site.music.url)}" ${external}>${xml(site.music.title)} ${icon('external')}</a></div></div>
    <div class="footer-end"><span><time datetime="${xml(site.heroDateIso)}">${xml(site.heroDate)}</time> · Goiânia, GO</span><a href="${xml(site.vozes.url)}" ${external}>${xml(site.vozes.title)} ${icon('external')}</a></div>
  </div></footer>`;
}

function page(site, meta, body, state = {}) {
  const { title, description, route, art, artAlt } = meta;
  const canonical = absolute(site, route);
  const imageUrl = absolute(site, art);
  const og = {
    'og:site_name': site.title, 'og:locale': 'pt_BR', 'og:type': meta.ogType || 'website',
    'og:url': canonical, 'og:title': title, 'og:description': description, 'og:image': imageUrl,
    'og:image:secure_url': imageUrl, 'og:image:type': 'image/jpeg', 'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': artAlt,
    ...(meta.structured?.contentUrl ? { 'og:video': meta.structured.contentUrl, 'og:video:type': 'video/mp4',
      'og:video:width': meta.structured.width, 'og:video:height': meta.structured.height, 'video:duration': Math.round(meta.structured.seconds) } : {}),
  };
  const twitter = { 'twitter:card': 'summary_large_image', 'twitter:title': title, 'twitter:description': description, 'twitter:image': imageUrl, 'twitter:image:alt': artAlt };
  const tag = (attrs, values) => Object.entries(values).map(([key, value]) => `<meta ${attrs}="${xml(key)}" content="${xml(value)}">`).join('\n');
  return `<!doctype html><html lang="pt-BR" prefix="og: https://ogp.me/ns# video: https://ogp.me/ns/video#"><head>
    <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="color-scheme" content="light dark">
    <script>try { const theme = localStorage.getItem('ciap-dia2-tema'); if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme; } catch {}</script>
    <title>${xml(title)}</title><meta name="description" content="${xml(description)}"><link rel="canonical" href="${xml(canonical)}"><link rel="icon" type="image/png" href="/assets/icone.png">
    ${tag('property', og)}${tag('name', twitter)}
    <link rel="preload" as="font" href="/assets/fonts/barlow-condensed-700.woff2" type="font/woff2" crossorigin><link rel="stylesheet" href="/app.css">
    <script type="application/ld+json">${json({ '@context': 'https://schema.org', ...(meta.structured ? Object.fromEntries(Object.entries(meta.structured).filter(([key]) => key !== 'seconds')) : { '@type': 'WebPage', name: title, description, url: canonical }) })}</script>
  </head><body>${header(site)}<main id="main" tabindex="-1">${body}</main>${footer(site)}
  <script id="page-data" type="application/json">${json(state)}</script><script src="/app.js" defer></script></body></html>`;
}

function filmCard(video, lead = false) {
  return `<article class="film-card${lead ? ' film-lead' : ''}" data-category="${xml(video.category)}">
    <a class="film-link" href="${xml(videoRoute(video))}">
      <div class="film-image">${image(posterPath(video, { ...defaultVariant, caption: 'sem-legendas' }), '', `width="1280" height="720" ${lead ? 'loading="eager"' : 'loading="lazy"'} decoding="async"`)}
        <span class="play" aria-hidden="true">${icon('play')}</span><span class="film-time" aria-label="Duração ${durationLabel(video.duration)}">${durationLabel(video.duration)}</span>
      </div>
      <div class="film-text"><p class="eyebrow">${xml(video.category)}</p><h3>${xml(video.title)}</h3>${lead ? `<p class="summary">${xml(video.description)}</p>` : ''}<span class="film-arrow" aria-hidden="true">${icon('arrow')}</span></div>
    </a>
  </article>`;
}

function photoCard(photo, priority) {
  return `<li class="photo-card" data-photo="${xml(photo.id)}" data-category="${xml(photo.category)}" data-featured="${photo.featured}">
    <a href="${photoRoute(photo)}" data-open-photo="${xml(photo.id)}">
      <div class="photo-thumb">${image(thumbnailPath(photo), photo.alt, `width="${photo.width}" height="${photo.height}" loading="${priority ? 'eager' : 'lazy'}" decoding="async"`)}<span class="photo-expand">${icon('expand')}</span></div>
      <div class="photo-label"><h3>${xml(photo.title)}</h3><span>${xml(photo.category)}</span></div>
    </a>
  </li>`;
}

function filter(categories, kind, featured = false) {
  if (categories.length < 2 && !featured) return '';
  return `<div class="filters" data-filters="${kind}" role="group" aria-label="Filtrar ${kind === 'photo' ? 'fotos' : 'vídeos'}" hidden>
    <button type="button" data-filter="all" aria-pressed="true">${kind === 'photo' ? 'Todas as fotos' : 'Todos os vídeos'}</button>
    ${featured ? '<button type="button" data-filter="featured" aria-pressed="false">Destaques</button>' : ''}
    ${categories.map(category => `<button type="button" data-filter="${xml(category)}" aria-pressed="false">${xml(category)}</button>`).join('')}
  </div>`;
}

function related(site) {
  return `<section class="other-section" aria-labelledby="other-title"><div class="wrap">
    <h2 class="section-title" id="other-title">Continue a visita</h2><div class="other-grid">
      ${site.related.map(item => `<a class="other-card" href="${xml(item.url)}"><p class="eyebrow">${xml(item.date)}</p><h3>${xml(item.title)}</h3><p>${xml(item.description)}</p>${icon('external')}</a>`).join('')}
      <a class="other-card voices" href="${xml(site.vozes.url)}" ${external}>${image(site.vozes.image, '', 'loading="lazy" decoding="async"')}<div><p class="eyebrow">Podcast do CIAP</p><h3>${xml(site.vozes.title)}</h3><p>${xml(site.vozes.description)}</p></div>${icon('external')}</a>
    </div></div></section>`;
}

function photoState(site, photo) {
  return { id: photo.id, title: photo.title, category: photo.category, alt: photo.alt, image: photoPath(photo),
    width: photo.width, height: photo.height, url: photoRoute(photo),
    download: releaseUrl(site, photo.download.file), social: photo.social ? releaseUrl(site, photo.social.file) : undefined };
}

function shareActions(site, item, route, { file = false, photo = false } = {}) {
  return `<div class="actions${photo ? ' photo-actions' : ''}">
    <a class="btn btn-outline" data-whatsapp href="${xml(whatsApp(item.title, absolute(site, route)))}" ${external}>WhatsApp ${icon('external')}</a>
    <button class="btn btn-outline" data-copy type="button" hidden>${icon('copy')} Copiar link</button>
    <button class="btn btn-outline" data-native-share type="button" hidden>${icon('share')} Mais opções</button>
    ${file ? `<button class="btn btn-outline" data-share-file type="button" hidden>${icon('share')} <span>Compartilhar MP4 leve</span></button>` : ''}
  </div><p class="status" data-share-status role="status"></p>`;
}

function lightbox(site) {
  return `<dialog class="lightbox" aria-labelledby="lightbox-title">
    <header class="light-top"><span data-lightbox-count></span><button type="button" class="icon-btn" data-lightbox-close aria-label="Fechar foto">${icon('close')}</button></header>
    <div class="light-stage"><button class="icon-btn" type="button" data-lightbox-prev aria-label="Foto anterior">${icon('back')}</button><img data-lightbox-img alt="" decoding="async"><button class="icon-btn" type="button" data-lightbox-next aria-label="Próxima foto">${icon('arrow')}</button></div>
    <div class="light-bottom"><div><p class="eyebrow" data-lightbox-category></p><h2 id="lightbox-title" data-lightbox-title></h2></div>
    <div class="light-actions"><a class="btn btn-primary" href="#" data-lightbox-download>${icon('download')} Baixar em alta</a><a class="btn btn-outline" href="#" data-lightbox-social hidden>Baixar 4:5</a>${shareActions(site, { title: site.title }, '/', { photo: true })}</div></div>
  </dialog>`;
}

export function home(site, catalog) {
  const featured = catalog.videos[0];
  const filmCategories = [...new Set(catalog.videos.map(video => video.category))];
  const photoCategories = [...new Set(catalog.photos.map(photo => photo.category))];
  const images = catalog.photos.map((photo, index) => photoCard(photo, index < 4)).join('');
  const packages = catalog.zips.map(pack => `<a class="package" href="${xml(releaseUrl(site, pack.file))}" download>${icon('download')} <span><strong>${xml(pack.label)}</strong><small>${pack.count} fotos · ZIP, ${byteLabel(pack.bytes)}</small></span></a>`).join('');
  const body = `<section class="hero wrap" aria-labelledby="hero-title">
    <div class="hero-text"><div class="hero-lead"><p class="eyebrow hero-kicker">${xml(site.focus)}</p><h1 id="hero-title">${site.headline.map(line => `<span>${xml(line)}</span>`).join(' ')}</h1></div>
    <div class="hero-summary"><div class="hero-details"><span>${icon('calendar')}<time datetime="${xml(site.heroDateIso)}">${xml(site.heroDate)}</time></span><span>${icon('place')}${xml(site.heroPlace)}</span></div>
    <p class="hero-story">${xml(site.heroStory)}</p>
    <div class="actions"><a class="btn btn-primary" href="#videos">Assistir aos vídeos ${icon('arrow')}</a><a class="btn btn-outline" href="#fotos">Ver fotos</a></div>
    <a class="hero-cross-day" data-cross-day="top" href="${xml(site.crossDay.url)}">Veja a cobertura do ${xml(site.crossDay.label)} ${icon('arrow')}</a></div></div>
    <figure class="hero-cover"><img src="/assets/capa.webp" srcset="/assets/capa-mobile.webp 850w, /assets/capa.webp 1800w" sizes="92vw" width="1800" height="734" alt="${xml(catalog.cover.alt)}" fetchpriority="high"><figcaption>${xml(catalog.cover.title)} <span>Foto de ${xml(catalog.cover.credit)}</span></figcaption></figure>
  </section>
  <section class="films-section wrap" id="videos" aria-labelledby="film-title">
    <div class="section-heading"><div><p class="eyebrow">${catalog.videos.length} vídeos da cobertura</p><h2 class="section-title" id="film-title">Em vídeo</h2></div><p>${xml(site.videoIntro)}</p></div>
    ${filter(filmCategories, 'film')}<p class="sr-only" data-results="film" role="status"></p>
    <div class="film-grid">${filmCard(featured, true)}${catalog.videos.slice(1).map(video => filmCard(video)).join('')}</div>
    <p class="event-context">${xml(site.eventContext.text)} <a href="${xml(site.eventContext.url)}" ${external}>Leia o relato do CIAP.</a></p>
  </section>
  <section class="photos-section" id="fotos" aria-labelledby="photo-title"><div class="wrap">
    <div class="section-heading"><div><p class="eyebrow">${catalog.photos.length} fotos selecionadas</p><h2 class="section-title" id="photo-title">Em imagens</h2></div><p>${xml(site.photosIntro)}</p></div>
    ${packages ? `<div class="packages" aria-label="Pacotes de fotos">${packages}</div>` : ''}
    ${catalog.album ? `<a class="album-link" href="${xml(catalog.album)}" ${external}>Abrir álbum completo no Google Fotos ${icon('external')}</a>` : ''}
    ${filter(photoCategories, 'photo', catalog.photos.some(photo => photo.featured))}<p class="results" data-results="photo" role="status" hidden></p>
    <ul class="photo-grid">${images}</ul>
    <div class="more-row"><button class="btn btn-outline" type="button" data-more-photos hidden>Mostrar mais fotos ${icon('arrow')}</button></div>
  </div></section>${related(site)}${lightbox(site)}`;
  return page(site, { title: site.title, route: '/', description: site.description, art: '/assets/social/capa.jpg', artAlt: catalog.cover.alt }, body,
    { page: 'home', origin: site.origin, photos: catalog.photos.map(photo => photoState(site, photo)) });
}

function variantState(site, video, variant) {
  const file = videoFile(video.id, variant);
  const selected = video.variants[file];
  const lightFile = videoFile(video.id, { ...variant, quality: 'leve' });
  const light = video.variants[lightFile];
  const download = variant.quality === 'leve' ? versionedVideoAsset(site, `/media/${file}`) : videoReleaseUrl(site, file);
  return { ...variant, route: videoRoute(video, variant), file, download, bytes: selected.bytes,
    width: selected.width, height: selected.height, bytesLabel: byteLabel(selected.bytes),
    play: versionedVideoAsset(site, `/media/${lightFile}`), lightFile, lightBytes: light.bytes, poster: posterPath(video, variant),
    description: `${formats[variant.format].label} ${formats[variant.format].ratio} · ${qualities[variant.quality].label} · ${captions[variant.caption].detail}` };
}

function choices(video, current) {
  const groups = [
    ['format', 'Enquadramento', formats, option => option.ratio],
    ['caption', 'Legendas na imagem', captions, () => ''],
    ['quality', 'Arquivo para baixar', qualities, option => option.detail],
  ];
  return groups.map(([kind, label, options, note]) => `<fieldset class="choice"><legend>${label}</legend><div class="choices">${Object.entries(options).map(([key, option]) =>
    `<a href="${xml(videoRoute(video, { ...current, [kind]: key }))}" data-option-kind="${kind}" data-option-value="${key}" ${current[kind] === key ? 'aria-current="true"' : ''}>${xml(option.label)}${note(option) ? `<small>${xml(note(option))}</small>` : ''}</a>`).join('')}</div></fieldset>`).join('');
}

export function videoPage(site, catalog, video, variant) {
  const current = variantState(site, video, variant || defaultVariant);
  const route = variant ? current.route : videoRoute(video);
  const title = variant ? `${video.title} · ${formats[variant.format].label} · ${captions[variant.caption].label} · ${qualities[variant.quality].label}` : video.title;
  const description = variant ? `${video.description} ${current.description}.` : video.description;
  const selectedIndex = catalog.videos.findIndex(item => item.id === video.id);
  const next = [...catalog.videos.slice(selectedIndex + 1), ...catalog.videos.slice(0, selectedIndex)].slice(0, 3);
  const all = variants.map(value => variantState(site, video, value));
  const alternate = all.find(item => item.format === current.format && item.caption === current.caption && item.quality !== current.quality);
  const track = current.caption === 'sem-legendas' ? `<track kind="captions" src="${captionPath(site, video, 'vtt')}" srclang="pt-BR" label="Português (Brasil)">` : '';
  const credits = video.credit ? `<p class="video-credits">${xml(video.credit)}</p>` : '';
  const body = `<div class="wrap page-body">
    <nav class="breadcrumb" aria-label="Caminho da página"><a href="/">Início</a><span aria-hidden="true">/</span><a href="/#videos">Vídeos</a></nav>
    <header class="piece-head"><p class="eyebrow">${xml(video.category)} <span aria-hidden="true">·</span> ${durationLabel(video.duration)}</p><h1>${xml(video.title)}</h1><p>${xml(video.description)}</p>${credits}</header>
    <div class="watch-grid">
      <div class="player-column"><div class="player ${current.format === '9x16' ? 'player-vertical' : ''}" data-player>
        <video controls playsinline preload="metadata" poster="${current.poster}" aria-label="${xml(video.title)}" src="${current.play}">${track}</video>
      </div><p class="fullscreen-tip">Use a tela cheia para ler melhor as cartelas.</p><p class="player-status" data-player-status role="status"></p></div>
      <section class="video-options" aria-labelledby="options-title"><h2 id="options-title">Versões do vídeo</h2>${choices(video, current)}
        <p class="variant-description" data-variant-description>${xml(current.description)}</p>
        <a class="btn btn-primary download-video" data-video-download href="${xml(current.download)}" download="${xml(current.file)}">${icon('download')} <span>Baixar MP4 · ${current.bytesLabel}</span></a>
        <a class="alternate-download" data-alternate-download href="${xml(alternate.download)}" download="${xml(alternate.file)}">${icon('download')} <span>${alternate.quality === 'hd' ? 'Baixar Full HD' : 'Baixar leve para WhatsApp'} · ${alternate.bytesLabel}</span></a>
        <div class="subtitle-links"><p>Arquivos de legenda</p><a href="${captionPath(site, video, 'vtt')}" download>WebVTT</a><a href="${captionPath(site, video, 'srt')}" download>SRT</a></div>
        <h2 class="share-heading">Compartilhar</h2>${shareActions(site, video, current.route, { file: true })}
      </section>
    </div>
    ${next.length ? `<section class="next-films" aria-labelledby="next-title"><div class="section-heading"><h2 class="section-title" id="next-title">Mais vídeos do encontro</h2><a class="btn btn-outline" href="/#videos">Ver todos ${icon('arrow')}</a></div><div class="film-grid film-related">${next.map(item => filmCard(item)).join('')}</div></section>` : ''}
  </div>`;
  const structured = { '@type': 'VideoObject', name: title, description, url: absolute(site, route),
    thumbnailUrl: absolute(site, socialPath(video, variant)),
    uploadDate: site.heroDateIso, duration: `PT${Math.round(video.duration)}S`, contentUrl: absolute(site, current.download),
    width: current.width, height: current.height, seconds: video.duration, inLanguage: 'pt-BR' };
  return page(site, { title, description, route, art: socialPath(video, variant),
    artAlt: `${video.title} · ${site.focus}${variant ? ` · ${current.description}` : ''}`, ogType: 'video.other', structured }, body,
  { page: 'video', title: video.title, origin: site.origin, baseRoute: !variant, current, track: captionPath(site, video, 'vtt'), variants: all });
}

export function photograph(site, catalog, photo) {
  const index = catalog.photos.indexOf(photo);
  const previous = catalog.photos[(index - 1 + catalog.photos.length) % catalog.photos.length];
  const next = catalog.photos[(index + 1) % catalog.photos.length];
  const state = photoState(site, photo);
  const title = `${photo.title} · ${site.title}`;
  const body = `<div class="wrap page-body photo-page">
    <nav class="breadcrumb" aria-label="Caminho da página"><a href="/">Início</a><span aria-hidden="true">/</span><a href="/#fotos">Fotos</a></nav>
    <header class="piece-head"><p class="eyebrow">${xml(photo.category)} · Foto ${index + 1} de ${catalog.photos.length}</p><h1>${xml(photo.title)}</h1></header>
    <figure class="full-photo">${image(state.image, photo.alt, `width="${photo.width}" height="${photo.height}" fetchpriority="high"`)}<figcaption>Foto de ${xml(catalog.cover.credit)}</figcaption></figure>
    <div class="photo-page-actions"><div class="actions"><a class="btn btn-primary" href="${xml(state.download)}" download>${icon('download')} Baixar em alta</a>${state.social ? `<a class="btn btn-outline" href="${xml(state.social)}" download>${icon('download')} Baixar 4:5</a>` : ''}</div>${shareActions(site, photo, state.url, { photo: true })}</div>
    <nav class="photo-page-nav" aria-label="Fotos vizinhas"><a class="btn btn-outline" href="${photoRoute(previous)}">${icon('back')} Foto anterior</a><a class="btn btn-outline" href="${photoRoute(next)}">Próxima foto ${icon('arrow')}</a></nav>
  </div>`;
  return page(site, { title, description: photo.alt, route: state.url, art: `/assets/social/foto-${photo.id}.jpg`, artAlt: photo.alt }, body,
    { page: 'photo', title: photo.title, url: absolute(site, state.url) });
}

export function notFound(site) {
  return page(site, { title: `Página indisponível · ${site.title}`, description: 'Volte à cobertura do encontro.', route: '/404.html',
    art: '/assets/social/capa.jpg', artAlt: site.focus }, '<div class="wrap page-body"><header class="piece-head"><h1>Página indisponível</h1><p>Volte à cobertura para encontrar os vídeos e as fotos do encontro.</p><a class="btn btn-primary" href="/">Voltar ao início</a></header></div>');
}
