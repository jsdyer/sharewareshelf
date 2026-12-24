"""Resume a small batch of Internet Archive metadata checks. Never request binaries."""
import argparse
import json
from pathlib import Path
import re
import time
import urllib.request

def collect(cache, edition, limit):
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', edition) or limit < 1:
        raise ValueError('Provide an edition date and a positive limit')
    cache.mkdir(parents=True, exist_ok=True)
    directory = Path('web/data')
    data = json.loads((directory / (edition + '.json')).read_text())
    index = directory / ('files-' + edition + '.json')
    old = json.loads(index.read_text()) if index.exists() else {}
    done = set(old.get('files', {})) | set(old.get('unmatched', []))
    for key, *_ in data['items']:
        if key in done or not re.fullmatch(r'tucows_[A-Za-z0-9._-]+', key):
            continue
        dest = cache / (key + '.json')
        if dest.exists():
            continue
        request = urllib.request.Request('https://archive.org/metadata/' + key,
            headers={'User-Agent':'CoolCode-SharewareShelf/1.0 (+https://coolcode.ca/sharewareshelf/)'})
        with urllib.request.urlopen(request, timeout=30) as response:
            result = json.load(response)
        if result['metadata']['identifier'] != key or not result['files']:
            raise ValueError('Check record ' + key)
        compact = {'metadata': {'identifier': key}, 'files': [
            {k:f[k] for k in ('source','size','name','private') if k in f}
            for f in result['files'] if f.get('source') == 'original']}
        tmp = dest.with_suffix('.tmp')
        tmp.write_text(json.dumps(compact))
        tmp.replace(dest)
        limit -= 1
        if limit == 0:
            return
        time.sleep(1)

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--edition', default='2026-12-24')
    parser.add_argument('--limit', type=int, default=100)
    args = parser.parse_args()
    collect(args.cache, args.edition, args.limit)
