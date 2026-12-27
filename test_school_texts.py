"""Source boundaries, alignment, and glossary checks for the school texts."""

import json
import unittest

import build
from edition_names import annotate, patterns


# The two Shōin pieces are in different collections within a single volume.
SOURCES = {
    "jukusei": ("949195", {164, 165, 166, 167, 168}),
    "gakusei-ikensho": ("949396", set(range(126, 132))),
    "gakko-mondo": ("993507", set(range(35, 41))),
    "yazawa-kenmotsu": ("949396", {131, 132}),
    "bunbu-ichizu-no-setsu": ("993507", {40, 41, 42}),
    "shiki-shichisoku": ("754748", {200, 201}),
    "shoka-sonjuku": ("754748", {246, 247}),
}


def rows(part):
    for section in part["sections"]:
        yield from section["rows"]


def text(part):
    return "".join(ja for _, phrases in rows(part) for _, ja in phrases)


class SchoolTextsTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.books = {
            slug: json.loads((build.SOURCE / "editions" / f"{slug}.json").read_text(encoding="utf-8"))
            for slug in SOURCES
        }

    def test_sources_and_index(self):
        resources = (build.SOURCE / "pages/resources.html").read_text(encoding="utf-8")
        for slug, book in self.books.items():
            with self.subTest(slug=slug):
                self.assertIn(f"reference/{slug}", build.PUBLIC_REFERENCE_ROUTES)
                self.assertIn(f'href="../reference/{slug}/"', resources)
                pid, spreads = SOURCES[slug]
                self.assertEqual(book["meta"]["ndl"], pid)
                images = [img for part in book["parts"] for img, _ in rows(part)]
                self.assertEqual(set(images), spreads)
                self.assertEqual(images, sorted(images))
                keys = list(book["glossary"]) + [card["native"] for card in book["names"]]
                self.assertEqual(len(keys), len(set(keys)))

    def test_baien_includes_both_additions_after_signature(self):
        rules, = self.books["jukusei"]["parts"]
        printed = text(rules)
        _, additions = printed.split("三浦晋識")
        self.assertIn("同四年丁亥", additions)
        self.assertIn("罰錢百二十銅", additions)
        self.assertIn("安永三年甲午五月", additions)
        self.assertTrue(additions.endswith("一錢も其身たづさへ申間敷事。"))

    def test_shozan_policy_and_rules_are_separate(self):
        letter, = self.books["yazawa-kenmotsu"]["parts"]
        _, policy, rules = self.books["gakusei-ikensho"]["parts"]
        for part in (policy, rules):
            self.assertEqual(text(part).count("一、"), 10)
        self.assertIn("天元術は幾月", text(policy))
        self.assertIn("學堂中猥に膝を組", text(rules))
        self.assertIn("自己の修行專一", text(letter))

    def test_shonan_two_senses_of_bunbu(self):
        book = self.books["bunbu-ichizu-no-setsu"]
        dialogue, = self.books["gakko-mondo"]["parts"]
        essay, = book["parts"]
        self.assertIn("文武", book["glossary"])
        self.assertIn("三職", text(dialogue))
        self.assertTrue(text(dialogue).endswith("橫井時存書。"))
        self.assertTrue(text(essay).endswith("橫井時存拜。"))
        cards = book["names"]
        names = patterns(cards)
        matches = []
        for image, phrases in rows(essay):
            for en, ja in phrases:
                pair = annotate(en, ja, image, names)
                if len(pair) > 3:
                    matches.extend((image, ja[a:b]) for a, b, i in pair[4]
                                   if cards[i]["native"] == "文王・武王")
        self.assertEqual(matches, [(40, "文武")])

    def test_shoin_seven_rules_and_monthly_grades(self):
        book = self.books["shoka-sonjuku"]
        rules, = self.books["shiki-shichisoku"]["parts"]
        school, = book["parts"]
        self.assertEqual(book["meta"]["jp_label"], "漢文")
        self.assertEqual(text(rules).count("一、"), 7)
        self.assertIn("約爲三端", text(rules))
        self.assertIn("曰進德、曰專心、是爲上等", text(school))
        self.assertTrue(text(school).endswith("吉田矩方撰。"))


if __name__ == "__main__":
    unittest.main()
