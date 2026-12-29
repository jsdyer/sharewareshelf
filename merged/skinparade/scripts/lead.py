"""Pre-render the first title comparison from the same archive used by the mixer."""
from html import escape
import json
import re
import unicodedata
from urllib.parse import urlencode


def opening(index, words):
    if len(words) != 2 or any(not re.fullmatch(r'[a-zA-Z0-9]+', w) for w in words):
        raise ValueError("The two opening terms must be single ASCII words")
    a, b = (w.lower() for w in words)
    years = {}
    for _, title, date in index['rows']:
        # For one ASCII word the browser's punctuation folding cannot join
        # fragments. Remove accents as in model.mjs, leaving separators intact.
        text = unicodedata.normalize('NFKD', title).lower()
        if not text.isascii():
            text = ''.join(c for c in text if not unicodedata.category(c).startswith("M"))
        year = date[:4]
        pair = years.setdefault(year, dict(year=year, a=0, b=0))
        pair['a'] += a in text
        pair['b'] += b in text
    bins = [years[y] for y in sorted(years)]
    left, right = [sum(row[k] for row in bins) for k in ('a', 'b')]
    lead = abs(left - right)
    winner = words[0] if left > right else words[1]
    title = winner + f' leads by {lead:,}' if lead else 'Both names tie'
    if not (left or right):
        title = 'No title matches'
    count = max(left, right, 1)
    return {
        'mix-a': words[0], 'mix-b': words[1],
        'mix-ac': f'{left:,}', 'mix-bc': f'{right:,}',
        'mix-a-width': f'{100 * left / count:.3f}%', 'mix-b-width': f'{100 * right / count:.3f}%',
        'mix-data': json.dumps(dict(a=words[0], b=words[1], bins=bins, A=left, B=right), separators=(',', ':')),
        'mix-title': title, 'mix-link': '#' + urlencode(dict(a=words[0], b=words[1])),
        'mix-count': f'{len(index["rows"]):,}', 'mix-edition': index['edition'],
    }


def render_opening(page, index, words):
    for key, value in opening(index, words).items():
        page = page.replace('%%' + key + '%%', escape(value))
    return page
