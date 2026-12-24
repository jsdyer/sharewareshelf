import unittest,json
from scripts.catalogue import entry,original,read,ROOT
class Catalogue(unittest.TestCase):
    def test_refuse_derived_file(self):
        data={'metadata':{'identifier':'a'},'files':[{'name':'a','source':'derivative','size':'999'}]}
        with self.assertRaises(ValueError): original(data,'a','a')
        self.assertEqual(entry(dict(identifier='new',title='New',subject='Mac'))[-1],['Mac'])
    def test_coverage(self):
        cfg=read(ROOT/'config/edition.json')
        d=read(ROOT/'web/data'/(cfg['edition']+'.json'))
        keys={x[0]for x in d['items']}
        self.assertEqual(len(keys),cfg['expected'])
        self.assertEqual(len(keys),len(d['items']))
        self.assertTrue(set(d['files'])<=keys)
        self.assertTrue(all(data[1]>0 for data in d['files'].values()))
