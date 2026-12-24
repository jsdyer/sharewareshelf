# Shareware Shelf

[Search the Tucows collection](https://coolcode.ca/sharewareshelf/) · [Data edition](web/data/2026-12-24.json)

<!-- coolcode:guide -->
Try Winamp at 56 kbps, then pick Netscape and compare the same line speed. The timer uses one named file in each archive item. The archive also preserves previews and metadata, so using the combined item size would exaggerate the wait. Change the line efficiency to see how overhead affects the result.
<!-- /coolcode:guide -->

## Source and scope

The [Internet Archive](https://archive.org/details/tucows) software collection includes shareware, freeware, themes and other files. Our 2026-12-24 metadata edition contains 32,312 distinct records matching [the search](https://archive.org/advancedsearch.php?q=collection%3Atucows%20AND%20mediatype%3Asoftware&rows=0&output=json). The index stores [identifier, title, archive date or empty, subject tags]. Tags omit generic software, downloads and redundant Palm download labels. Item dates may refer to a different edition than the selected file. Results stay on this device. External links open the item and metadata at the archive. We do not redistribute software, descriptions or images.

Inspect the selected original in the metadata file list using the filename shown. Only reviewed entries have a size. An installer can require further transfers. The model divides bits by nominal line rate times chosen efficiency, rounded up to whole seconds. No connection time or compression is assumed.

## Expand or customize

Edit config/edition.json to add reviewed filenames, split prefixes beyond the 10,000-result limit, or update expected coverage after checking the full query. Give a changed edition a fresh ISO date and keep earlier JSON. Use a new cache for each edition. Add its date to web/data/settings.json, oldest first. That file also controls quick picks, labels, speeds and page size. The script downloads JSON metadata only.

```sh
python3 scripts/catalogue.py /tmp/tucows-2026-12-24
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
```

The importer requires curl and Python 3.11+. Install tests/browser-requirements.txt and Playwright Chromium for the browser test. Preview with python3 -m http.server -d dist and verify a known and unknown size, then push the reviewed data, configuration, tests, documentation and source to main. CI builds offline and deploys Pages after tests. Verify the published page and update the hub metadata, dataset path and guide. This historical edition has no scheduled jobs.
