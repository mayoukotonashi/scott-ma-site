"""Editorial and link checks for the two versions of Nishi's lectures."""

import json
from pathlib import Path
import unittest

from edition_names import add_renkan_notes, annotate, patterns, reading_text


class RenkanTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(__file__).parent / "src/editions/hyakugaku-renkan.json"
        edition = json.loads(path.read_text(encoding="utf-8"))
        add_renkan_notes(edition, path.with_name("renkan-references.json"))
        cls.breaks = edition["paragraphs"]
        cls.glossary = edition["glossary"]
        cls.cards = edition["names"]
        cls.patterns = patterns(cls.cards)
        cls.pages = {
            page: phrases
            for text in ("parts", "notebooks")
            for part in edition[text]
            for section in part["sections"]
            for page, phrases in section["rows"]
        }

    def test_glossary_keys_identify_one_entry(self):
        keys = list(self.glossary) + [card["native"] for card in self.cards]
        self.assertEqual(len(keys), len(set(keys)))

    def test_two_families_in_both_accounts(self):
        for page, number in [(18, 4), (48, 9)]:
            en, ja = self.pages[page][number - 1]
            pair = annotate(en, ja, page, self.patterns)
            for side, expected in enumerate([["Sugawara", "Ōe"], ["菅" if page == 18 else "管", "江"]]):
                names = [pair[side][a:b] for a, b, i in pair[3 + side]
                         if self.cards[i]["native"] in ("菅原氏", "大江氏")]
                self.assertEqual(names, expected)
        # The abbreviations only stand for these families in the paired expression.
        self.assertEqual(len(annotate("Sugawara and Ōe", "菅と江", 0, self.patterns)), 3)

    def test_loanwords_match_the_parallel_account_and_notebook(self):
        for number, word in [(3, "negative result"), (4, "negative knowledge")]:
            en, ja = self.pages[30][number - 1]
            self.assertIn(word, en.lower())
            headword = next(k for k in self.glossary if k in ja and "ネカチフ" in k)
            self.assertIn(word, self.glossary[headword]["forms"])
            for page, phrase in [(61, 9), (322, 2)]:
                self.assertIn(word, self.pages[page][phrase - 1][1])

    def test_esteeming_the_past_is_distinct_from_a_period(self):
        self.assertNotEqual(self.glossary["尚古"]["reading"], self.glossary["上古"]["reading"])
        for page, number in [(15, 1), (45, 9)]:
            en, ja = self.pages[page][number - 1]
            self.assertIn("尚古", ja)
            self.assertIn("reverence for antiquity", en.lower())

    def test_paragraphs_and_readings(self):
        self.assertIn("14-6", self.breaks)
        for ref in self.breaks:
            page, number = map(int, ref.split("-"))
            self.assertTrue(0 < number <= len(self.pages[page]), ref)
        self.assertIn("science and art", self.pages[14][5][0].lower())
        self.assertIn("[speculation|觀想]", self.pages[14][4][1])
        self.assertNotIn("觀想", reading_text(self.pages[14][4][1]))

    def test_writing_across_time_and_place(self):
        self.assertNotIn("…", self.pages[16][8][0])
        self.assertIn("文學は學術にあらす", self.pages[16][25][1])
        for page, first, converse in [(16, 10, 13), (47, 2, 3)]:
            en, ja = self.pages[page][first - 1]
            self.assertIn("今日より古へに通し", ja)
            self.assertRegex(en, r"we who live today.*the past.*the world over")
            en, ja = self.pages[page][converse - 1]
            self.assertRegex(en, r"future generations.*our own time.*people elsewhere.*about us")
            pair = annotate(en, ja, page, self.patterns)
            for side in (0, 1):
                actors = [pair[side][a:b] for a, b, i in pair[3 + side]
                          if self.cards[i]["native"] == "をして…しむ"]
                self.assertEqual(len(actors), 2, (page, actors))
        en, ja = self.pages[314][1]
        self.assertRegex(ja, r"第一.*今ヨリ古.*第二.*後來ヲシテ.*第三.*天下四海ノ彼.*第四.*我ヲ知")
        self.assertNotIn("Four periods", en)

    def test_names_in_both_accounts(self):
        for page, number, key in [(22, 7, "程子"), (53, 5, "中江藤樹"), (34, 15, "朱子"),
                                  (45, 11, "欲敏於行"), (14, 28, "王陽明")]:
            pair = annotate(*self.pages[page][number - 1], page, self.patterns)
            for side in pair[3:]:
                self.assertIn(key, [self.cards[i]["native"] for a,b,i in side], (page, number))
        self.assertNotIn("程伊川", self.pages[318][2][1])
        self.assertNotIn("Yingming", self.pages[32][11][0])
