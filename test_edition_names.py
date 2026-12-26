import unittest

from edition_names import annotate, patterns


class EditionNamesTest(unittest.TestCase):
    def test_marks_stay_attached_and_offsets_count_unicode_characters(self):
        names = patterns([{"name": "Zhou", "native": "周公"}])
        pair = annotate("Duke of Zhou", "𠀀周㆓公㆒。", 266, names)
        self.assertEqual(pair[3:], [[[8, 12, 0]], [[1, 5, 0]]])
        self.assertEqual(pair[1][1:5], "周㆓公㆒")

    def test_names_need_both_languages(self):
        names = patterns([{"name": "Yu", "native": "虞"},
                          {"name": "Yu the Great", "en": "Yu", "native": "禹"}])
        self.assertEqual(annotate("Yu", "虞", 266, names)[3:], [[[0, 2, 0]], [[0, 1, 0]]])
        self.assertEqual(annotate("Yu", "禹", 266, names)[3:], [[[0, 2, 1]], [[0, 1, 1]]])
        self.assertEqual(annotate("Yuan", "虞", 266, names), ["Yuan", "虞", 266])
        self.assertEqual(annotate("Yu", "周", 266, names), ["Yu", "周", 266])

    def test_longer_name_wins_on_both_sides(self):
        names = patterns([{"name": "Franklin", "native": "フランキリン"},
                          {"name": "Franklin Pierce", "native": "フランキリン、ピールス"}])
        pair = annotate("Franklin Pierce", "フランキリン、ピールス", 190, names)
        for text, spans in zip(pair[:2], pair[3:]):
            self.assertEqual(spans, [[0, len(text), 1]])

    def test_abbreviated_name_depends_on_context(self):
        names = patterns([{"name": "Duke of Zhou", "native": "周公", "ja": "周(?=孔)"}])
        pair = annotate("Duke of Zhou", "商周。周孔。", 266, names)
        self.assertEqual(pair[4], [[3, 4, 0]])


if __name__ == "__main__":
    unittest.main()
