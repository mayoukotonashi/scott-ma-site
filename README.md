# Scott Ma’s academic website

The website builds to ordinary HTML, CSS, and JavaScript. The source has no package dependencies and the live site requires no database or application server.

## Edit the site

| To change | Edit |
| --- | --- |
| Name, affiliation, contact, or dissertation heading | `src/site.json` |
| Homepage, research summaries, and featured articles | `src/pages/home.html` |
| Dissertation overview | `src/research.md` for the text and `src/pages/confucian-science.html` for headings and layout |
| Research in Japan and work in progress | `src/pages/japan.html` and `src/pages/new-work.html` |
| Curriculum vitae | `src/pages/cv.html` and the downloadable `src/Scott-Ma-CV.pdf` |
| Publications, abstracts, keywords, and links | `src/publications.json` |
| Header illustration | `src/assets/woman-with-cat.webp` |
| Historical images and credits | `src/assets` and the relevant page in `src/pages/` |
| Profile and research page design | `src/templates/profile.html` and `src/assets/identity.css` |
| Article reader design | `src/templates/base.html`, `src/assets/site.css`, and `src/assets/reader-chrome.css` |
| Agriculture readers and illustrations | `src/templates/agriculture.html`, `src/reference/agriculture/` and the three `src/editions/no*.json` files |
| Japanese and kanbun editions | `src/editions/*.json`, `src/templates/meiji.html`, and `src/reference/meiji/guide.css` |

The bilingual editions share the scripts and base styles in `src/reference/chisetsu/`. Rows contain a source number (printed page for Nishi, null for Gakumon, NDL image number for Seidan, Keizairoku, Seiyō jijō, the Yakugen texts and the four school readers) and an ordered list of English and original-language phrase pairs. Nishi’s lecture record and notebooks use the same route. Links into the notebooks use `#notes`, `#notes-part-1`, or the printed page and phrase, e.g. `#page-297-1`. Preserve the printed page numbers in Nishi and the paragraph order within each installment of Fukuzawa so existing links keep working. Each edition’s notes credit the text and describe its preparation.

Chisetsu uses the static viewer in `src/reference/chisetsu` and stores each phrase as `[English, Japanese, scan number]` in `src/editions/chisetsu.json`. A bare `|` in the Japanese marks a page turn. In the English, `[term|reading]` supplies a parenthetical gloss. The build generates `text.js` for this viewer as it does for the others. To split an existing phrase in the Japanese readers, put a list of pairs in the same slot. Its first clause keeps the old link and later clauses add `.2`, `.3` and so on.

