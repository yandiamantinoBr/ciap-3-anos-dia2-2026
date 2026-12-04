import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream } from 'node:fs';
import { cp, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';
import { captions, formats, variants, videoRoute } from './media-contract.mjs';
import { home, notFound, photograph, photoRoute, videoPage } from './templates.mjs';

const root = fileURLToPath(new URL('./', import.meta.url));
const dist = path.resolve(process.env.BUILD_OUTPUT_DIR || path.join(root, 'dist'));
const preview = process.argv.includes('--preview');
const read = async file => JSON.parse(await readFile(path.join(root, file), 'utf8'));
const site = await read('site.json');
const catalog = await read('catalogo.json');
if (catalog.preview !== preview) throw new Error('Use o catálogo final para publicar e --preview apenas para a visualização local');
const media = catalog.videos.flatMap(video => Object.values(video.variants)).filter(asset => asset.file.includes('-leve-'));
if (!preview && (catalog.videos.length !== 12 || media.length !== 48 || catalog.photos.length < 15 || catalog.zips.length !== 3)) throw new Error('Catálogo final incompleto');
if (new Set(media.map(asset => asset.file)).size !== media.length) throw new Error('Arquivos de reprodução repetidos');

const outMedia = path.join(dist, 'media');
const outAssets = path.join(dist, 'assets');
await mkdir(outMedia, { recursive: true });
await cp(path.join(root, 'assets'), outAssets, {
  recursive: true,
  preserveTimestamps: true,
  async filter(source, target) {
    if (['.dimensions.json', 'desktop.ini', 'thumbs.db', '.ds_store'].includes(path.basename(source).toLowerCase())) return false;
    const existing = await stat(target).catch(() => null);
    if (!existing?.isFile()) return true;
    const input = await stat(source);
    return input.size !== existing.size || Math.abs(input.mtimeMs - existing.mtimeMs) > 1;
  },
});
for (const filename of ['app.css', 'app.js']) await cp(path.join(root, filename), path.join(dist, filename));

async function checksum(filename) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(filename)) hash.update(chunk);
  return hash.digest('hex');
}

async function valid(filename, asset) {
  return (await stat(filename).catch(() => null))?.size === asset.bytes && (await checksum(filename)) === asset.sha256;
}

async function sync(asset) {
  if (!/^v(?:0[1-9]|1[0-2])-(?:16x9|9x16)-leve-(?:com|sem)-legendas\.mp4$/.test(asset.file) || !/^[a-f0-9]{64}$/.test(asset.sha256)) throw new Error(`Mídia inválida: ${asset.file}`);
  const target = path.join(outMedia, asset.file);
  if (await valid(target, asset)) return;
  const temp = `${target}.part`;
  const local = process.env.MEDIA_SOURCE_DIR;
  for (let attempt = 1; attempt <= (local ? 1 : 4); attempt++) {
    try {
      if (local) await cp(path.join(local, asset.file), temp);
      else {
        const url = `${site.repository}/releases/download/${site.releaseTag}/${asset.file}`;
        const response = await fetch(url, { signal: AbortSignal.timeout(150_000), headers: { 'User-Agent': 'CIAP-Dia2-Galeria-Build' } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        await pipeline(Readable.fromWeb(response.body), createWriteStream(temp));
      }
      if (!(await valid(temp, asset))) throw new Error('Falha de integridade SHA-256');
      await rename(temp, target);
      return;
    } catch (error) {
      await rm(temp, { force: true });
      if (attempt === (local ? 1 : 4)) throw new Error(`${asset.file}: ${error.message}`);
      await new Promise(resolve => setTimeout(resolve, 850 * attempt));
    }
  }
}

let mediaIndex = 0;
const concurrency = process.env.MEDIA_SOURCE_DIR ? 3 : 5;
await Promise.all(Array.from({ length: concurrency }, async () => {
  while (mediaIndex < media.length) await sync(media[mediaIndex++]);
}));

const routes = new Set();
async function emit(route, body) {
  if (!/^\/(?:[a-z0-9/-]*\/)?$|^\/404\.html$/.test(route) || routes.has(route)) throw new Error(`Rota inválida ou repetida: ${route}`);
  if (/(?:drive\.google\.com|\/My Drive\/|C:\\Users\\|file:\/\/\/)/i.test(body)) throw new Error(`Campo privado na rota ${route}`);
  routes.add(route);
  const file = path.join(dist, route, ...(route.endsWith('/') ? ['index.html'] : []));
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
}

const pendingPages = [['/', home(site, catalog)]];
for (const video of catalog.videos) {
  pendingPages.push([videoRoute(video), videoPage(site, catalog, video)]);
  for (const variant of variants) pendingPages.push([videoRoute(video, variant), videoPage(site, catalog, video, variant)]);
  for (const [format, formatData] of Object.entries(formats)) {
    for (const caption of Object.keys(captions)) {
      pendingPages.push([`${videoRoute(video)}${formatData.path}/${caption}/`, videoPage(site, catalog, video, { format, caption, quality: 'leve' })]);
    }
  }
}
for (const photo of catalog.photos) pendingPages.push([photoRoute(photo), photograph(site, catalog, photo)]);
pendingPages.push(['/404.html', notFound(site)]);
for (let index = 0; index < pendingPages.length; index += 8) {
  await Promise.all(pendingPages.slice(index, index + 8).map(([route, body]) => emit(route, body)));
}

for (const dir of ['fotos', 'videos']) {
  const directory = path.join(dist, dir);
  const files = await readdir(directory, { recursive: true });
  for (const file of files) {
    if (path.basename(file) !== 'index.html') continue;
    const route = `/${dir}/${path.dirname(file).split(path.sep).join('/')}/`;
    if (!routes.has(route)) await rm(path.join(directory, file), { force: true });
  }
}
for (const dir of ['galeria', 'miniaturas', 'social', 'legendas', 'filmes']) {
  const target = path.join(outAssets, dir);
  const source = path.join(root, 'assets', dir);
  const keep = new Set(await readdir(source));
  for (const file of await readdir(target)) {
    if (!keep.has(file) && /\.(?:jpe?g|webp|srt|vtt)$/i.test(file)) await rm(path.join(target, file), { force: true });
  }
}

const indexable = [...routes].filter(route => route === '/' || /^\/(?:videos|fotos)\/[a-z0-9-]+\/$/.test(route));
await writeFile(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable.map(route => `<url><loc>${site.origin}${route}</loc></url>`).join('')}</urlset>`);
await writeFile(path.join(dist, 'robots.txt'), `${preview ? 'User-agent: *\nDisallow: /' : `User-agent: *\nAllow: /\nSitemap: ${site.origin}/sitemap.xml`}\n`);
console.log(`${routes.size} rotas HTML · ${media.length} MP4s leves integrados · modo ${preview ? 'prévia' : 'final'}`);
