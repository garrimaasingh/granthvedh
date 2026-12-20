from __future__ import annotations

import re
from dataclasses import dataclass, field

# "Unit I", "UNIT -II:", "unit 3." ...
UNIT_PATTERN = re.compile(
    r"^\s*(?:UNIT|Unit|unit)\s*[-–:]?\s*([IVX]+|\d{1,2})\s*[:.\-–]?\s*(.*)$"
)

# "IT501 - Operating System", "Departmental Elective IT-503 (A) Theory of Computation"
SUBJECT_PATTERN = re.compile(
    r"^\s*((?:Departmental Elective|Open Elective|Departmental Lab)\s+)?"
    r"([A-Z]{2,4})\s*[-–]?\s*(\d{3})\s*(?:\(([A-C])\))?\s*[-–:]?\s*(.+?)\s*$"
)

# Trailing boilerplate that must not leak into the last unit.
STOP_PATTERN = re.compile(
    r"^\s*(References?|Reference Books?|Text Books?|Course Outcomes?|"
    r"Suggested List of Experiments?)\b",
    re.IGNORECASE,
)

ROMAN_VALUES = {
    "I": 1,
    "II": 2,
    "III": 3,
    "IV": 4,
    "V": 5,
    "VI": 6,
    "VII": 7,
    "VIII": 8,
    "IX": 9,
    "X": 10,
}


@dataclass
class ParsedUnit:
    number: int
    title: str
    description: str = ""
    topics: list[str] = field(default_factory=list)


@dataclass
class ParsedSection:
    title: str
    units: list[ParsedUnit] = field(default_factory=list)


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _unit_number(token: str) -> int | None:
    if token.isdigit():
        number = int(token)
        return number if number > 0 else None
    return ROMAN_VALUES.get(token.upper())


def split_topics(text: str) -> list[str]:
    """Split a unit paragraph into topics on commas/semicolons.

    Separators inside parentheses are preserved (e.g. "(ATM, ISDN, FRAME RELAY)").
    """
    parts: list[str] = []
    current: list[str] = []
    depth = 0

    for char in text:
        if char == "(":
            depth += 1
        elif char == ")" and depth > 0:
            depth -= 1
        if char in ",;" and depth == 0:
            parts.append("".join(current))
            current = []
        else:
            current.append(char)
    parts.append("".join(current))

    topics: list[str] = []
    for part in parts:
        cleaned = _clean(part).strip(" .:-–")
        if len(cleaned) >= 2:
            topics.append(cleaned)
    return topics


def parse_pages(pages: list[dict]) -> list[ParsedSection]:
    """Turn extracted page text into subject sections with units and topics.

    Heuristic and explainable by design: the librarian reviews and corrects
    the result before it can be verified.
    """
    sections: list[ParsedSection] = []
    current_section: ParsedSection | None = None
    current_unit: ParsedUnit | None = None
    unit_lines: list[str] = []

    def close_unit() -> None:
        nonlocal current_unit, unit_lines
        if current_unit is None:
            return
        text = _clean(" ".join(unit_lines))
        current_unit.description = text
        current_unit.topics = split_topics(text)
        if current_section is not None:
            current_section.units.append(current_unit)
        current_unit = None
        unit_lines = []

    for page in pages:
        for raw_line in str(page.get("text", "")).splitlines():
            line = raw_line.strip()
            if not line:
                continue

            subject_match = SUBJECT_PATTERN.match(line)
            if subject_match is not None and len(line) <= 160:
                close_unit()
                prefix = (subject_match.group(1) or "").strip()
                code = f"{subject_match.group(2)}-{subject_match.group(3)}"
                suffix = f" ({subject_match.group(4)})" if subject_match.group(4) else ""
                name = subject_match.group(5).strip()
                current_section = ParsedSection(title=_clean(f"{prefix} {code}{suffix} · {name}")[:300])
                sections.append(current_section)
                continue

            unit_match = UNIT_PATTERN.match(line)
            if unit_match is not None and current_section is not None:
                number = _unit_number(unit_match.group(1))
                if number is not None:
                    close_unit()
                    current_unit = ParsedUnit(number=number, title=f"Unit {number}")
                    trailing = unit_match.group(2).strip()
                    if trailing:
                        unit_lines.append(trailing)
                    continue

            if STOP_PATTERN.match(line):
                close_unit()
                continue

            if current_unit is not None:
                unit_lines.append(re.sub(r"^[\-•*]\s*", "", line))

    close_unit()
    return sections
