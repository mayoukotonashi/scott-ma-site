"""Source boundaries, reader navigation and the two neighboring citations in Nitobe."""

import json
import re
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
    "komo-yowa": ("1155507", 143, 263, "寅重書、"),
    "ryukonroku": ("754748", 566, 571, "二十一回猛士"),
    "yushuroku": ("1155488", 337, 349, "丙辰十二月五日跋、"),
}


class BakumatsuTest(unittest.TestCase):
    def test_yushuroku_land_and_water_routes(self):
        book = edition("yushuroku")
        rows = [pairs for section in book["parts"][2]["sections"] for _, pairs in section["rows"]]
        cards = book["names"]
        regexes = patterns(cards)
        hits = {}
        for en, ja in rows[13]:
            spans = annotate(en, ja, None, regexes)
            if len(spans) > 3:
                self.assertEqual({i for _, _, i in spans[3]}, {i for _, _, i in spans[4]})
                hits.update({en[a:b]: cards[i]["native"] for a, b, i in spans[3]})
        for name, original in [("Tōkaidō", "東海"), ("Tōkai", "東海"),
                               ("Tōsandō", "東山"), ("Tōsan", "東山"),
                               ("Engishiki", "延喜式"), ("San’in", "山陰"),
                               ("Hokuriku", "北陸"), ("Tsuruga", "敦賀津"),
                               ("Shiotsu", "鹽津"), ("Ōtsu", "大津")]:
            self.assertEqual(hits[name], original)

    def test_names_with_same_translation_use_the_original(self):
        cards = edition("komo-yowa")["names"]
        regexes = patterns(cards)
        for en, ja, key in [("Zhou", "紂", "紂"), ("Zhou", "周", "周"),
                            ("Tang", "唐", "唐"), ("Tang", "湯", "湯"),
                            ("Song", "宋王", "宋國"), ("Song", "宋儒", "宋")]:
            with self.subTest(original=ja):
                result = annotate(en, ja, None, regexes)
                self.assertEqual([cards[i]["native"] for _, _, i in result[3]], [key])

    def test_popup_links_to_parallel_readings(self):
        cards = build.reader_name_cards(edition("shiki-shichisoku")["names"])
        self.assertEqual(next(card[4][1] for card in cards if card[1] == "死而後已"),
                         "../four-books/#analects-8-7")

    def test_source_sequence_and_endings(self):
        for slug, (pid, first, last, ending) in SOURCES.items():
            with self.subTest(slug=slug):
                book = edition(slug)
                self.assertEqual(book["meta"]["ndl"], pid)
                rows = [row for p in book["parts"] for s in p["sections"] for row in s["rows"]]
                expected = set(range(first, last + 1))
                if slug == "komo-yowa":
                    # The printed contents intervene between the preface and lectures.
                    expected.difference_update(range(144, 149))
                self.assertEqual({n for n, _ in rows}, expected)
                self.assertEqual([n for n, _ in rows], sorted(n for n, _ in rows))
                self.assertTrue(rows[-1][1][-1][1].endswith(ending))
                for _, phrases in rows:
                    for en, ja in phrases:
                        self.assertTrue(en.strip() and ja.strip())
                        self.assertNotRegex(ja, "[〓�]")
                keys = list(book["glossary"]) + [card["native"] for card in book["names"]]
                self.assertEqual(len(keys), len(set(keys)))

    def test_glossary_expressions_compile(self):
        for slug in SOURCES:
            for key, entry in edition(slug)["glossary"].items():
                with self.subTest(slug=slug, term=key):
                    if entry.get("cue"):
                        re.compile(entry["cue"])

    def test_shoin_covers_the_mencius_in_order(self):
        parts = edition("komo-yowa")["parts"]
        chapters = [cite for p in parts for s in p["sections"] for cite in s.get("mencius", [])]
        # A lecture can cover several chapters, or continue under a new heading.
        counts = [(7, 16), (9, 14), (5, 10), (28, 33), (9, 9), (20, 16), (46, 38)]
        expected = [f"{book}{half}.{n}" for book, halves in enumerate(counts, 1)
                    for half, count in zip("AB", halves) for n in range(1, count + 1)]
        self.assertEqual(list(dict.fromkeys(chapters)), expected)

    def test_zeng_xi_names_do_not_share_a_note(self):
        book = edition("komo-yowa")
        cards = book["names"]
        regexes = patterns(cards)
        for original in ("曾西", "曾晳"):
            en, ja = next((en, ja) for p in book["parts"] for s in p["sections"]
                          for _, pairs in s["rows"] for en, ja in pairs
                          if "Zeng Xi" in en and original in ja)
            spans = annotate(en, ja, None, regexes)
            self.assertEqual([cards[i]["native"] for a, b, i in spans[3] if en[a:b] == "Zeng Xi"],
                             [original])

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

    def test_nitobe_baron_and_hirsch_have_distinct_evidence(self):
        names = edition("nogyo-honron")["names"]
        regexes = patterns(names)
        for en, ja, expected, source in [
            ("Baron", "バロン氏", "Baron", "839312/1/144"),
            ("Baron Hirsch", "ヒルシユ男", "Baron Maurice de Hirsch", "north-american-review"),
        ]:
            result = annotate(en, ja, None, regexes)
            for spans in result[3:]:
                self.assertEqual([names[i]["name"] for _, _, i in spans], [expected])
                self.assertIn(source, names[spans[0][2]]["link"][1])
