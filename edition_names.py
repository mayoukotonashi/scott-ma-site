"""Match editorial notes to both halves of an aligned phrase at build time."""

import hashlib
import json
import re


def add_renkan_notes(edition, path):
    """Keep editorial additions separate from the transcription and its translation."""
    extra = json.loads(path.read_text(encoding="utf-8"))
    changes = extra["phrases"].copy()
    for part in edition["parts"] + edition["notebooks"]:
        for section in part["sections"]:
            for page, phrases in section["rows"]:
                for i, phrase in enumerate(phrases, 1):
                    ref = f"{page}-{i}"
                    edit = changes.pop(ref, None)
                    if edit:
                        base = hashlib.sha256("\0".join(phrase).encode()).hexdigest()[:16]
                        if base != edit["base"]:
                            raise ValueError(f"Recheck revised passage {ref} against the new source")
                        phrase[:] = [edit.get("en", phrase[0]), edit.get("ja", phrase[1])]
    if changes:
        raise ValueError(f"Missing passages {list(changes)}")
    edition["paragraphs"] = extra["paragraphs"]
    edition["glossary"].update(extra["newTerms"])
    cards = {card["native"]: card for card in edition["names"]}
    for key, changes in extra["revisions"].items():
        cards[key].update(changes)
    edition["names"].extend(extra["entries"])
    for key, changes in extra["terms"].items():
        edition["glossary"][key].update(changes)
    meta = edition["meta"]
    meta["reading_label"] = "Show ruby and small-print notes"
    meta["intro"] = meta["intro"].replace("Select a phrase to highlight both columns and copy its link.", "Select a phrase to highlight both columns. Its number copies a link to that phrase.")
    meta["notes"] += '<p>Small glosses set beside individual words in the print appear above them as ruby where transcribed. These include Japanese translations as well as readings. A link at the end of each phrase identifies its counterpart in both columns. Both layers of transcription are still being checked against the print.</p>'
    meta["intro"] = meta["intro"].replace("a dotted name", "a dotted name, title or allusion")
    meta["notes"] = meta["notes"].replace("Names and terms", "Names, works and debates").replace(
        "Name matches require an identification in both columns.", extra["editorial"])



def patterns(entries):
    """Restrict ambiguous names by requiring a match in each language."""
    return [
        (re.compile(r"\b(?:" + entry.get("en", re.escape(entry["name"])) + r")\b"),
         re.compile(entry.get("ja", re.escape(entry["native"]))),
         entry.get("sourceOnlyOK", False), entry.get("pages"))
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
    for index, (english, original, allow_source, pages) in enumerate(names):
        if pages is not None and page not in pages:
            continue
        matches = list(english.finditer(en))
        if not matches and not allow_source:
            continue
        refs = list(original.finditer(plain))
        if refs:
            candidates.append((index, matches, refs, allow_source))
    if candidates:
        # Prefer a full name over a surname or part of a longer title.
        candidates.sort(key=lambda item: -max((len(m[0]) for m in item[1]), default=0))
        spans = [[], []]
        for index, matches, refs, allow_source in candidates:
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
            if all(available) or (allow_source and available[1]):
                for side in (0, 1):
                    spans[side].extend(available[side])
        phrase.extend(sorted(side) for side in spans)
    return phrase
