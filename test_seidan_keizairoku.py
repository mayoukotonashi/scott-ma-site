"""Coverage and citation checks for the two 1894 statecraft editions."""

import json
from pathlib import Path
import unittest


def read(slug):
    path = Path(__file__).parent / "src/editions" / f"{slug}.json"
    return json.loads(path.read_text(encoding="utf-8"))


def phrases(edition):
    """Use the reader's one-based part, paragraph and phrase addresses."""
    for i, part in enumerate(edition["parts"], 1):
        paragraph = 0
        for section in part["sections"]:
            for image, pairs in section["rows"]:
                paragraph += 1
                for j, (english, original) in enumerate(pairs, 1):
                    yield f"p{i}-{paragraph:02d}-{j}", image, english, original


class StatecraftTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.seidan = read("seidan")
        cls.keizairoku = read("keizairoku")

    def test_scan_coverage(self):
        # Each of these scans contains one repeated spread.
        for edition, first, last, duplicate, closing in [
            (self.seidan, 9, 173, 122, "自身老眼惡筆にて認め侍るなり、"),
            (self.keizairoku, 4, 218, 195, "則ち易道を知れるなり、"),
        ]:
            with self.subTest(book=edition["meta"]["short"]):
                items = list(phrases(edition))
                images = {image for _, image, _, _ in items}
                self.assertEqual(images, set(range(first, last + 1)) - {duplicate})
                self.assertTrue(items[-1][-1].endswith(closing))

    def test_concepts_and_name_cards_have_distinct_keys(self):
        for edition in (self.seidan, self.keizairoku):
            keys = list(edition["glossary"]) + [card["native"] for card in edition["names"]]
            self.assertEqual(len(keys), len(set(keys)))

    def test_specialization_in_music_and_education(self):
        matches = [(ref, page, en) for ref, page, en, ja in phrases(self.keizairoku) if "專門" in ja]
        self.assertEqual([(ref, page) for ref, page, _ in matches], [
            ("p3-119-5", 42), ("p7-83-2", 136), ("p7-84-3", 137), ("p7-84-4", 137)
        ])
        self.assertIn("court musicians", matches[0][2])
        self.assertIn("transmitting its occupation", matches[-1][2])
        self.assertEqual(self.keizairoku["glossary"]["專門"]["reading"], "senmon")

    def test_sorai_on_the_division_of_scholarly_work(self):
        # The 1894 list differs from the 1868 printing discussed in Edition.
        section = self.seidan["parts"][3]["sections"][65]
        page, pairs = section["rows"][0]
        self.assertEqual(page, 172)
        self.assertIn("詩文章律和學兵學數學書學", pairs[0][1])
        self.assertIn("some eight fields", pairs[0][0])
        passages = {ref: (en, ja) for ref, _, en, ja in phrases(self.seidan)}
        en, ja = passages["p4-235-1"]
        self.assertIn("children", en)
        self.assertIn("子供", ja)
        self.assertIn("all-purpose pill", passages["p3-192-6"][0])
