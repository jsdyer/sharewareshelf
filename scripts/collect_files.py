"""Resume a small batch of Internet Archive metadata checks. Never request binaries."""
import argparse
import json
from pathlib import Path
import re
import time
import urllib.request

FIELDS = ('source', 'size', 'name', 'private', 'format', 'operatingsystem', 'title')


def compact(result, key):
    """Keep original file metadata only. An item can have derivatives but no originals."""
    if (not isinstance(result, dict) or not isinstance(result.get('metadata'), dict)
            or result['metadata'].get('identifier') != key
            or not isinstance(result.get('files'), list) or not result['files']
            or any(not isinstance(f, dict) or not f.get('source') for f in result['files'])):
        raise ValueError('Check record ' + key)
    return {'metadata': {'identifier': key}, 'files': [
        {k: f[k] for k in FIELDS if k in f}
        for f in result['files'] if f['source'] == 'original']}


def collect(cache, edition, limit, recheck_unmatched=False, recheck_all=False):
    if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', edition) or limit < 1:
        raise ValueError('Provide an edition date and a positive limit')
    directory = Path('web/data')
    data = json.loads((directory / (edition + '.json')).read_text())
    index = directory / ('files-' + edition + '.json')
    old = json.loads(index.read_text()) if index.exists() else {'edition': edition}
    if data.get('edition') != edition or old.get('edition') != edition:
        raise ValueError('Wrong edition')
    cache.mkdir(parents=True, exist_ok=True)
    timed, unmatched = set(old.get('files', {})), set(old.get('unmatched', []))
    for key, *_ in data['items']:
        if (not recheck_all and key in timed) or not re.fullmatch(r'tucows_[A-Za-z0-9._-]+', key):
            continue
        if not recheck_all and (key in unmatched) != recheck_unmatched:
            continue
        dest = cache / (key + '.json')
        if dest.exists():
            continue
        request = urllib.request.Request('https://archive.org/metadata/' + key,
            headers={'User-Agent': 'CoolCode-SharewareShelf/1.1 (+https://coolcode.ca/sharewareshelf/)'})
        with urllib.request.urlopen(request, timeout=30) as response:
            record = compact(json.load(response), key)
        tmp = dest.with_suffix('.tmp')
        tmp.write_text(json.dumps(record))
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
    revisit = parser.add_mutually_exclusive_group()
    revisit.add_argument('--recheck-all', action='store_true',
                         help='Recheck all records, including named files. Use an empty or resumed cache.')
    revisit.add_argument('--recheck-unmatched', action='store_true',
                        help='Only revisit indexed titles with no known package. Use a fresh cache.')
    args = parser.parse_args()
    collect(args.cache, args.edition, args.limit, args.recheck_unmatched, args.recheck_all)
