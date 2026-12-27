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
from edition_names import annotate, patterns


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

    @unittest.skipUnless(shutil.which("node"), "Node.js required to run reader JavaScript")
    def test_search_equivalences(self):
        base = build.SOURCE / "reference"
        code = "\n".join((base / f).read_text(encoding="utf-8") for f in
                         ("characters.js", "four-books/variants.js"))
        subprocess.run(["node"], input=code + """
            const assert = require('node:assert/strict');
            for (const forms of [['學問','学問','学问'],['専㆓門㆒','專門','专门'],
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
