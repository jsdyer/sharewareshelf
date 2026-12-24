import io
import json
import tempfile
import unittest
from contextlib import chdir
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

from scripts.collect_files import collect, compact


def source(name='setup.zip'):
    return {'name': name, 'source': 'original', 'size': '513', 'format': 'ZIP',
            'operatingsystem': 'Win XP', 'md5': 'drop', 'private': False}


def response(key):
    return io.BytesIO(json.dumps({'metadata': {'identifier': key, 'extra': 1}, 'files': [
        source(), {'source': 'derivative', 'name': 'skip.exe'}]}).encode())


class CollectorTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.enterContext(chdir(folder.name))
        self.cache = Path('cache')
        self.edition = '2026-01-01'
        directory = Path('web/data')
        directory.mkdir(parents=True)
        data = {'edition': self.edition, 'items': [['tucows_' + name] for name in
                ['../bad', 'done', 'miss', 'a', 'b']]}
        extra = {'edition': self.edition, 'files': {'tucows_done': [['t.exe', 1]]},
                 'unmatched': ['tucows_miss']}
        (directory / (self.edition + '.json')).write_text(json.dumps(data))
        (directory / ('files-' + self.edition + '.json')).write_text(json.dumps(extra))
        self.fetch = self.enterContext(patch('scripts.collect_files.urllib.request.urlopen'))
        self.sleep = self.enterContext(patch('scripts.collect_files.time.sleep'))

    def test_only_item_metadata_is_requested_and_cache_resumes(self):
        self.fetch.side_effect = [response('tucows_a'), response('tucows_b')]
        collect(self.cache, self.edition, 1)
        self.assertEqual(self.fetch.call_count, 1)
        collect(self.cache, self.edition, 1)
        self.assertEqual([c.args[0].full_url for c in self.fetch.call_args_list],
                         ['https://archive.org/metadata/tucows_a', 'https://archive.org/metadata/tucows_b'])
        saved = json.loads((self.cache / 'tucows_a.json').read_text())
        file = source()
        del file['md5']
        self.assertEqual(saved, {'metadata': {'identifier': 'tucows_a'}, 'files': [file]})
        self.sleep.assert_not_called()

    def test_complete_audit_includes_both_prior_groups_and_keeps_cache(self):
        keys = ['tucows_' + tag for tag in ('done', 'miss', 'a', 'b')]
        self.fetch.side_effect = [response(key) for key in keys]
        collect(self.cache, self.edition, 3, recheck_all=True)
        collect(self.cache, self.edition, 3, recheck_all=True)
        self.assertEqual(self.fetch.call_count, 4)
        self.assertEqual(set(p.stem for p in self.cache.iterdir()), set(keys))

    def test_optional_recheck_uses_only_unmatched_and_never_overwrites_cache(self):
        self.fetch.return_value = response('tucows_miss')
        collect(self.cache, self.edition, 2, recheck_unmatched=True)
        collect(self.cache, self.edition, 2, recheck_unmatched=True)
        self.fetch.assert_called_once()
        self.assertEqual([p.name for p in self.cache.iterdir()], ['tucows_miss.json'])

    def test_malformed_and_failed_responses_do_not_leave_completed_records(self):
        self.fetch.return_value = response('tucows_other')
        with self.assertRaises(ValueError):
            collect(self.cache, self.edition, 1)
        self.fetch.side_effect = HTTPError('https://archive.org', 429, 'Slow down', {}, None)
        with self.assertRaises(HTTPError):
            collect(self.cache, self.edition, 2)
        self.assertEqual(self.fetch.call_count, 2)
        self.assertEqual(list(self.cache.iterdir()), [])

    def test_reject_partial_lists_but_accept_derivative_only_archive_records(self):
        for files in (None, [], {}, [{}], [None], [source(), {}]):
            with self.subTest(files=files), self.assertRaises(ValueError):
                compact({'metadata': {'identifier': 'k'}, 'files': files}, 'k')
        self.assertEqual(compact({'metadata': {'identifier': 'k'},
                                  'files': [{'source': 'derivative'}]}, 'k')['files'], [])
