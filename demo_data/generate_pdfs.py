"""Regenerate the checked-in sample PDFs with ReportLab when editing content."""

from html import escape
from pathlib import Path

from reportlab.lib import colors
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.units import mm
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, KeepTogether

from .content import EXTRA_NOTES, PEOPLE


INK = colors.HexColor('#172c39')
ACCENT = colors.HexColor('#c85b3d')
MUTED = colors.HexColor('#5b6d73')
PDF_DIR = Path(__file__).resolve().parent / 'pdfs'


def clean(value):
    return escape(value.replace('’', "'").replace('–', '-'))


def make_pdf(person, note):
    path = PDF_DIR / note['pdf']
    doc = SimpleDocTemplate(
        str(path), pagesize=(210 * mm, 297 * mm),
        leftMargin=24 * mm, rightMargin=24 * mm,
        topMargin=22 * mm, bottomMargin=22 * mm,
        title=note['title'], author=person['name'],
    )
    kicker = ParagraphStyle('kicker', fontName='Helvetica-Bold', fontSize=9, leading=12, textColor=ACCENT, spaceAfter=12)
    title = ParagraphStyle('title', fontName='Helvetica-Bold', fontSize=24, leading=29, textColor=INK, spaceAfter=9, alignment=TA_LEFT)
    byline = ParagraphStyle('byline', fontName='Helvetica', fontSize=10, leading=14, textColor=MUTED, spaceAfter=25)
    heading = ParagraphStyle('heading', fontName='Helvetica-Bold', fontSize=13, leading=17, textColor=INK, spaceBefore=15, spaceAfter=7)
    bullet = ParagraphStyle('bullet', fontName='Helvetica', fontSize=10.5, leading=16, textColor=INK, leftIndent=12, firstLineIndent=-9, spaceAfter=5)
    practice = ParagraphStyle('practice', fontName='Helvetica', fontSize=10.5, leading=16, textColor=INK, spaceAfter=8)
    story = [
        Paragraph('FIELDNOTES  /  DEMO STUDY NOTE', kicker),
        Paragraph(clean(note['title']), title),
        Paragraph(f"{clean(person['name'])}  |  {person['university']} {person['department']}  |  {note['course']}", byline),
    ]
    for section_name, points in note['sections']:
        items = [Paragraph(clean(section_name), heading)]
        items.extend(Paragraph(f'&#8226;  {clean(point)}', bullet) for point in points)
        story.append(KeepTogether(items))
    story.extend((Spacer(1, 10), Paragraph('TRY IT YOURSELF', kicker), Paragraph(clean(note['practice']), practice)))

    def footer(canvas, document):
        canvas.setStrokeColor(colors.HexColor('#bbc7c8'))
        canvas.line(24 * mm, 17 * mm, 186 * mm, 17 * mm)
        canvas.setFont('Helvetica', 8)
        canvas.setFillColor(MUTED)
        canvas.drawString(24 * mm, 12 * mm, 'Fieldnotes sample content for local MVP testing')
        canvas.drawRightString(186 * mm, 12 * mm, str(document.page))

    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    return path


def main():
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    for email, person in PEOPLE.items():
        for note in (person['note'], *EXTRA_NOTES[email]):
            print(make_pdf(person, note))


if __name__ == '__main__':
    main()
