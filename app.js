(() => {
  'use strict';
  const state = JSON.parse(document.querySelector('#page-data').textContent);
  const find = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const mediaTheme = matchMedia('(prefers-color-scheme: dark)');
  const theme = find('.theme');

  function currentTheme() {
    return document.documentElement.dataset.theme || (mediaTheme.matches ? 'dark' : 'light');
  }

  function labelTheme() {
    const label = currentTheme() === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro';
    theme.setAttribute('aria-label', label);
    theme.title = label;
  }

  labelTheme();
  theme.hidden = false;
  mediaTheme.addEventListener('change', labelTheme);
  theme.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('ciap-dia2-tema', next); } catch {}
    labelTheme();
  });

  function shareLink(root, getItem) {
    const wa = find('[data-whatsapp]', root);
    const copy = find('[data-copy]', root);
    const native = find('[data-native-share]', root);
    const status = find('[data-share-status]', root);
    copy.hidden = false;
    native.hidden = typeof navigator.share !== 'function';

    function refresh() {
      const { title, url } = getItem();
      wa.href = `https://wa.me/?text=${encodeURIComponent(`${title}\n${url}`)}`;
      status.textContent = '';
    }

    copy.addEventListener('click', async () => {
      const { url } = getItem();
      try {
        await navigator.clipboard.writeText(url);
        status.textContent = 'Link copiado.';
      } catch {
        const clipboard = document.createElement('input');
        clipboard.value = url;
        clipboard.readOnly = true;
        clipboard.className = 'sr-only';
        root.append(clipboard);
        clipboard.select();
        const copied = document.execCommand('copy');
        clipboard.remove();
        copy.focus();
        status.textContent = copied ? 'Link copiado.' : `Copie este endereço: ${url}`;
      }
    });

    native.addEventListener('click', async () => {
      try {
        const { title, url } = getItem();
        await navigator.share({ title, url });
      } catch (error) {
        if (error.name !== 'AbortError') status.textContent = 'Use o link do WhatsApp ou copie o endereço.';
      }
    });
    return { refresh, status };
  }

  function intercept(event) {
    return !event.defaultPrevented && !event.button && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
  }

  if (state.page === 'home') {
    const allPhotos = all('[data-photo]');
    const films = all('.film-card');
    const more = find('[data-more-photos]');
    const photosById = new Map(state.photos.map(photo => [photo.id, photo]));
    const result = find('[data-results="photo"]');
    const pageSize = 16;
    let limit = pageSize;
    let photoFilter = 'all';
    let visiblePhotos = state.photos;

    function refreshPhotos() {
      let matching = 0;
      visiblePhotos = [];
      allPhotos.forEach(card => {
        const eligible = photoFilter === 'all' || (photoFilter === 'featured' ? card.dataset.featured === 'true' : card.dataset.category === photoFilter);
        if (eligible) {
          matching++;
          visiblePhotos.push(photosById.get(card.dataset.photo));
        }
        card.hidden = !eligible || matching > limit;
      });
      more.hidden = matching <= limit;
      result.hidden = false;
      result.textContent = matching > limit ? `${limit} de ${matching} fotos` : `${matching} ${matching === 1 ? 'foto' : 'fotos'}`;
    }

    all('[data-filters]').forEach(group => {
      group.hidden = false;
      group.addEventListener('click', event => {
        const control = event.target.closest('button[data-filter]');
        if (!control) return;
        all('button', group).forEach(button => button.setAttribute('aria-pressed', button === control ? 'true' : 'false'));
        const selected = control.dataset.filter;
        if (group.dataset.filters === 'photo') {
          photoFilter = selected;
          limit = pageSize;
          refreshPhotos();
        } else {
          films.forEach(film => { film.hidden = selected !== 'all' && film.dataset.category !== selected; });
          const count = films.filter(film => !film.hidden).length;
          find('[data-results="film"]').textContent = `${count} ${count === 1 ? 'vídeo' : 'vídeos'}`;
        }
      });
    });
    more.addEventListener('click', () => {
      const next = visiblePhotos[limit];
      limit += pageSize;
      refreshPhotos();
      if (next) find(`[data-open-photo="${next.id}"]`).focus();
    });
    refreshPhotos();

    const lightbox = find('.lightbox');
    const big = find('[data-lightbox-img]', lightbox);
    const close = find('[data-lightbox-close]', lightbox);
    const previous = find('[data-lightbox-prev]', lightbox);
    const next = find('[data-lightbox-next]', lightbox);
    let photoIndex = 0;
    let returningFocus = null;
    const sharing = shareLink(lightbox, () => ({ title: visiblePhotos[photoIndex].title, url: new URL(visiblePhotos[photoIndex].url, state.origin).href }));

    function paintPhoto() {
      const photo = visiblePhotos[photoIndex];
      big.alt = photo.alt;
      big.src = photo.image;
      find('[data-lightbox-title]', lightbox).textContent = photo.title;
      find('[data-lightbox-category]', lightbox).textContent = photo.category;
      find('[data-lightbox-count]', lightbox).textContent = `Foto ${photoIndex + 1} de ${visiblePhotos.length}`;
      find('[data-lightbox-download]', lightbox).href = photo.download;
      const social = find('[data-lightbox-social]', lightbox);
      social.hidden = !photo.social;
      social.href = photo.social || '#';
      next.disabled = previous.disabled = visiblePhotos.length === 1;
      sharing.refresh();
    }

    function step(change) {
      photoIndex = (photoIndex + change + visiblePhotos.length) % visiblePhotos.length;
      paintPhoto();
    }

    find('.photo-grid').addEventListener('click', event => {
      const link = event.target.closest('[data-open-photo]');
      if (!link || !intercept(event) || typeof lightbox.showModal !== 'function') return;
      event.preventDefault();
      returningFocus = link;
      photoIndex = visiblePhotos.findIndex(photo => photo.id === link.dataset.openPhoto);
      paintPhoto();
      lightbox.showModal();
      close.focus();
    });
    previous.addEventListener('click', () => step(-1));
    next.addEventListener('click', () => step(1));
    close.addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', event => { if (event.target === lightbox) lightbox.close(); });
    lightbox.addEventListener('close', () => returningFocus?.focus());
    lightbox.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        step(event.key === 'ArrowRight' ? 1 : -1);
      }
    });
  }

  if (state.page === 'photo') {
    shareLink(find('.photo-page-actions'), () => ({ title: state.title, url: state.url }));
  }

  if (state.page === 'video') {
    const player = find('[data-player]');
    const video = find('video', player);
    const options = find('.video-options');
    const download = find('[data-video-download]');
    const alternateDownload = find('[data-alternate-download]');
    const description = find('[data-variant-description]');
    const playerStatus = find('[data-player-status]');
    const fileShare = find('[data-share-file]');
    const fileLabel = find('span', fileShare);
    const choices = all('[data-option-kind]', options);
    let current = state.current;
    let preparedFile;
    let pending;
    let pendingPlayback;
    const formatPreferenceKey = 'ciap-dia2-formato-de-video';

    function getInitialVariant() {
      if (!state.baseRoute) return current;
      const mobile = matchMedia('(max-width: 700px)').matches ||
        (navigator.maxTouchPoints > 0 && Math.min(screen.width, screen.height) <= 700);
      let preferred;
      try { preferred = localStorage.getItem(formatPreferenceKey); } catch {}
      const format = ['16x9', '9x16'].includes(preferred) ? preferred : mobile ? '9x16' : current.format;
      return findVariant(current, 'format', format);
    }

    const initialVariant = getInitialVariant();
    const sharing = shareLink(options, () => ({ title: state.title, url: new URL(current.route, state.origin).href }));

    function updateFileSupport() {
      let supported = false;
      try {
        supported = !!navigator.share && !!navigator.canShare?.({ files: [new File(['x'], 'video.mp4', { type: 'video/mp4' })] });
      } catch {}
      fileShare.hidden = !supported || current.lightBytes > 64_000_000;
    }

    function findVariant(query, property, value) {
      return state.variants.find(candidate => ['format', 'caption', 'quality'].every(key => candidate[key] === (key === property ? value : query[key])));
    }

    function configure(next, writeHistory) {
      const switchVideo = next.play !== current.play;
      if (switchVideo) {
        // A second selection can arrive while the first source still has no metadata.
        const playback = pendingPlayback ?? {
          time: Number.isFinite(video.currentTime) ? video.currentTime : 0,
          resume: !video.paused,
        };
        pendingPlayback = { ...playback, source: new URL(next.play, location.href).href };
        video.pause();
        video.removeAttribute('src');
        player.classList.toggle('player-vertical', next.format === '9x16');
        video.poster = next.poster;
        video.src = next.play;
        find('track', video)?.remove();
        if (next.caption === 'sem-legendas') {
          const track = document.createElement('track');
          Object.assign(track, { kind: 'captions', src: state.track, srclang: 'pt-BR', label: 'Português (Brasil)' });
          video.append(track);
        }
        playerStatus.textContent = '';
        video.load();
      }
      if (current.lightFile !== next.lightFile) {
        pending?.abort();
        pending = undefined;
        preparedFile = undefined;
        fileLabel.textContent = 'Compartilhar MP4 leve';
        fileShare.disabled = false;
      }
      current = next;
      if (writeHistory && location.pathname !== next.route) history.pushState(null, '', next.route);
      document.title = `${state.title} · ${current.description}`;
      download.href = current.download;
      download.download = current.file;
      find('span', download).textContent = `Baixar MP4 · ${current.bytesLabel}`;
      const alternate = findVariant(current, 'quality', current.quality === 'hd' ? 'leve' : 'hd');
      alternateDownload.href = alternate.download;
      alternateDownload.download = alternate.file;
      find('span', alternateDownload).textContent = `${alternate.quality === 'hd' ? 'Baixar Full HD' : 'Baixar leve para WhatsApp'} · ${alternate.bytesLabel}`;
      description.textContent = current.description;
      choices.forEach(choice => {
        const { optionKind, optionValue } = choice.dataset;
        const selected = current[optionKind] === optionValue;
        if (selected) choice.setAttribute('aria-current', 'true');
        else choice.removeAttribute('aria-current');
        choice.href = findVariant(current, optionKind, optionValue).route;
      });
      sharing.refresh();
      updateFileSupport();
    }

    options.addEventListener('click', event => {
      const button = event.target.closest('[data-option-kind]');
      if (!button || !intercept(event)) return;
      event.preventDefault();
      const { optionKind, optionValue } = button.dataset;
      if (optionKind === 'format') {
        try { localStorage.setItem(formatPreferenceKey, optionValue); } catch {}
      }
      configure(findVariant(current, optionKind, optionValue), true);
    });
    addEventListener('popstate', () => configure(state.variants.find(variant => variant.route === location.pathname) || initialVariant, false));
    video.addEventListener('loadedmetadata', () => {
      if (!pendingPlayback || pendingPlayback.source !== video.currentSrc) return;
      const { time, resume } = pendingPlayback;
      if (time > 0) video.currentTime = Math.min(time, Math.max(0, video.duration - 0.1));
      pendingPlayback = undefined;
      if (resume) video.play().catch(() => {});
    });
    video.addEventListener('error', () => { playerStatus.textContent = 'Falha ao carregar o vídeo. Tente outra versão ou baixe o MP4.'; });
    if (initialVariant !== current) configure(initialVariant, false);
    else updateFileSupport();

    fileShare.addEventListener('click', async () => {
      if (preparedFile) {
        try { await navigator.share({ files: [preparedFile], title: state.title }); }
        catch (error) { if (error.name !== 'AbortError') sharing.status.textContent = 'Abra o download para compartilhar o MP4.'; }
        return;
      }

      const job = new AbortController();
      pending = job;
      const selection = current;
      fileShare.disabled = true;
      sharing.status.textContent = 'Preparando o MP4 leve…';
      try {
        const response = await fetch(selection.play, { signal: job.signal });
        if (!response.ok || !response.headers.get('content-type')?.includes('video/mp4')) throw new Error('MP4 indisponível');
        const declared = Number(response.headers.get('content-length'));
        if (declared > 64_000_000 || (declared && declared !== selection.lightBytes)) throw new Error('Tamanho inesperado');
        const blob = await response.blob();
        if (blob.size !== selection.lightBytes || blob.size > 64_000_000) throw new Error('Tamanho inesperado');
        if (pending !== job) return;
        const file = new File([blob], selection.lightFile, { type: 'video/mp4' });
        if (!navigator.canShare({ files: [file] })) throw new Error('Formato não aceito pelo dispositivo');
        preparedFile = file;
        fileLabel.textContent = 'Enviar MP4 agora';
        sharing.status.textContent = 'MP4 pronto. Toque em Enviar MP4 agora.';
      } catch (error) {
        if (pending === job && error.name !== 'AbortError') sharing.status.textContent = 'Use a versão Leve para baixar e compartilhar o MP4.';
      } finally {
        if (pending === job) {
          pending = undefined;
          fileShare.disabled = false;
        }
      }
    });
  }
})();
