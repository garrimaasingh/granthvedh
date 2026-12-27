"""Build the minor project report .docx from the merged markdown source.

Usage (from the repository root):
    backend\\.venv\\Scripts\\python.exe docs\\minor_project_report\\report\\build_report_docx.py
"""

from pathlib import Path

from docx import Document
from docx.shared import Pt, RGBColor

SOURCE = Path("docs/minor_project_report/report/Minor_Project_Report.md")
TARGET = Path("docs/minor_project_report/report/Granthvedh_Minor_Project_Report.docx")

doc = Document()
normal = doc.styles["Normal"]
normal.font.name = "Times New Roman"
normal.font.size = Pt(12)

first_heading = True

for raw_line in SOURCE.read_text(encoding="utf-8").splitlines():
    line = raw_line.strip()
    if not line:
        continue

    level = 0
    text = line
    if line.startswith("### "):
        level, text = 3, line[4:]
    elif line.startswith("## "):
        level, text = 2, line[3:]
    elif line.startswith("# "):
        level, text = 1, line[2:]

    if level == 1:
        if not first_heading:
            doc.add_page_break()
        first_heading = False

    paragraph = doc.add_heading(text, level=level) if level else doc.add_paragraph(text)

    for run in paragraph.runs:
        run.font.name = "Times New Roman"
        if level:
            run.font.color.rgb = RGBColor(0, 0, 0)

doc.save(TARGET)
print(f"wrote {TARGET} ({len(doc.paragraphs)} paragraphs)")
