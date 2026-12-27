"""Regression checks for the three parallel agriculture editions."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

import build
from edition_names import annotate, patterns


class AgricultureTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        directory = Path(__file__).parent / "src/editions"
        cls.books = {
            slug: json.loads((directory / f"{slug}.json").read_text(encoding="utf-8"))
            for slug in ("nogyo-zensho", "nosei-honron", "nogyo-honron")
        }

    def test_independent_readers_and_legacy_links(self):
        self.assertNotIn("reference/agriculture", build.PUBLIC_REFERENCE_ROUTES)
        resources = (build.SOURCE / "pages/resources.html").read_text(encoding="utf-8")
        with TemporaryDirectory() as tmp, patch.object(build, "OUTPUT", Path(tmp)):
            reference = build.OUTPUT / "reference"
            legacy = reference / "agriculture"
            legacy.mkdir(parents=True)
            build.write_agricultural_readers()
            redirect = (legacy / "index.html").read_text(encoding="utf-8")
            self.assertIn("location.replace(", redirect)
            self.assertIn("location.hash", redirect)
            self.assertFalse((legacy / "texts.js").exists())
            for slug, original in self.books.items():
                with self.subTest(slug=slug):
                    route = f"reference/{slug}"
                    self.assertIn(route, build.PUBLIC_REFERENCE_ROUTES)
                    self.assertIn(f'href="../{route}/"', resources)
                    self.assertIn(slug, redirect)
                    reader = reference / slug
                    html = (reader / "index.html").read_text(encoding="utf-8")
                    self.assertIn(f'rel="canonical" href="{build.origin_url(route)}"', html)
                    self.assertIn(f'data-work="{slug}"', html)
                    self.assertIn(original["meta"]["series"], html)
                    self.assertNotIn('role="tab"', html)
                    self.assertNotIn("location.replace(", html)
                    self.assertIn('src="text.js?', html)
                    script = (reader / "text.js").read_text(encoding="utf-8")
                    data = script.split(";\n", 1)[0].removeprefix("const installments = ")
                    parts = json.loads(data)
                    self.assertIn(f'data-ndl="{original["meta"]["ndl"]}"', html)
                    self.assertIn('id="show-scan"', html)
                    images = [clause[2] for p in parts for s in p["sections"]
                              for row in s["paragraphs"] for passage in row for clause in passage[2]]
                    # Nitobe's last passage starts on p. 453 and continues on p. 454.
                    expected = {"nogyo-zensho": (2, 202), "nogyo-honron": (3, 241),
                                "nosei-honron": (11, 105)}
                    self.assertEqual((min(images), max(images)), expected[slug])
                    self.assertEqual([p["name"] for p in parts],
                                     [p["name"] for p in original["parts"]])

    def test_glossary_and_popup_keys_are_unique(self):
        for slug, book in self.books.items():
            keys = list(book["glossary"]) + [note["native"] for note in book["names"]]
            self.assertEqual(len(keys), len(set(keys)), slug)

    def test_crop_heading_supplies_a_glossary_entry(self):
        book = self.books["nogyo-zensho"]
        sections = {section["heading"]: section for part in book["parts"]
                    for section in part["sections"]}
        # The printed title and the spelling in the instructions differ.
        self.assertTrue(book["glossary"]["蘿蔔"]["crop"])
        self.assertIn("大根", book["glossary"]["蘿蔔"]["forms"])
        clauses = sections["蘿蔔"]["paragraphs"][0][0][2]
        self.assertIn("大根", "".join(ja for _, ja in clauses))

    def test_kanbun_and_its_gloss_keep_separate_clause_links(self):
        book = self.books["nosei-honron"]
        row = book["parts"][0]["sections"][0]["paragraphs"][0]
        self.assertEqual(row[0][2][1], ["“Small as our domain is,", "弊藩土地雖㆑小、"])
        self.assertEqual(row[0][2][3], ["it would measure nearly fifty ri on a side.", "將方五十里"])
        # The next passage remains at p1-01-2 regardless of the clause count.
        self.assertTrue(row[1][2][0][0].startswith("“The difficulty"))

    def test_both_agricultural_reformers_get_their_own_note(self):
        book = self.books["nogyo-honron"]
        paragraphs = [row for section in book["parts"][2]["sections"]
                      for row in section["paragraphs"]]
        first, _, clauses, *_ = paragraphs[65][1]
        en, ja = next(pair for pair in clauses if "シンクレール" in pair[1])
        cards = book["names"]
        pair = annotate(en, ja, first, patterns(cards))
        matched = {cards[i]["name"]: en[a:b] for a, b, i in pair[3]}
        self.assertEqual(matched["Arthur Young"], "Arthur Young")
        self.assertEqual(matched["Sir John Sinclair"], "Sir John Sinclair")

    def test_nitobe_peerage_appendix(self):
        book = self.books["nogyo-honron"]
        notes = book["names"]
        regexes = patterns(notes)
        appendix = book["parts"][8]["sections"][-1]
        clauses = [pair for row in appendix["paragraphs"] for passage in row for pair in passage[2]]
        for source, reading in [("米人某氏", "an American"), ("百七男爵", "107"),
                                ("四五十年前", "forty or fifty years")]:
            self.assertIn(reading, next(en for en, ja in clauses if source in ja))
        for source, title in [("カブール伯", "Camillo Benso, Count of Cavour"),
                              ("Turnip Townshend", "Charles Townshend"),
                              ("佛相Richelieu", "Cardinal Richelieu"),
                              ("Tocqueville", "Alexis de Tocqueville")]:
            en, ja = next(pair for pair in clauses if source in pair[1])
            spans = annotate(en, ja, None, regexes)
            self.assertIn(title, [notes[i]["name"] for _, _, i in spans[3]])


if __name__ == "__main__":
    unittest.main()