Nishi’s working OCR uses the 1945 edition of [西周全集, volume 1](https://dl.ndl.go.jp/pid/1038131/1/43). Check corrections against the printed page. Small type follows `〔細字〕`. Keep scans and OCR intermediates out of the repository. Gakumon no susume uses [Aozora Bunko](https://www.aozora.gr.jp/cards/000296/files/47061_29420.html) with `[base|reading]` for ruby, `《emphasis》` for emphasis. Keep the `sourceAnchor` on each section aligned with the corresponding Aozora heading.

For editions with an `ndl` identifier, use the NDL image where a passage begins. Seidan follows the four books of the [1894 printing](https://dl.ndl.go.jp/pid/783370/1/9). Keizairoku starts with the [preface and notes](https://dl.ndl.go.jp/pid/799312/1/4) in part 1, followed by books I–X in parts 2–11. Its `ordinal` fields keep the contents numbers aligned with the printed books. Seidan images 121 and 122 show the same spread, as do Keizairoku images 194 and 195. Include each only once.

The seven school readers under `/reference/` use the following NDL images. Keep the edited transcription and translation in the edition JSON. Link to the scans and keep both the images and raw OCR out of the site.

| Route | Contents in source order | NDL images |
| --- | --- | --- |
| `jukusei/` | Baien’s 塾制 with both additions after the signature | [164–168](https://dl.ndl.go.jp/pid/949195/1/164) |
| `gakusei-ikensho/` | Shōzan’s 學政意見書 with policy and study hall rules | [126–131](https://dl.ndl.go.jp/pid/949396/1/126) |
| `yazawa-kenmotsu/` | Shōzan’s accompanying letter to Yazawa | [131–132](https://dl.ndl.go.jp/pid/949396/1/131) |
| `gakko-mondo/` | Shōnan’s 學校問答 | [35–40](https://dl.ndl.go.jp/pid/993507/1/35) |
| `bunbu-ichizu-no-setsu/` | Shōnan’s 文武一途の說 | [40–42](https://dl.ndl.go.jp/pid/993507/1/40) |
| `shiki-shichisoku/` | Shōin’s 士規七則 | [200–201](https://dl.ndl.go.jp/pid/754748/1/200) |
| `shoka-sonjuku/` | Shōin’s 松下村塾記 | [246–247](https://dl.ndl.go.jp/pid/754748/1/246) |

Preserve `linkNumber` for the original part and phrase URLs. The `MOVED_WORKS` mapping in `build.py` connects former addresses to their new readers, including scoped glossary links. Links between editions use an optional fourth item in a related passage, the destination slug. Keep the Yakugen texts together.

Satō Shōsuke’s `nogyoshi/` is a selection. The American section has its own printed pagination. Chapters II and III share p. 22 (images 187–203 in the printed volume, pp. 14–30). The German selections are on pp. 24 and 46 of the European section (images 27 and 49) and manuscript images 45–46. The two opening excerpts are print p. 1 and manuscript image 2. The source photographs are private. Use the part’s `pageLabel` to display printed references without attaching a scan URL.

The kanbun questions span parts 3–9 of the Yakugen reader. Part 10 is the distinct Japanese 約言或問（國文）. Its own `ndl` value selects scan 1913222, whose image numbers run two ahead of 971007. Preserve passage order for shared links. Tansō’s kanbun uses Unicode return marks (U+3190–319F) after the base character. In a section, `related` maps one-based row numbers to lists of `[part number, section number, label]` links, also one-based. The additional characters in `edition-jp.woff2` come from Noto Serif CJK JP under the same license as the main subset.

Each pair in these readers is a separate highlight and link. For example, `#p1-01-6` points to the sixth phrase of the first passage in part one. Keep each name and its return marks together. Join English phrases with a space and Japanese phrases directly. Group adjacent clauses when their order differs between languages.

In Yakugen, `collection` on the opening part of each text supplies its two labels in the sidebar. `division` marks a numbered editorial group within the kanbun text. A section’s optional `group` starts a topical heading in the other outlines. Keep the parts and sections in source order to preserve link targets.

All Japanese and kanbun glossaries use `src/reference/meiji/concepts.js`. Each headword indexes aligned phrases in the original, including modern and historical character variants. Add alternate wording in `forms` only when the passages belong together. An optional English `cue` is a regular expression used for highlighting within matched pairs. It never determines the tally. Name notes have priority over glossary links. Use `name: true` for glossary entries that should appear under Names. Test both the source and English links, then filter by text or volume, visit a result and reopen Glossary to return to the filtered list.

Each glossary imports the name cards and their matched spans automatically. Keep each card’s `native` unique among cards within a work. The Resources lookup uses a generated `reference/glossaries.js` to link to `#term=學問` and `#name=孔子`. These links can include `&scope=` followed by a URL-encoded division label. Readers also accept `#search=學問` for a full-text search. Place English spellings used in the original under `forms` when appropriate. In Hyakugaku renkan, use the text selector to compare the lecture record with the Oboegaki. The site publishes the transcribed text without scans.

Add short context notes to the edition’s `names` list. The fields are `name`, `native`, `period`, and `note`. Optional `en` and `ja` regular expressions match abbreviated names or historical spellings. Both languages must match in the same phrase. For example, the Duke of Zhou has `ja` set to `周(?=孔)` to distinguish 周孔 from the Zhou dynasty. The build ignores return marks when matching, restores their positions in the text and checks that every note has a match. The card controls live in `src/reference/meiji/names.js`.

Each agricultural work has its own Resources entry, URL and `text.js` file. The readers live at `/reference/nogyo-zensho/`, `/reference/nosei-honron/` and `/reference/nogyo-honron/`. The old address `/reference/agriculture/#nosei-honron/p1-01-1.2` now redirects to `/reference/nosei-honron/#p1-01-1.2`. Keep the shared font, stylesheet and illustrations under `src/reference/agriculture/`.

Each passage in a section’s `paragraphs` is `[first printed page, last printed page, clauses]` with an optional fourth field listing plates. Each clause is an `[English, original]` pair. Keep the first clause at the old passage address (`#p1-01-1`). Later clauses add a suffix (`#p1-01-1.2`, `#p1-01-1.3`) so the next passage still starts at `#p1-01-2`. Mark crop entries with `crop: true`. A glossary headword used as a section heading also links to the opening clause, even when the text omits the headword.

Use page zero for unnumbered leaves and supply an NDL image number per unnumbered paragraph in `opening_images`. For numbered pages, the image is `first_image` plus half the printed page number rounded down. Each plate has a filename, an English caption in `alt`, a width and a height. Filenames carry the NDL frame number and the edition notes identify the printing. The build checks page coverage against `ranges`, both sides of each clause, name matches and all inline image references. Keep kanbun in the printed character order with Unicode return marks attached to the preceding character. The additional glyphs in `agriculture/supplement.woff2` are from Noto Serif CJK JP under the accompanying license.

The shared reader normalizes queries and indexed phrases with the same character map in `src/reference/characters.js` (see `src/reference/chisetsu/kyujipy-LICENSE.txt`). Test 専門, 專門 and senmon in the Yakugen reader. All three should lead to the three occurrences in Japanese §20. Enter and Shift+Enter move through the list with the field still focused. Click a result or use Ctrl+Enter or Command+Enter to open it.

The text files support paragraphs, second-level headings, bullets, and italic emphasis. Preserve existing publication slugs to keep their URLs working. Add an HTTPS publisher or DOI URL and any available public PDF link for new entries. The build sorts publications by year and generates the index, detail pages, filters, sitemap, and BibTeX exports.

Use `publicPdf` and `publicText` to publish authorized copies from `src/assets`. Set `publicPdfLabel` and `publicTextLabel` when sharing an accepted manuscript. Record the license and any required attribution in `publicVersionNote` as applicable. Use `issueOnly` for journals that number issues without volumes. The build links the PDF from its article page, includes the citation URL, and displays authorized full text as HTML. Keep private archival copies outside the public repository.

## Preview

Run `python3 preview.py` and open `Scott-Ma-Website-Preview.html` in a browser. The preview is one file. The navigation, filters, and citation downloads work locally. Publisher and full-text links open their external sites.

For an HTTP preview of the deployable files, run `python3 build.py` and then `python3 -m http.server 8000 --directory dist`. Open `http://localhost:8000`.

## Publish on GitHub Pages

1. Put the source under your GitHub account in a public repository and keep the default branch named `main`.
2. In the repository’s **Settings → Pages**, set the source to **GitHub Actions**. Run **Deploy academic site** manually the first time if needed. Subsequent changes to `main` trigger a rebuild.
3. Open the GitHub Pages address and check the main navigation and a few article links.
4. Set `www.scott-ma.com` as the custom domain in the repository’s Pages settings. Follow [GitHub’s custom domain instructions](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site). Update the applicable website records at Squarespace Domains so the bare domain also redirects to `www`. Keep the existing DNS records for email and other services where applicable.
5. Enable and verify HTTPS on both addresses. Check old Research and CV links and one or more individual publication links before canceling Owlstown.

The old Research, CV, and privacy page paths forward to their new addresses. The eight current publication page paths are retained. Full-text links point to authorized local copies or to external sources.

## Cloudflare Web Analytics

The Pages build adds the module in `src/templates/cloudflare.html` once before the closing body of each public HTML page listed in the sitemap. This covers profile pages, publications and readers, including copied HTML. Redirects, the supplementary sources page, the archived screenshot and PDFs are excluded. Keep Cloudflare automatic injection off to avoid two beacons.

The [Cloudflare SPA option](https://developers.cloudflare.com/web-analytics/get-started/web-analytics-spa/) is set to `false`. Loading a reader, following a link to another document or reloading can count a page view. Changing a passage fragment, search query or filter within the same document does not add a view. [Visits](https://developers.cloudflare.com/web-analytics/data-metrics/high-level-metrics/) count direct or external entries. One person may generate several visits. Script blocking can reduce the totals.

The existing Pages workflow supplies the production base URL. Only the Actions build on `mayoukotonashi/scott-ma-site` at `refs/heads/main` with `https://www.scott-ma.com` enables the beacon. Ordinary `python3 build.py` and the offline preview omit it. Run `python3 -m unittest test_web_analytics` to check configuration and placement without network requests. Inspect production HTML as text only during local testing. After release, check the dashboard with a real page load and an in-reader jump. The beacon can send a separate performance report when leaving a page.
