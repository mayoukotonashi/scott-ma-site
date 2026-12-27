"""Source boundaries, reader navigation and the two neighboring citations in Nitobe."""

import json
import unittest

import build
from edition_names import annotate, patterns


def edition(slug):
    path = build.SOURCE / "editions" / f"{slug}.json"
    return json.loads(path.read_text(encoding="utf-8"))


SOURCES = {
    "kaibo-hassaku": ("949396", 136, 150, "かくはしるすもの也"),
    "seikenroku": ("1038089", 102, 112, "凡五十七條。"),
    "kaikoroku": ("754748", 162, 182, "三月十一日"),
    "ryukonroku": ("754748", 566, 571, "二十一回猛士"),
    "yushuroku": ("1155488", 337, 349, "丙辰十二月五日跋、"),
}


class BakumatsuTest(unittest.TestCase):
    def test_source_sequence_and_endings(self):
        for slug, (pid, first, last, ending) in SOURCES.items():
            with self.subTest(slug=slug):
                book = edition(slug)
                self.assertEqual(book["meta"]["ndl"], pid)
                rows = [row for p in book["parts"] for s in p["sections"] for row in s["rows"]]
                self.assertEqual(sorted(set(n for n, _ in rows)), list(range(first, last + 1)))
                self.assertEqual([n for n, _ in rows], sorted(n for n, _ in rows))
                self.assertTrue(rows[-1][1][-1][1].endswith(ending))
                for _, phrases in rows:
                    for en, ja in phrases:
                        self.assertTrue(en.strip() and ja.strip())
                        self.assertNotRegex(ja, "[〓�]")
                keys = list(book["glossary"]) + [card["native"] for card in book["names"]]
                self.assertEqual(len(keys), len(set(keys)))

    def test_numbered_sequences(self):
        policies = edition("kaibo-hassaku")["parts"][1]["sections"]
        reflections = [s for p in edition("seikenroku")["parts"] for s in p["sections"]][1:]
        for sections, count in [(policies, 8), (reflections, 57)]:
            self.assertEqual([s["title"].split(".")[0] for s in sections],
                             [str(n) for n in range(1, count + 1)])

    def test_retrospection_includes_later_material(self):
        parts = edition("kaikoroku")["parts"]
        view = parts[3]["sections"][-1]["diagram"]
        self.assertTrue((build.SOURCE / "reference/meiji" / view["file"]).is_file())
        voyage = "".join(ja for s in parts[-1]["sections"] for _, row in s["rows"] for _, ja in row)
        self.assertIn("三月廿七夜記", voyage)
        self.assertIn("投夷書", voyage)
        self.assertIn("別啓", voyage)
        self.assertIn("柿崎村海濱無人家處", voyage)

    def test_nitobe_separates_the_sources_for_nerves_and_vitality(self):
        book = edition("nogyo-honron")
        names = book["names"]
        regexes = patterns(names)
        pairs = [pair for s in book["parts"][5]["sections"] for row in s["paragraphs"]
                 for passage in row for pair in passage[2]]
        for form, name in [("プーフワト", "Walter Brewster Platt"), ("リル氏", "Wilhelm Heinrich Riehl"),
                           ("Neruenkaft", "Nervenkraft"), ("バロン氏", "Baron"), ("Nitacity", "Vitality")]:
            with self.subTest(form=form):
                en, ja = next(pair for pair in pairs if form in pair[1])
                spans = annotate(en, ja, 100, regexes)
                self.assertIn(name, {names[i]["name"] for _, _, i in spans[3]})
                if form in ("Neruenkaft", "Nitacity"):
                    self.assertTrue(any(form in ja[a:b] for a, b, _ in spans[4]))
