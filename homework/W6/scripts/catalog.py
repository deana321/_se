"""Refresh the classroom demo photos. Optional: Python 3.11+ and Pillow."""
import json
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import Request, urlopen

from PIL import Image, ImageChops, ImageOps

DEST = Path(__file__).resolve().parents[1] / 'client/public/catalog'
# UNIQLO product number + color code, Fake Store API (fs), DummyJSON (integer).
PRODUCTS = {
    'tee': '455359-00', 'tee-black': '455359-09', 'tee-mini': '462667-03',
    'sweat': '450535-03', 'oxford': '455957-03', 'shirt': '455365-62',
    'merino': '450535-09', 'check': 83, 'plaid': 85, 'short': 86,
    'denim': '465919-65', 'pleats': '460311-09', 'chino': '470549-30',
    'skirt': '470922-07', 'trousers': '463978-37', 'maxi': '460311-30',
    'jacket': 'fs3', 'hoodie': 'fs16', 'coat': 'fs17', 'parka': 'fs15',
    'rider': 90, 'sneaker': 91, 'jordan': 88, 'heel': 186, 'flat': 185,
    'bag': 176, 'backpack': 175, 'tote': 173, 'blue': 172, 'mini-bag': '461053-09',
    'sunglasses': 154, 'glasses': 155, 'watch': 93, 'steel': 190, 'phones': 101,
}


def get(url):
    req = Request(url, headers={'User-Agent': 'FORME-Wardrobe/1.0'})
    with urlopen(req, timeout=20) as response:
        return response.read()


def photo(entry):
    name, product = entry
    if isinstance(product, int):
        url = images[product][0]
    elif product.startswith('fs'):
        url = store[int(product[2:])]
    else:
        code, color = product.split('-')
        url = f'https://image.uniqlo.com/UQ/ST3/AsianCommon/imagesgoods/{code}/item/goods_{color}_{code}.jpg?width=640'
    try:
        src = Image.open(BytesIO(get(url))).convert('RGBA')
        white = Image.new('RGB', src.size, 'white')
        white.paste(src, mask=src.getchannel('A'))
        bg = white.getpixel((1, 1))
        diff = ImageChops.difference(white, Image.new('RGB', src.size, bg)).convert('L')
        if 'uniqlo.com' in url:
            diff.paste(0, (0, 0, src.width // 5, src.height // 9))
            mask = diff.point(lambda v: min(255, max(0, (v - 2) * 64)))
            white = Image.composite(white, Image.new('RGB', src.size, 'white'), mask)
        box = diff.point(lambda v: 255 if v > 10 else 0).getbbox()
        if not box:
            raise ValueError('empty photograph')
        # Flatten the neutral studio background for consistent flat lays.
        cutout = white.crop(box)
        cutout.thumbnail((660, 760), Image.Resampling.LANCZOS)
        ImageOps.expand(cutout, 3, 'white').save(DEST / f'{name}.webp', quality=89)
        print(name, cutout.size, bg)
    except Exception as error:
        print(name, error)
        return name


if __name__ == '__main__':
    DEST.mkdir(parents=True, exist_ok=True)
    catalog = json.loads(get('https://dummyjson.com/products?limit=0&select=id,images'))
    images = {p['id']: p['images'] for p in catalog['products']}
    store = {p['id']: p['image'] for p in json.loads(get('https://fakestoreapi.com/products'))}
    with ThreadPoolExecutor(max_workers=4) as pool:
        failed = list(filter(None, pool.map(photo, PRODUCTS.items())))
    if failed:
        raise SystemExit(f'Photos not updated: {failed}')
