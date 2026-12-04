"""Publish a reviewed set of clean video stills and rebuild their social cards."""

import argparse
import hashlib
import json
import os
import shutil
import tempfile
from pathlib import Path

from PIL import Image

from make_images import social_card


ROOT = Path(__file__).resolve().parents[1]
FORMATS = {'16x9': ('Horizontal', (1280, 720)), '9x16': ('Vertical', (720, 1280))}
CAPTIONS = {'com-legendas': 'com legendas', 'sem-legendas': 'sem legendas'}
QUALITIES = {'hd': 'Full HD', 'leve': 'Leve'}


def still(source, id, size):
    path = source / f'{id}.webp'
    with Image.open(path) as image:
        if image.format != 'WEBP' or image.size != size or image.getexif() or 'xmp' in image.info:
            raise ValueError(f'Pôster inválido: {path.name}, esperado WebP de {size[0]}×{size[1]} sem EXIF ou XMP.')
        image.load()
    return path


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('source', type=Path)
    parser.add_argument('--video', action='append', default=[])
    args = parser.parse_args()
    catalog_path = ROOT / 'catalogo.json'
    catalog = json.loads(catalog_path.read_text(encoding='utf-8'))
    if catalog['preview'] or len(catalog['videos']) != 12:
        raise ValueError('Use o catálogo definitivo dos 12 vídeos.')

    fonts = Path(os.environ.get('WINDIR', 'C:/Windows')) / 'Fonts'
    bold = os.environ.get('OG_FONT_BOLD', str(fonts / 'arialbd.ttf'))
    regular = os.environ.get('OG_FONT_REGULAR', str(fonts / 'arial.ttf'))
    requested = set(args.video)
    videos = [(index, video) for index, video in enumerate(catalog['videos'])
              if not requested or video['id'] in requested]
    unknown = requested - {video['id'] for _, video in videos}
    if unknown:
        parser.error(f'Vídeos desconhecidos: {", ".join(sorted(unknown))}.')
    posters = {}
    for _, video in videos:
        for format, (_, size) in FORMATS.items():
            for caption in CAPTIONS:
                key = f'{video["id"]}-{format}-{caption}'
                posters[key] = still(args.source, key, size)

    with tempfile.TemporaryDirectory(prefix='CIAP-posters-') as staging:
        draft = Path(staging)
        for index, video in videos:
            identifier = video['id']
            revision = hashlib.sha256(f'{video["title"]}\x00{video["category"]}'.encode('utf-8'))
            for format, (label, _) in FORMATS.items():
                for caption, caption_label in CAPTIONS.items():
                    image = posters[f'{identifier}-{format}-{caption}']
                    revision.update(image.read_bytes())
                    for quality, quality_label in QUALITIES.items():
                        card = {'image': image, 'title': video['title'], 'format': format,
                                'chip': f'{label} · {caption_label} · {quality_label}', 'color': index % 6}
                        social_card(card, draft / f'{identifier}-{format}-{quality}-{caption}.jpg', bold, regular)
            primary = posters[f'{identifier}-16x9-sem-legendas']
            social_card({'image': primary, 'title': video['title'], 'format': '16x9',
                         'chip': video['category'], 'color': index % 6}, draft / f'{identifier}.jpg', bold, regular)
            video['posterRevision'] = revision.hexdigest()[:12]

        for source in posters.values():
            shutil.copyfile(source, ROOT / 'assets' / 'filmes' / source.name)
        for source in draft.glob('*.jpg'):
            shutil.copyfile(source, ROOT / 'assets' / 'social' / source.name)
    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(posters)} WebP revisados e {len(videos) * 9} cartões dos vídeos atualizados.')


if __name__ == '__main__':
    main()
