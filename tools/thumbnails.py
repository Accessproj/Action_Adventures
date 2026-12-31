"""Generate JPEGs for gallery tiles only. Requires Pillow."""
import argparse
import io
import json
from pathlib import Path
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parents[1]
CATALOGS = {'Car_Club': 'cars.js', 'Plane_Club': 'planes.js'}


def generate(club):
    folder = ROOT / club
    source = (folder / CATALOGS[club]).read_text(encoding='utf-8')
    rows = json.loads(source.split('=', 1)[1].strip().rstrip(';'))
    target = folder / 'thumbnails'
    target.mkdir(exist_ok=True)
    for row in rows:
        path = Path(row[4][0][0].split('?')[0])
        if path.parent != Path('photos') or path.suffix.lower() != '.jpg':
            raise ValueError(f'Expected a gallery JPEG, got {path}')
        output = target / path.name
        with Image.open(folder / path) as original:
            image = ImageOps.exif_transpose(original)
            image.thumbnail((320, 240), Image.Resampling.LANCZOS)
            buffer = io.BytesIO()
            image.convert('RGB').save(buffer, 'JPEG', quality=82, optimize=True)
        data = buffer.getvalue()
        if not output.exists() or output.read_bytes() != data:
            output.write_bytes(data)
        print(output.relative_to(ROOT).as_posix())


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--club', choices=CATALOGS)
    club = parser.parse_args().club
    for name in ([club] if club else CATALOGS):
        generate(name)
