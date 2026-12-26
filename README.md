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
| Japanese and kanbun editions | `src/editions/*.json`, `src/templates/meiji.html`, and `src/reference/meiji/guide.css` |

The bilingual editions share the scripts and base styles in `src/reference/chisetsu/`. Rows contain a source number (printed page for Nishi, null for Gakumon, NDL image number for Seiyō jijō and the Yakugen texts) and an ordered list of English and original-language phrase pairs. Nishi’s lecture record and notebooks use the same route. Links into the notebooks use `#notes`, `#notes-part-1`, or the printed page and phrase, e.g. `#page-297-1`. Preserve the printed page numbers in Nishi and the paragraph order within each installment of Fukuzawa so existing links keep working. Each edition’s notes credit the text and describe its preparation.

Nishi’s working OCR uses the 1945 edition of [西周全集, volume 1](https://dl.ndl.go.jp/pid/1038131/1/43). Check corrections against the printed page. Small type follows `〔細字〕`. Keep scans and OCR intermediates out of the repository. Gakumon no susume uses [Aozora Bunko](https://www.aozora.gr.jp/cards/000296/files/47061_29420.html) with `[base|reading]` for ruby, `《emphasis》` for emphasis.

For Seiyō jijō and the three Yakugen texts, use the NDL image where a passage begins. Preserve passage order for shared links. Tansō’s kanbun uses Unicode return marks (U+3190–319F) after the base character. In a section, `related` maps one-based row numbers to lists of `[part number, section number, label]` links, also one-based. The additional characters in `edition-jp.woff2` come from Noto Serif CJK JP under the same license as the main subset.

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
