# Skin Parade

[Mix two title searches](https://coolcode.ca/sharewareshelf/skinparade/) · [Open the title dataset](web/data/skins.json)

<!-- coolcode:guide -->
Open the archive calendar at February 28, 2019. That day alone accounts for 14,317 Winamp records. Choose Mix matches to see the two Team Fortress and six Half Life titles among them. Add Team Fortress Classic to your playlist, then save the CSV to keep its archive link.
<!-- /coolcode:guide -->

## The opening comparison

The first view compares [Britney and Christina](https://coolcode.ca/sharewareshelf/skinparade/) across the index. Its bars show record counts, scaled to the larger of the two. Select the year shortcut to move to each term’s largest lead, then return to all years. The same control works with edited searches. When only one term leads, the shortcut offers just that year. Ties fall back to the busiest matching year. Year selection filters the titles below and updates the shareable mix. A title can match both terms. The publication year reflects archive activity, and a title match need not refer to a specific person.

The build computes the opening counts directly from the local index. The two terms in `opening` in [settings.json](web/data/settings.json) should be single ASCII words. Search, year controls and the calendar accept normal multiword queries after loading. The first pair in `mixes` remains the default for older calendar bookmarks with no terms, including [February 28, 2019](https://coolcode.ca/sharewareshelf/skinparade/#day=2019-02-28).

## Compare titles

Edit the two title searches at the top and press Enter or choose Compare.
Leave either field blank to search one term. The counts and archive years stay
with the searches. See titles goes to the matching records while keeping the
shared mix URL intact. A calendar link opens on the day’s record count and mix
before the month grid, with the title list available on request.

## Find the busy days

[February 28, 2019](https://coolcode.ca/sharewareshelf/skinparade/#day=2019-02-28) was the busiest of 627 UTC publication dates in the edition. The 14,317 records that went public that day account for 13.5% of the collection. Step back through February 27, 26, 25 and 24 to find another 4,858, 3,641, 9,472 and 11,000 entries. Those five days account for **43,288 records**, or 40.7% of the full collection. The dates describe archive activity. A bulk post can contain artwork made years apart.

- **Earliest** opens [June 21, 2013](https://coolcode.ca/sharewareshelf/skinparade/#day=2013-06-21). The lone record is [Winamp Skin Pack](https://archive.org/details/WinampSkinPack). The next date represented in this capture is exactly five years later, June 21, 2018.
- **Days by record count** lists every active date. Equal counts share a rank and appear in chronological order. The arrows skip empty days or months. On an active date, press Left or Right to move to the previous or next active date. Home and End jump to the earliest and latest dates. Selecting a month opens its busiest date, with the earliest date winning a tie. The five-day comparison includes the selected day and the four preceding UTC dates, even when some had no entries.
- A green dot marks a date matching either title search. The calendar totals always cover the full collection. Change the title searches to see different dots. The year and channel filters apply to the main results only. [Quake and Doom](https://coolcode.ca/sharewareshelf/skinparade/#day=2019-02-28&a=Quake&b=Doom) find 16 records on February 28.
- **Mix matches** shows the matching records for one day. **All titles** opens the complete day for local filtering, paging and shuffling. Both use the existing playlist. The daily list starts hidden because community titles may include mature material. Changing the date or mix hides the list again. Selected days also link to reviewed examples in the colour sampler.
- Select a date in the main results or colour sampler to jump to that day. **Link to this day** shares the UTC date and any custom title pair. It omits the local day filter, revealed results, sort order and playlist.

## What is counted

The [Internet Archive Winamp Skins collection](https://archive.org/details/winampskins) returned 106,369 unique identifiers on 24 December 2026. Each identifier counts once. A single record can be a pack and two uploads can refer to the same design. The UTC publication day describes the archive entry. It cannot tell us how popular a design was or when its creator made it. Charts skip empty years. The two columns for a year have one common linear scale, with a two-pixel minimum for positive values. The numbers above them give the exact counts.

The JSON rows give the identifier, title with the common “Winamp Skin: ” prefix removed, and UTC publicdate day. Matching folds case and accents, collapses punctuation and underscores, and searches for a substring. Each channel counts all its matches. The combined list removes repeated identifiers. Community titles may include mature material. An archive link opens the source record. The site hosts no skin files, screenshots or software.

For the colour sampler, scripts/swatches.json contains only counts from 13 public archive JPEG thumbnails. Each pair has an RGB hex value and a pixel count. To repeat the measurement with Pillow, open the thumbnail at https://archive.org/services/img/ followed by the identifier. Convert to RGB, call quantize(6), read getpalette() and map each entry in sorted(getcolors(), reverse=True) to its RGB triplet and pixel count. A later thumbnail or quantizer can differ. Compression and the six-colour limit affect the result. The sampler is independent of text search.

## Reproduction

Use an empty cache for a new capture, or a complete stored set of page files to reproduce the same edition. The scraper uses the Internet Archive search API with collection:winampskins, requesting identifier, title, publicdate and item_size in pages of 10,000. Item sizes include other files, so they are discarded. The collector checks the first total, repeated IDs and cursors, sampled identifiers, dates and complete pagination. It refuses to overwrite existing files. Keep the previous edition in Git, review changes to the coverage and examples, update tests and labels, then replace the public index.

    python scripts/collect.py ../capture YYYY-MM-DD ../candidate.json
    python -m unittest discover -s tests
    node --test tests/*.test.mjs
    python scripts/build.py
    python tests/browser_smoke.py

The static build uses Python's standard library. Browser checks require Playwright and Chromium. Searches, exports and playlists run in memory. The URL fragment can identify a title mix with optional channel and year filters, or a publication day with an optional mix. It excludes the playlist. Opening a record link takes you to the Internet Archive.

## Expand or customize

Edit [settings.json](web/data/settings.json) to add a pair of title searches, choose a sample identifier from the palette data, or set a positive page size and playlist limit. The first pair opens by default. The page size applies to the main results and the daily list. Every date, month and rank comes from the data. The calendar requires no date presets. To add a date, refresh the index using the reproduction steps above, inspect the new range and publication counts, and update the README, source note and corresponding test expectations. A new monthly high or a change in the busiest day can change the opening calendar and its worked example. The tests include sparse dates, a leap day, tied counts and a custom title pair. Rebuild from the Shareware Shelf repository root and push changes there. The parent Pages workflow checks both sections and publishes the combined dist folder. Check the shared search and the project report link on the published page.
