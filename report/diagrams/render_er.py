"""Render readable ER views directly from schema/fieldnotes.dbml."""

from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "schema" / "fieldnotes.dbml"
OUTPUT = Path(__file__).resolve().parent

VIEWS = {
    "01-identity": (
        "Accounts and profiles",
        ["users", "password_credentials", "user_roles", "auth_sessions",
         "auth_action_tokens", "profiles", "profile_interests"],
    ),
    "02-academics": (
        "Academic directory and affiliation",
        ["universities", "disciplines", "academic_departments", "subjects",
         "courses", "profiles", "notes"],
    ),
    "03-notes": (
        "Notes and attached content",
        ["users", "academic_departments", "subjects", "courses", "notes",
         "note_pdf_assets", "note_resources", "note_likes", "saved_notes",
         "note_comments"],
    ),
    "04-discussions": (
        "Independent discussions",
        ["users", "discussion_topics", "discussion_replies"],
    ),
    "05-moderation": (
        "Reports and moderation",
        ["users", "profiles", "notes", "note_comments", "discussion_topics",
         "discussion_replies", "moderation_cases", "reports",
         "moderation_actions"],
    ),
    "06-notifications": (
        "Notification destinations",
        ["users", "notes", "note_comments", "discussion_topics",
         "discussion_replies", "moderation_cases", "notifications"],
    ),
}


def read_tables(source):
    tables = {}
    for match in re.finditer(r"^Table (\w+) \{", source, re.M):
        depth = 1
        end = match.end()
        while depth:
            if source[end] == "{":
                depth += 1
            elif source[end] == "}":
                depth -= 1
            end += 1
        body = source[match.end():end - 1]
        rows = []
        refs = []
        primary = set()
        for composite in re.findall(r"\((\w+(?:,\s*\w+)+)\)\s+\[pk\]", body):
            primary.update(part.strip() for part in composite.split(","))
        for line in body.splitlines():
            field = re.match(r"^  (\w+)\s+\S+(?:\s+\[([^\]]*)\])?\s*$", line)
            if not field:
                continue
            name, attrs = field.group(1), field.group(2) or ""
            pk = name in primary or bool(re.search(r"(?:^|, )pk(?:,|$)", attrs))
            ref = re.search(r"ref:\s*[><-]\s*(\w+)\.(\w+)", attrs)
            if pk or ref:
                rows.append((name, "PK/FK" if pk and ref else "PK" if pk else "FK"))
            if ref:
                refs.append((name, ref.group(1), ref.group(2)))
        tables[match.group(1)] = (rows, refs)
    return tables


def node_label(name, rows, compact):
    if compact:
        rows = []
    head = f'<TR><TD BGCOLOR="#dbeafe" COLSPAN="2"><B>{name}</B></TD></TR>'
    body = "".join(
        f'<TR><TD ALIGN="LEFT">{field}</TD>'
        f'<TD PORT="{field}" ALIGN="RIGHT">{kind}</TD></TR>'
        for field, kind in rows
    )
    if not body:
        body = '<TR><TD COLSPAN="2"><FONT COLOR="#64748b">reference</FONT></TD></TR>'
    return f'<<TABLE BORDER="1" CELLBORDER="0" CELLSPACING="0" CELLPADDING="5">{head}{body}</TABLE>>'


def render(name, title, listed, tables):
    core = {
        "01-identity": set(listed),
        "02-academics": set(listed) - {"profiles", "notes"},
        "03-notes": set(listed) - {"users", "academic_departments", "subjects", "courses"},
        "04-discussions": {"discussion_topics", "discussion_replies"},
        "05-moderation": {"moderation_cases", "reports", "moderation_actions"},
        "06-notifications": {"notifications"},
    }[name]
    lines = [
        "digraph ER {",
        'graph [rankdir=LR, bgcolor="white", pad="0.3", nodesep="0.75", ranksep="1.0", splines=polyline, outputorder=edgesfirst];',
        'node [shape=plain, fontname="DejaVu Sans", fontsize=12];',
        'edge [color="#64748b", penwidth=1.15, arrowsize=0.65];',
        f'label="{title}"; labelloc=t; fontsize=18; fontname="DejaVu Sans";',
    ]
    for table in listed:
        rows, _ = tables[table]
        lines.append(f'"{table}" [label={node_label(table, rows, table not in core)}];')
    edges = set()
    self_edges = set()
    for table in listed:
        _, refs = tables[table]
        for field, target, target_field in refs:
            if target in listed and (table in core or target in core) and target != table:
                edges.add((table, target, field, target_field))
            elif target == table and table in core:
                self_edges.add((table, field, target_field))
    for table, target, field, target_field in sorted(edges):
        source_port = f'"{table}":"{field}":e' if table in core else f'"{table}":e'
        target_port = f'"{target}":w'
        lines.append(f"{source_port} -> {target_port};")
    for table, field, target_field in sorted(self_edges):
        lines.append(
            f'"{table}":w -> "{table}":n '
            f'[constraint=false, color="#94a3b8", label="{field}", '
            'fontsize=9, fontname="DejaVu Sans"];'
        )
    lines.append("}")
    dot = OUTPUT / f"{name}.dot"
    png = OUTPUT / f"{name}.png"
    dot.write_text("\n".join(lines))
    subprocess.run(["dot", "-Tpng", "-Gdpi=180", str(dot), "-o", str(png)], check=True)
    print(png)


def main():
    source = SOURCE.read_text()
    tables = read_tables(source)
    assert len(tables) == 24, f"Expected 24 DBML tables; found {len(tables)}"
    for name, (title, listed) in VIEWS.items():
        render(name, title, listed, tables)


if __name__ == "__main__":
    main()
