"""Match editorial notes to both halves of an aligned phrase at build time."""

import re


def patterns(entries):
    """Restrict ambiguous names by requiring a match in each language."""
    return [
        (re.compile(r"\b(?:" + entry.get("en", re.escape(entry["name"])) + r")\b"),
         re.compile(entry.get("ja", re.escape(entry["native"]))))
        for entry in entries
    ]


def reading_text(value):
    """Offsets for annotated editions refer to visible base text, as in reader.js."""
    value = re.sub(r"\[([^|\]]+)\|[^\]]+\]", r"\1", value)
    return re.sub("《(.*?)》", r"\1", value.replace("|", ""))


def annotate(en, ja, page, names):
    phrase = [en, ja, page]
    if not names:
        return phrase
    if "|" in en or "|" in ja or "《" in en or "《" in ja:
        en, ja = reading_text(en), reading_text(ja)
    # Match continuous words across kaeriten. Store code-point offsets in the
    # unmodified string, including any attached marks in the highlighted span.
    starts = [i for i, c in enumerate(ja) if not 0x3190 <= ord(c) <= 0x319F]
    plain = "".join(ja[i] for i in starts)
    starts.append(len(ja))
    candidates = []
    for index, (english, original) in enumerate(names):
        matches = list(english.finditer(en))
        if not matches:
            continue
        refs = list(original.finditer(plain))
        if refs:
            candidates.append((index, matches, refs))
    if candidates:
        # Prefer a full name over a surname or part of a longer title.
        candidates.sort(key=lambda item: -max(len(m[0]) for m in item[1]))
        spans = [[], []]
        for index, matches, refs in candidates:
            available = [[], []]
            for side, found in enumerate((matches, refs)):
                for match in found:
                    a, b = match.span()
                    if a == b:
                        raise ValueError(f"Empty match for name {index}")
                    if side:
                        a, b = starts[a], starts[b]
                    if not any(a < end and b > start for start, end, _ in spans[side]):
                        available[side].append([a, b, index])
            # A longer name may already have claimed all matches on one side.
            if all(available):
                for side in (0, 1):
                    spans[side].extend(available[side])
        phrase.extend(sorted(side) for side in spans)
    return phrase
