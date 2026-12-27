"""Check the lookup index, legacy phrase links, reading marks and source anchors."""

import json
from pathlib import Path
import re
import shutil
import subprocess
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import build
from edition_names import annotate, patterns, reading_text


def edition(slug):
    return json.loads((build.SOURCE / "editions" / f"{slug}.json").read_text(encoding="utf-8"))


class ReferenceReadersTest(unittest.TestCase):
    def test_resource_lookup_links_to_the_readers_own_keys(self):
        with TemporaryDirectory() as tmp, patch.object(build, "OUTPUT", Path(tmp)):
            reference = Path(tmp) / "reference"
            reference.mkdir()
            build.write_glossary_index()
            script = (reference / "glossaries.js").read_text(encoding="utf-8")
        index = json.loads(script.removeprefix("const glossaries = ").strip().removesuffix(";"))
        self.assertEqual(set(index), {*build.MEIJI_READERS, "chisetsu", *build.AGRICULTURAL_READERS})
        for slug, book in index.items():
            with self.subTest(slug=slug):
                data = edition(slug)
                self.assertEqual([k for k, *_ in book["terms"]], list(data["glossary"]))
                self.assertEqual(book["names"], [[n["native"], n["name"]] for n in data["names"]])
        # A written expression and the identification of a work can coexist.
        for field in ("names", "terms"):
            self.assertIn("六經", [k for k, *_ in index["yakugen-wakumon"][field]])

    def test_markup_does_not_shift_the_highlight(self):
        notes = patterns([{"name": "Shinran", "native": "親鸞"}])
        pair = annotate("Study [學|gaku] with Shinran", "𠀀《昔》|[親鸞|しんらん]上人", 7, notes)
        self.assertEqual(pair[3:], [[[13, 20, 0]], [[2, 4, 0]]])
        self.assertIn("[親鸞|しんらん]", pair[1])

    def test_chisetsu_keeps_page_turns_and_printed_readings(self):
        book = edition("chisetsu")
        self.assertEqual(len(book["parts"]), 5)
        pages, terms = set(), set()
        for part in book["parts"]:
            for section in part["sections"]:
                for paragraph in section["paragraphs"]:
                    for en, ja, page in paragraph:
                        terms.update(re.findall(r"\[([^|\]]+)\|[^\]]+\]", en))
                        pages.add(page)
                        if "|" in re.sub(r"\[[^\]]+\]", "", ja):
                            pages.add(page + 1)
        self.assertEqual(terms, set(book["glossary"]))
        self.assertEqual(pages, set(range(1, 27)))
        for page in pages:
            self.assertTrue((build.SOURCE / "reference/chisetsu/scans" / f"{page:02d}.jpg").is_file())

    def test_gakumon_bibliography_and_subdivisions(self):
        book = edition("gakumon-no-susume")
        anchors, slots = [], {}
        for i, part in enumerate(book["parts"], 1):
            n = 0
            for section in part["sections"]:
                anchors.append(section["sourceAnchor"])
                for _, group in section["rows"]:
                    n += 1
                    for j, phrase in enumerate(group, 1):
                        clauses = phrase if isinstance(phrase[0], list) else [phrase]
                        slots[f"p{i}-{n:02}-{j}"] = clauses
                        for en, ja in clauses:
                            self.assertEqual(ja.count("["), ja.count("]"))
                            self.assertTrue(en.strip() and ja.strip())
        self.assertEqual(len(anchors), len(set(anchors)))
        self.assertEqual((anchors[0], anchors[-1]), ("midashi100", "midashi1930"))
        self.assertEqual(len(slots), 1842)
        self.assertIn("Imagawa Yoshimoto", slots["p3-09-1"][0][0])
        self.assertIn("Okehazama", slots["p3-09-1"][1][0])
        self.assertIn("Kira", slots["p6-07-1"][0][0])
        self.assertIn("Shinran", slots["p15-12-3"][0][0])
        self.assertIn("親鸞", slots["p15-12-3"][0][1])

        # The two corrected readings follow the early print held at Keiō.
        self.assertIn("その子の不孝", slots["p8-15-3"][0][1])
        self.assertIn("近日中津", slots["p10-12-1"][0][1])
        self.assertIn("may not so much as lay a finger", slots["p6-05-3"][0][0])
        self.assertIn("ten mon a head", slots["p7-06-7"][0][0])
        self.assertIn("14,100", slots["p11-12-10"][0][0])
        self.assertIn("cannot escape the charge", slots["p15-13-1"][0][0])
        self.assertEqual(slots["p15-13-4"][0], ["Are they not to be pitied?", "憐れむべきにあらずや"])
        comparison, original = slots["p15-14-2"][1]
        self.assertIn("信ぜざるの優に若かず", reading_text(original))
        self.assertIn("far better to withhold our trust than to trust it lightly", comparison)

    def test_nogyoshi_page_turns(self):
        book = edition("nogyoshi")
        turns = []
        for part in book["parts"]:
            for section in part["sections"]:
                rows = section["rows"]
                join = section.get("joinAfter")
                for index, (page, phrases) in enumerate(rows, 1):
                    if index == join:
                        self.assertEqual(rows[index][0], page + 1)
                        turns.append(page)
                    else:
                        self.assertRegex(phrases[-1][0], r'[.?!][”)]*$', section["title"])
        self.assertEqual(turns, [14, 16, 17, 18, 19, 20, 22, 23, 26, 27, 28, 29])
        public = book["parts"][1]["sections"]
        pairs = [pair for section in public for _, row in section["rows"] for pair in row]
        for ja, en in (("一億二千五百萬", "125 million francs"),
                       ("新なる政府を建て", "establish a new government"),
                       ("地代を政府に拂ふ", "price to the government")):
            self.assertTrue(any(ja in source and en in translation for translation, source in pairs), ja)

    @unittest.skipUnless(shutil.which("node"), "Node.js required to run reader JavaScript")
    def test_search_equivalences(self):
        base = build.SOURCE / "reference"
        code = "\n".join((base / f).read_text(encoding="utf-8") for f in
                         ("characters.js", "four-books/variants.js"))
        subprocess.run(["node"], input=code + """
            const assert = require('node:assert/strict');
            for (const forms of [['學問','学問','学问'],['専㆓門㆒','專門','专门'],
                                 ['呂覽上農篇','呂覧上農篇','吕览上农篇'],
                                 ['王禎','王祯'],['賈誼','贾谊'],['蘇格蘭','苏格兰'],
                                 ['経済','經濟'],['哲學','哲学'],['せんもん','センモン']]) {
              assert.equal(new Set(forms.map(foldJapanese)).size, 1);
            }
            const normal = c => searchForms[readerForms[c] || c] || readerForms[c] || c;
            for (const map of [searchForms,readerForms]) {
              for (const [key,alt] of Object.entries(map)) assert.equal(normal(key),normal(alt),key);
            }
        """, text=True, check=True)


if __name__ == "__main__":
    unittest.main()
