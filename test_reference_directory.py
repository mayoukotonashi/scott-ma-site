"""Coverage of the work directory, legacy links and the Nōgyōshi selection."""

import json
import re
import unittest

import build


def edition(slug):
    path = build.SOURCE / "editions" / f"{slug}.json"
    return json.loads(path.read_text(encoding="utf-8"))


def text_of(section):
    return "".join(ja for _, row in section["rows"] for _, ja in row)


class ReferenceDirectoryTest(unittest.TestCase):
    def test_every_reader_listed_once(self):
        page = (build.SOURCE / "pages/resources.html").read_text(encoding="utf-8")
        for route in build.PUBLIC_REFERENCE_ROUTES:
            with self.subTest(route=route):
                self.assertEqual(page.count(f'href="../{route}/"'), 1)

    def test_each_romanized_title_has_a_date(self):
        page = (build.SOURCE / "pages/resources.html").read_text(encoding="utf-8")
        entries = re.findall(r'<a [^>]*href="../reference/([^/]+)/"><span><i>(.*?)</i>(.*?)</a>', page)
        self.assertEqual({slug for slug, _, _ in entries},
                         {*build.MEIJI_READERS, *build.AGRICULTURAL_READERS, "chisetsu"})
        for slug, title, rest in entries:
            with self.subTest(slug=slug):
                self.assertRegex(rest, r'^ <span class="work-date"[^>]*>\((?:c\. )?\d{4}(?:–\d{4})?\)</span>')
                if slug == "keizairoku":
                    self.assertEqual(title, "Keizairoku")
                    self.assertIn("(1729)", rest)

    def test_original_passage_numbers(self):
        for old, new, moved in [
            ("shoka-sonjuku", "shiki-shichisoku", 1),
            ("gakko-mondo", "bunbu-ichizu-no-setsu", 2),
            ("gakusei-ikensho", "yazawa-kenmotsu", 4),
        ]:
            with self.subTest(slug=old):
                book = edition(old)
                data = build.reader_history(old, book)
                links = json.loads(data.removeprefix("const movedWork = ").strip(";\n"))
                self.assertEqual(links["target"], new)
                self.assertEqual(links["parts"], [moved])
                here = [p.get("linkNumber", i) for i, p in enumerate(book["parts"], 1)]
                self.assertCountEqual(here + links["parts"], range(1, len(here) + 2))
                self.assertTrue(set(links["terms"]).isdisjoint(book["glossary"]))
                self.assertEqual(set(links["terms"]) | book["glossary"].keys(),
                                 edition(new)["glossary"].keys() | book["glossary"].keys())
                self.assertIn(f'"{old}"', build.reader_history(new, edition(new)))

    def test_print_and_manuscript(self):
        book = edition("nogyoshi")
        colonial, public, germany, opening = book["parts"]
        for part, start, end in [(colonial, 14, 22), (public, 22, 30)]:
            pages = [n for s in part["sections"] for n, _ in s["rows"]]
            self.assertEqual(pages, sorted(pages))
            self.assertEqual(set(pages), set(range(start, end + 1)))
            self.assertEqual(len(part["sections"]), 19)
            self.assertEqual(part["pageLabel"], "p. ")
        self.assertIn("農科大學學田地", public["sections"][-1]["rows"][-1][1][-2][1])
        prussia, draft, overseas = germany["sections"]
        self.assertEqual([{n for n, _ in s["rows"]} for s in (prussia, draft, overseas)],
                         [{24}, {45, 46}, {46}])
        self.assertIn("二百五十億", text_of(prussia))
        self.assertIn("25,000,000 Thaler", text_of(draft))
        self.assertIn("膠州灣", text_of(overseas))
        printed, manuscript = opening["sections"]
        self.assertEqual(printed["rows"][0][1][0][1], "人類の世に生存するや、")
        self.assertEqual(manuscript["rows"][0][1][0][1], "人類ノ世ニ生存スルヤ")
        self.assertNotIn("drive.google.com", json.dumps(book))
        self.assertFalse(book["meta"].get("ndl"))
