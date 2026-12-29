# Shareware Shelf

[Search the Tucows collection](https://coolcode.ca/sharewareshelf/) · [Original data edition](web/data/2026-12-24.json) · [Named file sizes](web/data/files-2026-12-24.json)

<!-- coolcode:guide -->
Open Skin Parade to see which name appears in one more Winamp skin title, Britney or Christina. Try 2019, then 2024 to watch the lead change. Years show when the Internet Archive made each record public. Time Winamp at 56 kbps or try ICQ on the Tucows shelf.
<!-- /coolcode:guide -->

## Find a download

The shortcuts show estimated times as soon as the catalogue loads. Choose one
or type a program, filename or subject. Results show
estimated times at the selected line speed and efficiency. Use the year and
package name to tell apart copies with the same title. Press Enter or choose
Find for an exact title or a single match. When several packages share a title,
the default search offers the featured copy first and keeps the others in the list.
Browse reopens the list, filters, random choice and CSV. Choosing a record keeps
its date, estimated time and filename together. Item & speed link keeps the
selected record, edition, package and modem settings. The speed, efficiency,
package selector, share link, queue and optional metadata check stay on the page.
Links to time and disk filters restore the selected filters in Browse.

## One title apart

[Compare Britney and Christina](https://coolcode.ca/sharewareshelf/skinparade/) across the Internet Archive's Winamp collection. The names match 109 and 108 records in the December 24, 2026 index. In [2019](https://coolcode.ca/sharewareshelf/skinparade/#a=Britney&b=Christina&year=2019), Christina led 79 to 24. In [2024](https://coolcode.ca/sharewareshelf/skinparade/#a=Britney&b=Christina&year=2024), Britney led 41 to 9. These are title matches. Archive batches can affect any year's count, and a name alone cannot identify a person or measure popularity.

## From downloads to desktop themes

[Time Winamp at 56 kbps](https://coolcode.ca/sharewareshelf/#item=tucows_193563_Winamp&speed=56&eff=100)
or try the other featured downloads. Follow the skin link under a featured title
such as ICQ or Netscape to compare related title searches in
[Skin Parade](https://coolcode.ca/sharewareshelf/skinparade/). These are text
matches across two Internet Archive collections. The skins are separate from
the timed packages. A title match makes no claim of shared authorship or
compatibility. The playlist exists in the open tab, so export the CSV before leaving.

### Maintaining the section

Extend [skin-mixes.mjs](web/skin-mixes.mjs) with a public Tucows identifier
and two search terms. Each link opens the Winamp archive using only those
terms. The cross-check in [skin-mixes.test.mjs](tests/skin-mixes.test.mjs)
verifies both searches against the saved index.

The import comes from [jsdyer/skinparade at 5958f78](https://github.com/jsdyer/skinparade/tree/5958f780cf7fb00a075e28d5bf9e700352ff5c0a).
Keep the original source, data, configuration, collectors and tests together in
[merged/skinparade](merged/skinparade/README.md). Run the section’s commands from
that folder when updating a capture. Retain earlier editions. From the project
root, run `python3 scripts/build.py` to rebuild both pages. Only this project
publishes them. The existing `skinparade` counter and the `sharewareshelf`
counter stay separate so Admin can show each section and combine the totals.


## [The floppy test](https://coolcode.ca/sharewareshelf/#disk=1&edition=2026-12-24)

One empty 3½-inch HD disk holds 1,457,664 data bytes under the [standard FAT12 layout](https://users.cs.jmu.edu/abzugcx/Public/Operating-Systems/Flexible-Disk-Organization.pdf#page=4). Subtract a boot sector, two nine-sector allocation tables and fourteen root directory sectors from 2,880 sectors, then multiply by 512. Of 30,181 titles with sizes, 19,163 fit individually with the default package. Try two disks for 24,301. Multiple disks assume perfect splitting and no extra overhead. The queue rounds every file up to a whole sector and assumes room for every directory entry. No claim is made about installed sizes or the ability to run the files.

For 94 titles, choosing a different variant changes the answer. [Try MacTelnet](https://coolcode.ca/sharewareshelf/#disk=1&q=MacTelnet&sized=split&edition=2026-12-24). A margin of 14 bytes is unused space inside the last sector, so a second file would still need another disk.

[Time the entire shelf](https://coolcode.ca/sharewareshelf/#all=1&speed=53.2&eff=90&edition=2026-12-24) with the same byte counts. At 53.2 kbps and 90% efficiency the 69,452,024,676 bytes in those 30,181 selected files take 134 days, 11 hours, 39 minutes and 3 seconds in a continuous queue, rounding each transfer up to a second.

Open the two closest records, change a package, filter by title, year or subject and export the result. Disk links preserve these settings and edition. Live lookups are temporary. On 25 December 2026 we revisited each of the nine records without a package or original preview. All nine still had only administrative files.

## Source and scope

The [Internet Archive](https://archive.org/details/tucows) software collection includes shareware, freeware, themes and other files. Our 2026-12-24 metadata edition contains 32,312 distinct records matching [the search](https://archive.org/advancedsearch.php?q=collection%3Atucows%20AND%20mediatype%3Asoftware&rows=0&output=json). The index stores [identifier, title, archive date or empty, subject tags]. Tags omit generic software, downloads and redundant Palm download labels. Item dates may refer to a different edition than the selected file. Search and queue calculations run in your browser. If you elect to look up a missing size, archive.org receives a request for that item’s public file list. No cookies, search terms, page referrer or queue contents are sent in that request. External links open the item and metadata at the archive. We do not redistribute software, descriptions or images.

Inspect the selected original in the metadata file list using the filename shown. The [size supplement](web/data/files-2026-12-24.json) adds original packages by filename and integer byte count. Choose one where multiple packages exist. This can include different platforms or versions. The inclusion rule is based on source metadata and file extensions, without checking binary contents. The timer excludes preview images, administrative files, derivatives and unknown formats. A small set of atypical packages is matched by reviewed filename and byte count with operating system evidence. In the Tekken startup screen record, tekken.bmp has the Win 98 system tag and tekken.jpg is explicitly marked as its screenshot. Only the named 129,078-byte bitmap qualifies for the timer. Only top-level files are eligible. For instance, the directory inside tucows_10852_Lotto3a includes other items that should never count as variants of Lotto3a. The total size of an archive item is never used. An installer can require further transfers. The model divides bits by nominal line rate times chosen efficiency, rounded up to whole seconds. No connection time or compression is assumed.

## Size audit · 24 December 2026

We checked the [Internet Archive file list](https://archive.org/metadata/tucows_193563_Winamp) for every one of the 32,312 identifiers in the catalogue. The initial 39 manual picks remain in the original edition. The supplement includes them and separately accounts for other eligible packages, original images and gaps.

| Archive result | Titles | Named files |
| --- | ---: | ---: |
| At least one recognized package | 30,181 | 31,024 |
| Original image with no recognized package | 2,122 | 2,123 |
| Neither type of file | 9 | 0 |

The timer covers 93.40% of titles. 779 have multiple packages. The image-only entries can include screenshots or wallpaper. The file name and byte count are shown without a program time. The remaining items do not have an eligible original. The No file size filter links those records back to the publisher for another look. Byte counts describe what was archived. A small file may be a web installer, a stub or an incomplete capture. Nothing has been executed or checked for usability.

In [the supplement](web/data/files-2026-12-24.json), files and previews map archive identifiers to lists of [filename, bytes] pairs. The unmatched array contains every checked identifier without a recognized package, including all previews. Count the union of the files keys and unmatched once. An absent key in both means it has yet to be checked. Live lookups affect the tab only.

## The five-minute call

[Open the example](https://coolcode.ca/sharewareshelf/#minutes=5&speed=53.2&eff=90&edition=2026-12-24). The count uses one package per timed record. Start with the manually selected file when present or the first eligible filename in JavaScript string order. Selecting another variant updates the calculation. At 53.2 kbps and 90% efficiency, floor(300 × 53,200 × 0.9 ÷ 8) gives 1,795,500 bytes. In this edition 20,869 of 30,181 timed titles fit individually in five minutes and 10,523 fit in one minute. The chart is cumulative. The archive date, query and subject set the comparison group. The coverage menu narrows the results list only. The CSV exports the listed timed records, the chosen original and an archive link. The time limit link saves the search, filters, archived variant choices and line settings. It omits the queue and private custom size.

## One contradictory label

[HandyShopper](https://coolcode.ca/sharewareshelf/#item=tucows_34374_HandyShopper&edition=2026-12-24) has a [file list](https://archive.org/metadata/tucows_34374_HandyShopper/files) that labels an 89,019-byte ZIP as an item image and a screenshot. The Palm 4.0 tag and the file count of three prompted a second check. The [public member list](https://archive.org/download/tucows_34374_HandyShopper/handyshopper.zip/) shows HandyShop2.prc, faq.txt and readme.txt. We use the ZIP size and do not add its uncompressed members. The exception requires that exact archive identifier, file name and byte count.

## Inside the folders

[Open the Psion Pong example](https://coolcode.ca/sharewareshelf/#folders=tucows_10852_Lotto3a&inside=Pong&edition=2026-12-24) and compare the [Lotto3a file list](https://archive.org/metadata/tucows_10852_Lotto3a/files). Its top-level software is lotto207.zip. The nested path tucows_10790_Psion_Pong/psionpong.zip belongs to another folder and has its own 4,843-byte entry.

The [folder index](web/data/folders-2026-12-24.json) lists 1,038 recognized packages in 1,032 folders across 21 enclosing records. We count paths, not distinct applications. 0 folder identifiers match a top-level identifier in this edition. A folder must have a Tucows-style name, its own matching _files.xml and _meta.xml entries, and a qualifying package. The index stores the enclosing archive ID, folder name and named sizes. No folder is promoted to an independent record. Each link goes to the enclosing file list. The archive does not say why the files are grouped this way.

## Recheck file lists

The collector requests metadata only. It skips local cache hits, pauses between requests and stops on HTTP errors. Repeating a command resumes from the same cache. The default collects up to the requested number of yet-unchecked records. To revisit misses, use a new empty cache. Use --recheck-all for a complete fresh audit. Collect in batches and respect server limits.

```sh
python3 scripts/collect_files.py /tmp/shelf-revisit --recheck-unmatched --limit 100
node scripts/file_index.mjs /tmp/shelf-revisit 2026-12-24
python3 scripts/collect_files.py /tmp/shelf-audit --recheck-all --limit 100
node scripts/file_index.mjs /tmp/shelf-audit 2026-12-24
node scripts/folder_index.mjs /tmp/shelf-audit 2026-12-24
```

The importer rejects unknown identifiers and any conflicting or lost size for a previously accepted package. The offline index and opt-in browser lookup apply the same eligibility rules. Keep raw responses outside the repository. Publish only the compact size supplement. Update the edition counts in this guide and the hub examples after each change. The original edition remains unchanged.

The queue sums times rounded up to whole seconds for each named file. A repeated selection of the same item and file counts once. The preset link reconstructs its named packages. Custom queues are in memory only.

## Expand or customize

Edit config/edition.json to add reviewed filenames, split prefixes beyond the 10,000-result limit, or update expected coverage after checking the full query. Give a changed edition a fresh ISO date and keep earlier JSON. Use a new cache for each edition. Add its date to web/data/settings.json, oldest first. That file also controls quick picks, labels, speeds, time limits in minutes (1 to 1,440) and page size. The script downloads JSON metadata only.

```sh
python3 scripts/catalogue.py /tmp/tucows-2026-12-24
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 tests/browser_smoke.py
```

The importer requires curl and Python 3.11+. Install tests/browser-requirements.txt and Playwright Chromium for the browser test. Preview with python3 -m http.server -d dist and verify a known and unknown size, then push the reviewed data, configuration, tests, documentation and source to main. CI builds offline and deploys Pages after tests. Verify the published page and update the hub metadata, dataset path and guide. This historical edition has no scheduled jobs.
