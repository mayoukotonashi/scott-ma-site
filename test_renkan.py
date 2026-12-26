"""Editorial and link checks for the two versions of Nishi's lectures."""

import json
from pathlib import Path
import unittest

from edition_names import annotate, patterns


class RenkanTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = Path(__file__).parent / "src/editions/hyakugaku-renkan.json"
        edition = json.loads(path.read_text(encoding="utf-8"))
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
