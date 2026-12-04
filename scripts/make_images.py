"""Make the event's web photographs and Open Graph images."""

import argparse
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps


BLANC = '#f7f4ea'
BLUE = '#aebdff'
DARK = '#151a28'
COLORS = ['#243db7', '#283b8d', '#72453d', '#3e4f45', '#4a3d75', '#484140']


def save_web(source, target, size, quality=83):
    source = Path(source)
    if target.is_file() and target.stat().st_mtime_ns >= source.stat().st_mtime_ns:
        with Image.open(target) as existing:
            return list(existing.size)
    with Image.open(source) as opened:
        img = ImageOps.exif_transpose(opened).convert('RGB')
        img.thumbnail(size, Image.Resampling.LANCZOS)
        img.save(target, 'WEBP', quality=quality, method=6)
        return [img.width, img.height]


def draw_wrapped(draw, text, pos, width, max_rows, color, max_size, bold_font):
    for size in range(max_size, 15, -2):
        font = ImageFont.truetype(bold_font, size)
        lines = ['']
        for word in text.split():
            candidate = f'{lines[-1]} {word}'.strip()
            if lines[-1] and draw.textlength(candidate, font=font) > width:
                lines.append(word)
            else:
                lines[-1] = candidate
        if len(lines) <= max_rows and all(draw.textlength(line, font=font) <= width for line in lines):
            break
    for index, line in enumerate(lines):
        draw.text((pos[0], pos[1] + index * (size + 4)), line, font=font, fill=color, anchor='lt')


def social_card(card, target, bold, regular):
    canvas = Image.new('RGB', (1200, 630), DARK)
    with Image.open(card['image']) as read:
        photo = ImageOps.exif_transpose(read).convert('RGB')
    if card.get('hero'):
        canvas.paste(ImageOps.fit(photo, (1200, 470), method=Image.Resampling.LANCZOS), (0, 160))
        draw = ImageDraw.Draw(canvas)
        draw.rectangle((0, 0, 1199, 159), fill=COLORS[0])
        draw.text((47, 37), card['title'], font=ImageFont.truetype(bold, 72), fill=BLANC, anchor='lt')
        draw.text((759, 53), 'III Encontro Nacional · Dia 2', font=ImageFont.truetype(bold, 26), fill=BLANC)
        draw.text((759, 89), '2 de dezembro de 2026 · Goiânia', font=ImageFont.truetype(regular, 22), fill=BLANC)
        canvas.save(target, 'JPEG', quality=86, optimize=True)
        return
    # Preserve footage in its native orientation on video cards.
    if card.get('format') == '9x16':
        faded = ImageOps.fit(photo, (670, 630), method=Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(24))
        faded = Image.blend(faded, Image.new('RGB', faded.size, DARK), 0.68)
        canvas.paste(faded, (530, 0))
        contained = ImageOps.contain(photo, (647, 630), method=Image.Resampling.LANCZOS)
        canvas.paste(contained, (865 - contained.width // 2, (630 - contained.height) // 2))
    elif card.get('format') == '16x9':
        faded = ImageOps.fit(photo, (670, 630), method=Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(24))
        faded = Image.blend(faded, Image.new('RGB', faded.size, DARK), 0.66)
        canvas.paste(faded, (530, 0))
        contained = ImageOps.contain(photo, (670, 630), method=Image.Resampling.LANCZOS)
        canvas.paste(contained, (530, (630 - contained.height) // 2))
    else:
        canvas.paste(ImageOps.fit(photo, (670, 630), method=Image.Resampling.LANCZOS, centering=(0.5, 0.45)), (530, 0))
    draw = ImageDraw.Draw(canvas)
    accent = COLORS[card.get('color', 0) % len(COLORS)]
    draw.rectangle((0, 0, 529, 629), fill=accent)
    draw.text((53, 57), 'III ENCONTRO NACIONAL', font=ImageFont.truetype(bold, 23), fill=BLANC)
    draw.text((53, 90), '3 ANOS DO CIAP  •  DIA 2', font=ImageFont.truetype(regular, 20), fill=BLANC)
    draw.line((53, 143, 465, 143), fill=BLUE, width=2)
    draw_wrapped(draw, card['title'], (53, 197), 420, 4, BLANC, 62, bold)
    if card.get('chip'):
        draw_wrapped(draw, card['chip'], (53, 510), 420, 2, BLANC, 24, regular)
    draw.text((53, 566), '02 DEZ 2026   •   GOIÂNIA', font=ImageFont.truetype(bold, 20), fill=BLANC)
    canvas.save(target, 'JPEG', quality=84, optimize=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('plan', type=Path)
    parser.add_argument('assets', type=Path)
    args = parser.parse_args()
    plan = json.loads(args.plan.read_text(encoding='utf-8'))
    assets = args.assets
    for directory in ['galeria', 'miniaturas', 'filmes', 'social']:
        (assets / directory).mkdir(parents=True, exist_ok=True)

    fonts = plan['fonts']
    dimensions = {}
    for photo in plan['photos']:
        key = photo['id']
        name = key + '.webp'
        dimensions[key] = save_web(photo['source'], assets / 'galeria' / name, (1560, 1560))
        save_web(photo['source'], assets / 'miniaturas' / name, (700, 700), 79)

    save_web(plan['cover']['source'], assets / 'capa.webp', (1800, 1800), 87)
    save_web(plan['cover']['source'], assets / 'capa-mobile.webp', (850, 850), 83)
    for poster in plan['posters']:
        save_web(poster['source'], assets / 'filmes' / poster['file'], (1280, 1280), 80)

    for card in plan['cards']:
        social_card(card, assets / 'social' / card['file'], fonts['bold'], fonts['regular'])

    (assets / '.dimensions.json').write_text(json.dumps(dimensions), encoding='utf-8')


if __name__ == '__main__':
    main()
