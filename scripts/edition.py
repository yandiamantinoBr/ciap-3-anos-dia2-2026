"""Upload reviewed files to the draft and verify GitHub's SHA-256 inventory."""

import argparse
import concurrent.futures
import hashlib
import json
import re
import subprocess
import time
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
WORKSPACE = ROOT.parent
SITE = json.loads((ROOT / 'site.json').read_text(encoding='utf-8'))
REPO = SITE['repository'].removeprefix('https://github.com/')
TAG = SITE['releaseTag']
STAGING = WORKSPACE / '03_SITE_MIDIA' / 'preparo'
ZIPS = ('fotos-dia-2-alta.zip', 'destaques-dia-2-alta.zip', 'fotos-dia-2-social.zip')


def gh(*arguments):
    result = subprocess.run(['gh', *arguments], text=True, encoding='utf-8', capture_output=True)
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip())
    return result.stdout


def sha(file):
    with file.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def entry(file, expected=None):
    size = file.stat().st_size
    if not 50 < size < 2_000_000_000:
        raise ValueError(f'Tamanho de arquivo inválido: {file.name}')
    if expected is not None and size != expected['bytes']:
        raise ValueError(f'O tamanho diverge do catálogo: {file.name}')
    digest = expected['sha256'] if expected is not None else sha(file)
    if not re.fullmatch(r'[a-f0-9]{64}', digest):
        raise ValueError(f'SHA-256 inválido no catálogo: {file.name}')
    return {'file': file.name, 'local': str(file), 'bytes': size, 'sha256': digest}


def photos(include_zips, only_zips):
    directory = WORKSPACE / '01_FOTOS' / 'selecao'
    if only_zips:
        return [entry(directory / name) for name in ZIPS]
    catalog = json.loads((directory / 'catalogo.json').read_text(encoding='utf-8-sig'))
    STAGING.mkdir(exist_ok=True, parents=True)
    result = []
    for photo in catalog['fotos']:
        name, key = photo['arquivo'], photo['id']
        if not re.fullmatch(r'[\w-]+\.jpg', name) or not re.fullmatch(r'd2-\d+', key):
            raise ValueError(f'Nome de fotografia inválido: {name}')
        result.append(entry(directory / 'galeria_alta' / name))
        if photo.get('social'):
            social = directory / 'social_4x5_1080x1350' / name
            destination = STAGING / f'{key}-social-4x5.jpg'
            destination.write_bytes(social.read_bytes())
            result.append(entry(destination))
    if include_zips:
        result.extend(entry(directory / name) for name in ZIPS)
    return result


def videos(skip):
    directory = WORKSPACE / '02_VIDEO' / '05_exports' / 'midia'
    result = []
    for marker in sorted(directory.glob('v[01][0-9]-*x*.json')):
        if marker.stem.split('-', 1)[0] in skip:
            continue
        group = json.loads(marker.read_text(encoding='utf-8-sig'))
        if 'arquivos' not in group or len(group['arquivos']) != 4:
            raise ValueError(f'Marcador de renderização inválido: {marker.name}')
        for file in group['arquivos']:
            name = file['nome']
            if not re.fullmatch(r'v(?:0[1-9]|1[0-2])-(?:16x9|9x16)-(?:leve|hd)-(?:com|sem)-legendas\.mp4', name):
                raise ValueError(f'Nome de MP4 inválido: {name}')
            result.append(entry(directory / name, file))
    return result


def get_release():
    releases = json.loads(gh('api', '--paginate', '--slurp', f'repos/{REPO}/releases?per_page=100'))
    return next(release for page in releases for release in page if release['tag_name'] == TAG)


def get_assets(release):
    pages = json.loads(gh('api', '--paginate', '--slurp', f'repos/{REPO}/releases/{release["id"]}/assets?per_page=100'))
    return {asset['name']: asset for page in pages for asset in page}


def matches(remote, local):
    return (remote.get('state') == 'uploaded' and remote.get('size') == local['bytes']
            and remote.get('digest') == f'sha256:{local["sha256"]}')


def upload(batch):
    for item in batch:
        if item['file'].endswith('.mp4') and sha(Path(item['local'])) != item['sha256']:
            raise ValueError(f'O SHA-256 diverge do marcador por orientação: {item["file"]}')
    for attempt in range(3):
        try:
            gh('release', 'upload', TAG, '--repo', REPO, '--clobber', *(asset['local'] for asset in batch))
            print('Enviados ' + ' '.join(asset['file'] for asset in batch), flush=True)
            return
        except RuntimeError:
            if attempt == 2:
                raise
            time.sleep(1 + attempt * 2)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['photos', 'videos', 'verify'])
    zip_options = parser.add_mutually_exclusive_group()
    zip_options.add_argument('--without-zips', action='store_true')
    zip_options.add_argument('--only-zips', action='store_true')
    parser.add_argument('--skip-video', action='append', default=[])
    args = parser.parse_args()
    release = get_release()
    remote = get_assets(release)
    if args.mode == 'verify':
        source = WORKSPACE / '03_SITE_MIDIA' / 'release-assets.json'
        local = json.loads(source.read_text(encoding='utf-8'))
        expected = {item['file']: item for item in local}
        missing = sorted(set(expected) - set(remote))
        extra = sorted(set(remote) - set(expected))
        different = [key for key in set(remote) & set(expected) if not matches(remote[key], expected[key])]
        if missing or extra or different:
            raise RuntimeError(f'Faltando: {missing}; excedentes: {extra}; SHA-256 ou tamanho divergente: {different}')
        print(f'{len(local)} arquivos verificados por SHA-256 no GitHub.')
        return

    if not release['draft']:
        raise RuntimeError('O envio desta automação exige release em rascunho.')
    local = photos(not args.without_zips, args.only_zips) if args.mode == 'photos' else videos(set(args.skip_video))
    pending = [item for item in local if not matches(remote.get(item['file'], {}), item)]
    if pending:
        batches = [pending[index:index + 4] for index in range(0, len(pending), 4)]
        with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(upload, batches))
        remote = get_assets(release)
    failed = [item['file'] for item in local if not matches(remote.get(item['file'], {}), item)]
    if failed:
        raise RuntimeError(f'Falha na verificação remota de {failed}')
    print(f'{len(local)} arquivos verificados por SHA-256. {len(pending)} envios nesta rodada.')


if __name__ == '__main__':
    main()
