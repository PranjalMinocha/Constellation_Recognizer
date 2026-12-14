"""Rebuild geometric templates from the existing five reference images."""
import hashlib
import json
from pathlib import Path
import shutil
import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / 'web'
DEFAULT_THRESHOLD = 80
MIN_AREA = 4


def angles(points):
    result = []
    for i, p in enumerate(points):
        a = np.array(points[(i + 1) % 3]) - p
        b = np.array(points[(i + 2) % 3]) - p
        result.append(float(np.degrees(np.arctan2(abs(a[0] * b[1] - a[1] * b[0]), np.dot(a, b)))))
    return sorted(result)


def main():
    samples = WEB / 'samples'
    samples.mkdir(parents=True, exist_ok=True)
    templates = []
    for path in sorted((ROOT / 'Constellations_test_images').glob('*.jpg')):
        rgb = np.asarray(Image.open(path).convert('RGB'), dtype=float)
        gray = np.floor(rgb @ np.array([.2126, .7152, .0722]) + .5)
        binary = gray >= DEFAULT_THRESHOLD
        labels, count = ndimage.label(binary, structure=np.ones((3, 3)))
        regions = []
        for label, box in enumerate(ndimage.find_objects(labels), 1):
            if box is None:
                continue
            yy, xx = np.where(labels[box] == label)
            area = len(xx)
            if MIN_AREA <= area <= binary.size * .02:
                regions.append({'x': float(xx.mean() + box[1].start), 'y': float(yy.mean() + box[0].start), 'area': area})
        regions.sort(key=lambda s: (-s['area'], s['y'], s['x']))
        points = [[s['x'], s['y']] for s in regions[:3]]
        shape = angles(points)
        if len(points) != 3 or min(shape) < .1 or not np.isclose(sum(shape), 180):
            raise ValueError(f'Invalid template for {path.name}')
        slug = path.stem.lower().replace(' ', '-')
        shutil.copyfile(path, samples / f'{slug}.jpg')
        templates.append({'name': path.stem, 'file': f'samples/{slug}.jpg', 'width': rgb.shape[1], 'height': rgb.shape[0], 'angles': shape, 'points': regions[:3], 'detectedCount': len(regions), 'sourceSha256': hashlib.sha256(path.read_bytes()).hexdigest()})
        print(path.stem, 'angles:', [round(x, 3) for x in shape], 'candidates:', len(regions))
    result = {'threshold': DEFAULT_THRESHOLD, 'minArea': MIN_AREA, 'templates': templates, 'evaluation': 'Templates are derived from the displayed reference images. Self-matches are not independent validation.'}
    (WEB / 'templates.json').write_text(json.dumps(result, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
