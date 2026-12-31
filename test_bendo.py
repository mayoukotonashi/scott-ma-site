"""Protect the printed folios and the links cited in the Bendō reader."""
import json
import unittest

import build


class BendoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = build.SOURCE / "editions/bendo.json"
        cls.reader = json.loads(path.read_text(encoding="utf-8"))
        part, = cls.reader["parts"]
        cls.sections = part["sections"]
        cls.rows = [row for section in cls.sections for row in section["rows"]]

    def test_printed_pages_and_sections(self):
        self.assertIn("bendo", build.MEIJI_READERS)
        self.assertEqual(self.reader["meta"]["ndl"], "1913029")
        self.assertEqual(len(self.sections), 25)
        pages = [page for page, phrases in self.rows]
        self.assertEqual(pages, sorted(pages))
        self.assertEqual(set(pages), set(range(1, 18)))
        self.assertEqual(self.rows[0][1][0][1].strip(), "辨道")
        self.assertEqual([ja for en, ja in self.rows[-1][1]], ["享保丁酉秋七月望", "物茂卿"])

    def test_phrase_links(self):
        page, phrases = self.rows[55]
        self.assertEqual(page, 10)
        self.assertIn(self.rows[55], self.sections[13]["rows"])
        self.assertEqual([ja for en, ja in phrases[1:6]], [
            "祇如君子不器。", "仁人之謂也。", "君相之器也。",
            "比諸匠者與醫焉。", "或謂可舟可車者。萬萬無此理矣。",
        ])
        self.assertIn("#p1-56-2", self.reader["meta"]["shortcuts"])
        self.assertIn("#p1-56-4", self.reader["meta"]["notes"])
        self.assertEqual(self.rows[90][0], 16)
        self.assertTrue(self.rows[90][1][3][1].startswith("陽明訓正。"))

    def test_references(self):
        names = {n["native"]: n for n in self.reader["names"]}
        self.assertEqual(names["君子不器"]["link"][1], "../four-books/#analects-2-12")
        self.assertEqual(names["可舟可車"]["link"][1], "../gakusoku/#p1-36-3")
        self.assertEqual(names["君相之器"]["link"][1], "../seidan/#p3-69-2")
        for _, phrases in self.rows:
            for en, ja in phrases:
                self.assertTrue(en.strip() and ja.strip())
                self.assertNotRegex(ja, "[a-zA-Z0-9]")
                self.assertNotIn("...", en)
                self.assertNotIn("…", en)
