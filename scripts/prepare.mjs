import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { copyFile, mkdir, readFile, readdir, stat, unlink, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { captions, formats, qualities, socialImage, variants, videoFile, videoId } from '../media-contract.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const workspace = path.dirname(root.replace(/[\\/]$/, ''));
const staging = path.resolve(process.env.SITE_MEDIA_STAGING || path.join(workspace, '03_SITE_MIDIA'));
const assets = path.join(root, 'assets');
const preview = process.argv.includes('--preview');
const videosOnly = process.argv.includes('--videos-only');
if (videosOnly && preview) throw new Error('--videos-only requer catálogo definitivo.');
const photoDir = path.resolve(process.env.PHOTO_SOURCE_DIR || path.join(workspace, '01_FOTOS/selecao'));
const videoDir = path.resolve(process.env.MEDIA_SOURCE_DIR || path.join(workspace, '02_VIDEO/05_exports/midia'));
const legendDir = path.resolve(process.env.CAPTION_SOURCE_DIR || path.join(workspace, '02_VIDEO/05_exports/Legendas'));
const editorialPath = process.env.VIDEO_EDITORIAL || path.join(workspace, '02_VIDEO/00_editorial/catalogo.json');
const timelineDir = videosOnly && process.env.VIDEO_TIMELINE_DIR;
const outDir = path.join(staging, 'preparo');
const frameDir = path.join(outDir, preview ? 'quadros-previa' : 'quadros');
const photoCatalog = process.env.PHOTO_CATALOG || path.join(photoDir, 'catalogo.json');
const read = async source => JSON.parse((await readFile(source, 'utf8')).replace(/^\uFEFF/, ''));
const write = (target, value) => writeFile(target, JSON.stringify(value, null, 2) + '\n');
const exists = async file => Boolean(await stat(file).catch(() => null));
const uploads = [];

function cleanText(value, field, max = 440) {
  const text = String(value ?? '').trim().replace(/\s+/g, ' ');
  if (!text || text.length > max || /(?:https?:\/\/|[a-z]:[\\/]|\b[\w.-]+@[\w.-]+\.[a-z]{2,})/i.test(text)) {
    throw new Error(`Texto inválido no campo público ${field}`);
  }
  return text;
}

function safeName(value, suffix) {
  const name = String(value);
  if (!/^[a-zA-Z0-9][\w.-]+$/.test(name) || !suffix.test(name)) throw new Error(`Nome inesperado: ${name}`);
  return name;
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { windowsHide: true });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', reject);
    child.on('close', code => code === 0 ? resolve(stdout) : reject(new Error(`${command} (${code}): ${stderr}`)));
  });
}

async function digest(file) {
  const hash = createHash('sha256');
  for await (const bytes of createReadStream(file)) hash.update(bytes);
  return hash.digest('hex');
}

async function upload(file, name = path.basename(file), verifiedHash) {
  const bytes = (await stat(file)).size;
  if (bytes < 50 || bytes >= 2_000_000_000) throw new Error(`Tamanho inadequado para a release: ${name} (${bytes} bytes)`);
  const entry = { file: name, bytes };
  if (!preview || name.endsWith('.mp4')) entry.sha256 = verifiedHash || await digest(file);
  if (!preview) {
    if (uploads.some(asset => asset.file === name)) throw new Error(`Arquivo repetido na release: ${name}`);
    uploads.push({ ...entry, local: file });
  }
  return entry;
}

function timeOfCaption(text, duration) {
  const cues = Array.from(text.matchAll(/(\d{2}):(\d{2}):(\d{2}\.\d{3})\s+-->\s+(\d{2}):(\d{2}):(\d{2}\.\d{3})/g), match => {
    const at = index => Number(match[index]) * 3600 + Number(match[index + 1]) * 60 + Number(match[index + 2]);
    return (at(1) + at(4)) / 2;
  });
  return cues.find(time => time >= 5 && time <= duration - 3) || Math.max(0, Math.min(duration - 0.2, duration * .34));
}

function checkCaptionDuration(text, id, duration) {
  const ends = [...text.matchAll(/-->\s+(\d{2}):(\d{2}):(\d{2}[.,]\d{3})/g)].map(([, hours, minutes, seconds]) =>
    Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds.replace(',', '.')));
  if (!ends.length || Math.max(...ends) > duration + .12) {
    throw new Error(`A legenda ${id} não confere com os ${duration}s do vídeo revisado.`);
  }
}

