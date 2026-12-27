"""Build the minor project PDF from the merged markdown source.

Usage (from the repository root):
    backend\\.venv\\Scripts\\python.exe docs\\minor_project_report\\report\\build_report_pdf.py
"""

from pathlib import Path
from xml.sax.saxutils import escape

from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import PageBreak, Paragraph, SimpleDocTemplate, Spacer

SOURCE = Path("docs/minor_project_report/report/Minor_Project_Report.md")
TARGET = Path("docs/minor_project_report/report/Granthvedh_Minor_Project_Report.pdf")

styles = getSampleStyleSheet()
BODY = ParagraphStyle(
    "Body", parent=styles["Normal"], fontName="Times-Roman", fontSize=12, leading=16,
    alignment=TA_JUSTIFY, spaceAfter=6,
)
H1 = ParagraphStyle(
    "H1", parent=BODY, fontName="Times-Bold", fontSize=16, leading=20,
    alignment=TA_CENTER, spaceBefore=6, spaceAfter=12,
)
H2 = ParagraphStyle(
    "H2", parent=BODY, fontName="Times-Bold", fontSize=14, leading=18, spaceBefore=10,
)
H3 = ParagraphStyle("H3", parent=BODY, fontName="Times-Bold", fontSize=12, leading=16)


def footer(canvas, doc) -> None:
    canvas.saveState()
    canvas.setFont("Times-Roman", 10)
    canvas.drawCentredString(A4[0] / 2, 1.2 * cm, f"Page {doc.page}")
    canvas.restoreState()


story = []
first_heading = True

for raw_line in SOURCE.read_text(encoding="utf-8").splitlines():
    line = raw_line.strip()
    if not line:
        continue

    level, text = 0, line
    if line.startswith("### "):
        level, text = 3, line[4:]
    elif line.startswith("## "):
        level, text = 2, line[3:]
    elif line.startswith("# "):
        level, text = 1, line[2:]

    if level == 1:
        if not first_heading:
            story.append(PageBreak())
        first_heading = False
        story.append(Paragraph(escape(text), H1))
        continue

    style = H2 if level == 2 else H3 if level == 3 else BODY
    story.append(Paragraph(escape(text), style))
    if level == 2:
        story.append(Spacer(1, 4))

document = SimpleDocTemplate(
    str(TARGET), pagesize=A4, leftMargin=2.5 * cm, rightMargin=2.5 * cm,
    topMargin=2.5 * cm, bottomMargin=2.5 * cm,
    title="Granthवेध Minor Project Report", author="Granthवेध Project Team",
)
document.build(story, onFirstPage=footer, onLaterPages=footer)
print(f"wrote {TARGET} ({document.page} pages)")
