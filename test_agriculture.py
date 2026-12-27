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

    def test_nitobe_rural_customs_references(self):
        book = self.books["nogyo-honron"]
        cards = book["names"]
        regexes = patterns(cards)
        chapter = book["parts"][7]
        rows = [row for section in chapter["sections"] for row in section["paragraphs"]]

        def clauses(number):
            return [clause for passage in rows[number - 1] for clause in passage[2]]

        for number, source, reading, title in [
            (113, "志賀理齋", "Shiga Risai", "Shiga Risai"),
            (113, "三省錄", "Sanseiroku", "Sanseiroku"),
            (118, "分度法", "bundō method", "Bundō method"),
            (123, "農家訓", "Nōkakun", "Nōkakun"),
            (125, "愛爾蘭", "Ireland", "Ireland"),
            (135, "Gangs", "gangs", "Agricultural gangs"),
            (143, "第四章參觀", "consult Chapter IV", "Chapter IV"),
            (145, "徂徠", "Ogyū Sorai", "Ogyū Sorai"),
            (148, "ゴツス", "Goths", "Goths"),
            (150, "メヌ", "Laws of Manu", "Laws of Manu"),
            (151, "玄同陳人", "Gendō Chinjin", "Kyokutei Bakin"),
            (151, "靑砥藤綱模稜案", "Aoto Fujitsuna moryōan", "Aoto Fujitsuna moryōan"),
        ]:
            with self.subTest(paragraph=number, name=title):
                en, ja = next(pair for pair in clauses(number) if source in pair[1])
                spans = annotate(en, ja, None, regexes)
                for text, side, phrase in [(en, 3, reading), (ja, 4, source)]:
                    self.assertIn((title, phrase), [(cards[i]["name"], text[a:b])
                                                   for a, b, i in spans[side]])
        for number, original, english in [
            (111, "木綿蝙蝠傘", "Western-style umbrellas"),
            (118, "學者の口に說かれ、書に著はされて", "in speech and in writing"),
            (127, "牛酪", "butter"),
            (135, "隊の義", "troops"),
            (151, "卷三、四", "vols. 3 and 4"),
        ]:
            self.assertIn(english, next(en for en, ja in clauses(number) if original in ja))
        self.assertEqual(rows[117][0][:2], [271, 272])
        self.assertEqual(next(c["link"][1] for c in cards if c["native"] == "第四章參觀"), "#part-5")

    def test_nitobe_citations_in_both_columns(self):
        book = self.books["nogyo-honron"]
        notes = book["names"]
        regexes = patterns(notes)
        for part, number, name, source, reading in [
            (8, 187, "王禎", "王禎", "Wang Zhen"),
            (8, 187, "文帝", "文帝", "Emperor Wen of Han"),
            (8, 187, "賈誼", "賈誼", "Jia Yi"),
            (8, 187, "謁者", "謁者㆒", "court envoys"),
            (9, 2, "呂覽", "呂覽", "Ryoran"),
            (9, 2, "上農篇", "上農篇", "Giving Farming First Place"),
            (10, 142, "蘇格蘭", "蘇格蘭", "Scottish"),
            (11, 21, "蘇格蘭", "蘇格蘭", "Scotland"),
            (11, 21, "ラムーゼー", "ラムゼー", "Allan Ramsay"),
            (11, 21, "バルンス", "ブルンス", "Robert Burns"),
            (11, 22, "バルンス", "ブルレス", "Burns"),
        ]:
            with self.subTest(part=part, paragraph=number, source=source):
                rows = [r for s in book["parts"][part - 1]["sections"] for r in s["paragraphs"]]
                en, ja = next(pair for passage in rows[number - 1] for pair in passage[2]
                              if source in pair[1])
                spans = annotate(en, ja, None, regexes)
                index = next(i for i, card in enumerate(notes) if card["native"] == name)
                self.assertIn(reading, [en[a:b] for a, b, i in spans[3] if i == index])
                self.assertIn(source, [ja[a:b] for a, b, i in spans[4] if i == index])
                self.assertTrue(notes[index]["link"][1].startswith("https://"))

    def test_nitobe_irish_place_names_and_dairy_terms(self):
        book = self.books["nogyo-honron"]
        for part in book["parts"]:
            for section in part["sections"]:
                for row in section["paragraphs"]:
                    for passage in row:
                        for en, ja in passage[2]:
                            if "愛爾蘭" in ja or "愛蘭" in ja:
                                self.assertRegex(en, r"\b(Ireland|Irish)\b", ja)
                            self.assertNotIn("牛路", ja)
                            if "牛酪" in ja:
                                self.assertIn("butter", en)
                            if "乾酪" in ja:
                                self.assertIn("cheese", en)


if __name__ == "__main__":
    unittest.main()