async function frame(source, target, seconds) {
  if (await exists(target) && (await stat(target)).mtimeMs >= (await stat(source)).mtimeMs) return;
  await run(process.env.FFMPEG_EXE || 'ffmpeg', ['-nostdin', '-v', 'error', '-y', '-threads', '2', '-ss', String(seconds), '-i', source,
    '-frames:v', '1', '-vf', 'scale=1280:1280:force_original_aspect_ratio=decrease:force_divisible_by=2', '-q:v', '3', '-threads', '1', target]);
}

async function index(directory) {
  return new Map((await readdir(directory).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  })).filter(file => /\.(?:jpe?g|webp)$/i.test(file)).map(file => [path.parse(file).name.toLowerCase(), path.join(directory, file)]));
}

await mkdir(frameDir, { recursive: true });
await mkdir(path.join(assets, 'legendas'), { recursive: true });
const plan = { photos: [], posters: [], cards: [] };
const site = await read(path.join(root, 'site.json'));
const previous = videosOnly ? await read(path.join(root, 'catalogo.json')) : undefined;
if (videosOnly && (previous.preview || !site.videoReleaseTag || site.videoReleaseTag === site.releaseTag)) {
  throw new Error('Defina uma edição de vídeo separada sobre o catálogo público de fotos.');
}
const bold = process.env.OG_FONT_BOLD || path.join(process.env.WINDIR || 'C:/Windows', 'Fonts/arialbd.ttf');
const regular = process.env.OG_FONT_REGULAR || path.join(process.env.WINDIR || 'C:/Windows', 'Fonts/arial.ttf');
plan.fonts = { bold, regular };

async function preparePhotos() {
  const photoSource = await read(photoCatalog);
  const photoRows = photoSource.fotos || photoSource.photos;
  if (!Array.isArray(photoRows) || !photoRows.length) throw new Error('O catálogo de foto não contém registros');
  const highIndex = await index(path.join(photoDir, 'galeria_alta'));
  const webIndex = await index(path.join(photoDir, 'galeria_web'));
  const socialIndex = await index(path.join(photoDir, 'social_4x5_1080x1350'));
  const photos = [];
  for (const entry of photoRows) {
    const id = safeName(String(entry.id).toLowerCase(), /^[a-z0-9-]+$/);
    const name = safeName(entry.arquivo || entry.file || `${id}.jpg`, /\.(?:jpe?g|webp)$/i);
    const key = path.parse(name).name.toLowerCase();
    const original = highIndex.get(key);
    const source = webIndex.get(key) || original;
    if (!source || !original) throw new Error(`Falta a fotografia ${name} em galeria_alta`);
    const title = cleanText(entry.titulo || entry.title, `${id}.titulo`, 140);
    const category = cleanText(entry.categoria || entry.category, `${id}.categoria`, 70);
    const alt = cleanText(entry.alt || entry.descricao || title, `${id}.alt`, 220);
    const item = { id, title, category, alt, featured: Boolean(entry.destaque ?? entry.featured), download: await upload(original) };
    if (entry.social || socialIndex.has(key)) {
      const social = socialIndex.get(key);
      if (!social) throw new Error(`Corte social não encontrado: ${name}`);
      item.social = await upload(social, `${id}-social-4x5.jpg`);
      await copyFile(social, path.join(outDir, item.social.file));
      if (!preview) uploads.at(-1).local = path.join(outDir, item.social.file);
    }
    if (photos.some(photo => photo.id === id)) throw new Error(`ID de fotografia repetido: ${id}`);
    photos.push(item);
    plan.photos.push({ id, source });
  }

  const coverId = String(process.env.HERO_PHOTO_ID || photoSource.capa || photoSource.cover || site.heroPhotoId).toLowerCase();
  const cover = photos.find(photo => photo.id === coverId);
  if (!cover) throw new Error(`A foto de capa ${coverId} não existe no catálogo`);
  plan.cover = { source: highIndex.get(path.parse(cover.download.file).name.toLowerCase()) };
  plan.cards.push({ image: plan.cover.source, title: '3 anos do CIAP', chip: 'O segundo dia em vídeos e fotos', file: 'capa.jpg', color: 0, hero: true });
  for (const [index, photo] of photos.entries()) {
    plan.cards.push({ image: plan.photos[index].source, title: photo.title, chip: photo.category, file: `foto-${photo.id}.jpg`, color: index % 6 });
  }

  const zipKinds = [
    ['fotos-dia-2-alta.zip', 'Galeria completa em alta', photos.length],
    ['destaques-dia-2-alta.zip', 'Destaques em alta', photos.filter(photo => photo.featured).length],
    ['fotos-dia-2-social.zip', 'Cortes para redes · 4:5', photos.filter(photo => photo.social).length],
  ];
  const zips = [];
  for (const [file, label, count] of zipKinds) {
    const source = path.join(photoDir, file);
    if (!preview || await exists(source)) zips.push({ label, count, ...await upload(source) });
  }
  const album = photoSource.album && /^https:\/\/photos\.app\.goo\.gl\/[A-Za-z0-9]+\/?$/.test(photoSource.album) ? photoSource.album : undefined;
  const coverCredit = cleanText(photoSource.credito || 'Yan Diamantino', 'credito', 100);
  return { cover: { id: cover.id, title: cover.title, alt: cover.alt, credit: coverCredit }, photos, zips, album };
}

