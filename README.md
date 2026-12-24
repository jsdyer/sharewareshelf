# Shareware Shelf

[Search the Tucows collection](https://coolcode.ca/sharewareshelf/) · [Data edition](web/data/2026-12-24.json)

<!-- coolcode:guide -->
Try the 2000s PC setup to queue Winamp, Netscape, ICQ Pro and WinZip. Change the modem speed to recalculate the entire queue. Search for MSN Messenger and switch between original packages. The timer excludes thumbnails and other archive extras.
<!-- /coolcode:guide -->

## Source and scope

The [Internet Archive](https://archive.org/details/tucows) software collection includes shareware, freeware, themes and other files. Our 2026-12-24 metadata edition contains 32,312 distinct records matching [the search](https://archive.org/advancedsearch.php?q=collection%3Atucows%20AND%20mediatype%3Asoftware&rows=0&output=json). The index stores [identifier, title, archive date or empty, subject tags]. Tags omit generic software, downloads and redundant Palm download labels. Item dates may refer to a different edition than the selected file. Search and queue calculations run in your browser. If you elect to look up a missing size, archive.org receives a request for that item’s public file list. No cookies, search terms, page referrer or queue contents are sent in that request. External links open the item and metadata at the archive. We do not redistribute software, descriptions or images.

Inspect the selected original in the metadata file list using the filename shown. The [size supplement](web/data/files-2026-12-24.json) adds original packages by filename and integer byte count. Choose one where multiple packages exist. This can include different platforms or versions. The inclusion rule is based on source metadata and file extensions, without checking binary contents. Photos, administrative files, derivatives and unknown formats are excluded. Only top-level files are eligible. For instance, the directory inside tucows_10852_Lotto3a includes other items that should never count as variants of Lotto3a. The total size of an archive item is never used. An installer can require further transfers. The model divides bits by nominal line rate times chosen efficiency, rounded up to whole seconds. No connection time or compression is assumed.

## Adding sizes to the existing catalogue

The original edition contains the first 39 manually checked records. Its supplement is keyed by the same archive identifiers, including the 39 so they can be checked for conflicts. “Unmatched” means no recognized package passed the filters on that check. Additional files can be picked up with a new check. This selection favours historic Internet clients, utilities, games and early records. Do not infer average file sizes for the collection from it.

```sh
python3 scripts/collect_files.py /tmp/shelf-files --limit 100
node scripts/file_index.mjs /tmp/shelf-files 2026-12-24
```

The collector skips existing files and indexed records, requests metadata only, pauses between requests and stops on an HTTP error. Rerunning it resumes from the cache. Publish only the compact supplement. Run the tests below after each batch. Both the offline index and opt-in browser lookup use the same filter in web/model.mjs. The queue sums times rounded up to whole seconds for each named file. A repeated selection of the same item and file counts once. The preset link reconstructs its four packages. Custom queues are in memory only.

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