const photoSection = videosOnly
  ? { cover: previous.cover, photos: previous.photos, zips: previous.zips, album: previous.album }
  : await preparePhotos();
const { photos } = photoSection;

const editorial = await read(editorialPath);
const rows = editorial.videos;
if (!Array.isArray(rows) || (!preview && rows.length !== 12) || !rows.length) throw new Error('O catálogo editorial precisa dos 12 vídeos');
const videos = [];
const subtitleEdits = [];
for (const [index, row] of rows.entries()) {
  const id = videoId(row.id);
  const title = cleanText(row.titulo || row.title, `${id}.titulo`, 140);
  const slug = id;
  const category = cleanText(row.categoria || row.category, `${id}.categoria`, 70);
  const description = cleanText(row.descricao || row.description, `${id}.descricao`);
  const editorialDuration = Number(row.duracao || row.duration);
  const video = { id, slug, title, category, description, duration: videosOnly ? null : editorialDuration, variants: {} };
  const original = previous?.videos.find(item => item.id === id);
  if (original?.posterRevision) video.posterRevision = original.posterRevision;
  if (original?.credit) video.credit = original.credit;
  const timeline = timelineDir ? await read(path.join(timelineDir, `${id}.json`)).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  }) : null;
  if (timeline && (!Number.isInteger(timeline.n) || timeline.n < 1 || timeline.id !== id)) {
    throw new Error(`Número de quadros ou ID inválido para a montagem de ${id}`);
  }
  const expectedDuration = timeline ? timeline.n * 1001 / 24000 : editorialDuration;
  const vtt = path.join(legendDir, `${id}.vtt`);
  const vttText = await readFile(vtt, 'utf8');
  if (!/^\uFEFF?WEBVTT\b|^WEBVTT\b/.test(vttText) || !vttText.includes('-->')) throw new Error(`WebVTT inválido: ${id}`);
  if (!videosOnly && (!Number.isFinite(video.duration) || video.duration <= 0)) throw new Error(`Duração inválida: ${id}`);
  const srtFile = path.join(legendDir, `${id}.srt`);
  const srtText = await readFile(srtFile, 'utf8');
  if (!srtText.includes('-->')) throw new Error(`SRT inválido: ${id}`);
  const at = videosOnly ? null : timeOfCaption(vttText, video.duration);
  const sidecars = new Map();
  if (!preview) {
    for (const format of Object.keys(formats)) {
      const marker = await read(path.join(videoDir, `${id}-${format}.json`));
      const expected = new Set(variants.filter(variant => variant.format === format).map(variant => videoFile(id, variant)));
      if (marker.id !== id || marker.formato !== format || marker.arquivos?.length !== expected.size ||
          !marker.arquivos.every(record => expected.delete(record.nome))) {
        throw new Error(`Marcador de vídeo inválido: ${id}-${format}`);
      }
      for (const record of marker.arquivos) sidecars.set(record.nome, record);
    }
  }
  for (const variant of variants) {
    const { format, caption, quality } = variant;
    const file = videoFile(id, variant);
    const source = path.join(videoDir, file);
    const [width, height] = format === '16x9' ? (quality === 'hd' ? [1920, 1080] : [1280, 720]) : (quality === 'hd' ? [1080, 1920] : [720, 1280]);
    const probe = JSON.parse(await run(process.env.FFPROBE_EXE || 'ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_name,codec_type,width,height,duration,nb_frames:format=duration', '-of', 'json', source]));
    const stream = probe.streams.find(item => item.codec_type === 'video');
    const duration = Number(stream?.duration) || Number(probe.format.duration);
    if (!Number.isFinite(duration) || duration <= 0) throw new Error(`Duração inválida em ${file}`);
    if (video.duration === null) video.duration = Number(duration.toFixed(3));
    const tolerance = videosOnly ? .12 : .7;
    if (timelineDir && (!Number.isFinite(expectedDuration) || Math.abs(duration - expectedDuration) > tolerance ||
        (timeline && timeline.n !== Number(stream?.nb_frames)))) {
      throw new Error(`A duração ou o número de quadros diverge da montagem aprovada: ${file} (${duration}s)`);
    }
    if (stream?.codec_name !== 'h264' || stream.width !== width || stream.height !== height || !probe.streams.some(item => item.codec_name === 'aac') || Math.abs(duration - video.duration) > tolerance) {
      throw new Error(`A mídia diverge do catálogo ou do padrão H.264/AAC: ${file} (${stream?.width}x${stream?.height}, ${probe.format.duration}s)`);
    }
    const marker = sidecars.get(file);
    if (!preview && (!marker || !/^[a-f0-9]{64}$/.test(marker.sha256))) throw new Error(`Sem hash de exportação para ${file}`);
    const asset = await upload(source, file, videosOnly ? undefined : marker?.sha256);
    if (marker && (marker.bytes !== asset.bytes || marker.sha256 !== asset.sha256)) {
      throw new Error(`O tamanho ou SHA-256 diverge do marcador de exportação: ${file}`);
    }
    if (quality === 'leve' && asset.bytes > 64_000_000) throw new Error(`Versão leve acima de 64 MB: ${file}`);
    video.variants[file] = { ...asset, width, height };
    if (videosOnly) continue;
    const target = path.join(frameDir, file.replace(/\.mp4$/, '.jpg'));
    await frame(source, target, at);
    if (quality === 'leve') plan.posters.push({ source: target, file: `${id}-${format}-${caption}.webp` });
    plan.cards.push({ image: target, title, chip: `${formats[format].label} · ${captions[caption].label.toLowerCase()} · ${qualities[quality].label}`, format, file: path.basename(socialImage(id, variant)), color: index % 6 });
  }
  if (!videosOnly) {
    const defaultCard = plan.cards.find(card => card.file === `${id}-16x9-leve-com-legendas.jpg`);
    plan.cards.push({ ...defaultCard, chip: category, file: `${id}.jpg` });
  }
  if (videosOnly) {
    checkCaptionDuration(vttText, `${id}.vtt`, video.duration);
    checkCaptionDuration(srtText, `${id}.srt`, video.duration);
    await upload(vtt);
    await upload(srtFile);
  }
  subtitleEdits.push([`${id}.vtt`, vttText], [`${id}.srt`, srtText]);
  videos.push(video);
  console.log(`Vídeo ${id} · 8 arquivos conferidos · ${video.duration}s`);
}
if (new Set(videos.map(video => video.id)).size !== videos.length) throw new Error('Os IDs de vídeo devem ser únicos');
if (videosOnly && uploads.length !== 120) throw new Error('A edição deve contar 96 MP4s e 24 legendas.');
for (const [name, text] of subtitleEdits) {
  await writeFile(path.join(assets, 'legendas', name), `${text.trimEnd()}\n`);
}

if (!videosOnly) {
  await write(path.join(outDir, 'plano-imagens.json'), plan);
  await run(process.env.PYTHON_EXE || 'python', [path.join(root, 'scripts/make_images.py'), path.join(outDir, 'plano-imagens.json'), assets]);
  const dimensions = await read(path.join(assets, '.dimensions.json'));
  for (const photo of photos) [photo.width, photo.height] = dimensions[photo.id];
  const derived = {
    galeria: photos.map(photo => `${photo.id}.webp`),
    miniaturas: photos.map(photo => `${photo.id}.webp`),
    filmes: plan.posters.map(poster => poster.file),
    social: plan.cards.map(card => card.file),
    legendas: videos.flatMap(video => [`${video.id}.vtt`, `${video.id}.srt`]),
  };
  for (const [directory, filenames] of Object.entries(derived)) {
    const output = path.join(assets, directory);
    const keep = new Set(filenames);
    for (const name of await readdir(output)) {
      if (/^(?:v\d+|d2-|foto-)[a-zA-Z0-9-]*\.(?:webp|jpe?g|vtt|srt)$/.test(name) && !keep.has(name)) await unlink(path.join(output, name));
    }
  }
}
await write(path.join(root, 'catalogo.json'), { preview, ...photoSection, videos });
if (!preview) {
  const inventory = videosOnly ? `release-assets-${site.videoReleaseTag}.json` : 'release-assets.json';
  await write(path.join(staging, inventory), uploads);
}
console.log(`${videos.length} vídeos, ${photos.length} fotos, ${plan.cards.length} imagens Open Graph e ${uploads.length} arquivos de release.`);
