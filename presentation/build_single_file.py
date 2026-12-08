"""Build a deployable, single-file Fieldnotes presentation."""

from __future__ import annotations

import base64
import json
import mimetypes
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
OUTPUT = ROOT / "index.html"


def data_uri(path: Path) -> str:
    mime = mimetypes.guess_type(path.name)[0] or "application/octet-stream"
    return f"data:{mime};base64,{base64.b64encode(path.read_bytes()).decode('ascii')}"


def slide_html(number: int, folder: Path) -> str:
    html = (folder / "index.html").read_text(encoding="utf-8")
    css = (folder / "style.css").read_text(encoding="utf-8")
    stylesheet = '<link rel="stylesheet" href="style.css">'
    assert stylesheet in html, folder
    html = html.replace(stylesheet, f"<style>\n{css}\n</style>", 1)

    # Slide 12's image URLs appear both in HTML attributes and in its JavaScript.
    screenshot_paths = set(re.findall(r"\.\./\.\./\.\./report/screenshots/[^\"']+?\.jpg", html))
    for relative in screenshot_paths:
        image = (folder / relative).resolve()
        assert image.is_file() and image.is_relative_to(PROJECT), image
        html = html.replace(relative, data_uri(image))

    if number in (7, 9):
        html, count = re.subn(r'(<a class="full-view" href=")[^"]+(" )', r"\1#\2", html, count=1)
        assert count == 1, folder

    child_controls = f"""
<script>
(() => {{
  const deckSlide = {number};
  const fullView = document.querySelector('.full-view');
  if (fullView) fullView.addEventListener('click', event => {{
    event.preventDefault();
    parent.postMessage({{ kind: 'fieldnotes-full-view', slide: deckSlide }}, '*');
  }});
  window.addEventListener('keydown', event => {{
    if (document.querySelector('dialog[open]')) return;
    const next = event.key === 'PageDown' || (event.key === 'ArrowRight' && (deckSlide !== 12 || event.shiftKey));
    const previous = event.key === 'PageUp' || (event.key === 'ArrowLeft' && (deckSlide !== 12 || event.shiftKey));
    if (!next && !previous) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    parent.postMessage({{ kind: 'fieldnotes-navigate', direction: next ? 1 : -1 }}, '*');
  }}, true);
}})();
</script>
"""
    return html.replace("</body>", child_controls + "</body>", 1)


def build() -> None:
    folders = sorted(path for path in (ROOT / "slides").iterdir() if path.is_dir() and (path / "index.html").is_file())
    assert len(folders) == 15, f"Expected 15 slides, found {len(folders)}"

    slides = []
    for number, folder in enumerate(folders, 1):
        assert folder.name.startswith(f"{number:02d}-"), folder
        slides.append({
            "number": number,
            "title": folder.name[3:].replace("-", " ").title(),
            "html": slide_html(number, folder),
            "notes": (folder / "speaker-notes.txt").read_text(encoding="utf-8"),
        })

    views = {
        "7": [{"title": "Complete use case diagram", "src": data_uri(ROOT / "slides/07-use-case-diagram/Pasted image.png")}],
        "9": [
            {"title": "Activity overview", "src": data_uri(ROOT / "slides/09-workflow-activity-diagram/Pasted image.png")},
            {"title": "Find, read and interact with notes", "src": data_uri(ROOT / "slides/09-workflow-activity-diagram/Pasted image (2).png")},
        ],
    }
    payload = json.dumps({"slides": slides, "views": views}, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")

    template = r'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#10242f">
  <meta name="description" content="Fieldnotes software engineering project presentation">
  <title>Fieldnotes — Project Presentation</title>
  <style>
    *{box-sizing:border-box}html,body{width:100%;height:100%;margin:0;background:#091923;color:#fbf8f0;font-family:Arial,sans-serif;overflow:hidden}
    #stage{display:block;width:100vw;height:100vh;border:0;background:#091923}
    .controls{position:fixed;z-index:20;left:50%;bottom:12px;transform:translateX(-50%);display:flex;align-items:center;gap:5px;padding:5px;border:1px solid #77969799;border-radius:999px;background:#10242fe8;box-shadow:0 7px 24px #0008;backdrop-filter:blur(12px)}
    .controls button{min-width:40px;min-height:34px;padding:5px 10px;border:0;border-radius:999px;background:transparent;color:#fbf8f0;font:600 14px Arial,sans-serif;cursor:pointer}
    .controls button:hover,.controls button:focus-visible{background:#f0b877;color:#172c39;outline:none}.controls button:disabled{opacity:.35;cursor:default;background:transparent;color:#fbf8f0}
    #position{min-width:64px;text-align:center;color:#f0b877;font:600 13px monospace;letter-spacing:.03em}
    #notes-panel{position:fixed;z-index:30;right:18px;bottom:62px;width:min(440px,calc(100vw - 36px));max-height:min(68vh,620px);overflow:auto;padding:20px 22px;border:1px solid #f0b877;border-radius:12px;background:#fbf8f0;color:#172c39;box-shadow:0 14px 44px #0008}
    #notes-panel[hidden]{display:none}#notes-panel h2{font:700 18px Arial,sans-serif;margin:0 0 12px}#notes-text{white-space:pre-wrap;font:15px/1.5 Arial,sans-serif;margin:0}
    #diagram-dialog{width:min(96vw,1500px);max-height:94vh;padding:0;border:2px solid #f0b877;border-radius:11px;background:#fbf8f0;color:#172c39;box-shadow:0 20px 80px #000b}#diagram-dialog::backdrop{background:#07151de8;backdrop-filter:blur(8px)}
    .dialog-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:18px;padding:10px 18px;background:#f0b877;font:700 19px Arial,sans-serif}.dialog-head button{border:0;background:transparent;color:#172c39;font-size:31px;line-height:1;cursor:pointer}
    #diagram-content{padding:18px;display:grid;gap:24px}#diagram-content figure{margin:0}#diagram-content figcaption{font:700 20px Arial,sans-serif;margin:0 0 10px}.diagram-image-wrap{width:100%;overflow:auto;border:1px solid #98aeb0;background:white}#diagram-content img{display:block;width:auto;max-width:none;height:auto}
    @media(max-width:700px){.controls{bottom:7px}.controls button{min-width:34px;min-height:32px;padding:4px 7px;font-size:12px}#position{min-width:52px;font-size:11px}#diagram-content{padding:9px}#diagram-content img{max-width:none}}
  </style>
</head>
<body>
  <iframe id="stage" title="Fieldnotes presentation slide" allow="fullscreen"></iframe>
  <nav class="controls" aria-label="Presentation controls">
    <button id="previous" type="button" aria-label="Previous slide">←</button>
    <span id="position" aria-live="polite">01 / 15</span>
    <button id="next" type="button" aria-label="Next slide">→</button>
    <button id="toggle-notes" type="button" aria-label="Show speaker notes" aria-expanded="false">Notes</button>
    <button id="fullscreen" type="button" aria-label="Toggle fullscreen">⛶</button>
  </nav>
  <aside id="notes-panel" hidden aria-label="Speaker notes"><h2 id="notes-title"></h2><p id="notes-text"></p></aside>
  <dialog id="diagram-dialog" aria-label="Full diagram view"><div class="dialog-head"><span id="diagram-title"></span><button id="close-diagram" type="button" aria-label="Close full diagram">×</button></div><div id="diagram-content"></div></dialog>
  <script type="application/json" id="presentation-data">__PRESENTATION_PAYLOAD__</script>
  <script>
    const presentation = JSON.parse(document.getElementById('presentation-data').textContent);
    const stage = document.getElementById('stage');
    const position = document.getElementById('position');
    const notesPanel = document.getElementById('notes-panel');
    const notesButton = document.getElementById('toggle-notes');
    const dialog = document.getElementById('diagram-dialog');
    let current = 0;

    function showSlide(index) {
      current = Math.max(0, Math.min(index, presentation.slides.length - 1));
      const slide = presentation.slides[current];
      stage.srcdoc = slide.html;
      stage.title = `Slide ${slide.number}: ${slide.title}`;
      position.textContent = `${String(slide.number).padStart(2, '0')} / ${presentation.slides.length}`;
      document.getElementById('previous').disabled = current === 0;
      document.getElementById('next').disabled = current === presentation.slides.length - 1;
      document.getElementById('notes-title').textContent = `Slide ${slide.number}: ${slide.title}`;
      document.getElementById('notes-text').textContent = slide.notes;
      history.replaceState(null, '', `#slide-${slide.number}`);
    }

    function openDiagram(number) {
      const views = presentation.views[String(number)];
      if (!views) return;
      document.getElementById('diagram-title').textContent = number === 7 ? 'Use case diagram' : 'Workflow diagrams';
      const content = document.getElementById('diagram-content');
      content.replaceChildren();
      for (const view of views) {
        const figure = document.createElement('figure');
        const caption = document.createElement('figcaption');
        caption.textContent = view.title;
        const wrap = document.createElement('div');
        wrap.className = 'diagram-image-wrap';
        const img = document.createElement('img');
        img.src = view.src;
        img.alt = view.title;
        wrap.append(img);
        figure.append(caption, wrap);
        content.append(figure);
      }
      dialog.showModal();
    }

    document.getElementById('previous').addEventListener('click', () => showSlide(current - 1));
    document.getElementById('next').addEventListener('click', () => showSlide(current + 1));
    notesButton.addEventListener('click', () => {
      const visible = notesPanel.hidden;
      notesPanel.hidden = !visible;
      notesButton.setAttribute('aria-expanded', String(visible));
      notesButton.setAttribute('aria-label', visible ? 'Hide speaker notes' : 'Show speaker notes');
    });
    document.getElementById('fullscreen').addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.();
    });
    document.getElementById('close-diagram').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    window.addEventListener('message', event => {
      if (event.source !== stage.contentWindow || !event.data) return;
      if (event.data.kind === 'fieldnotes-full-view') openDiagram(event.data.slide);
      if (event.data.kind === 'fieldnotes-navigate') showSlide(current + event.data.direction);
    });
    window.addEventListener('keydown', event => {
      if (dialog.open) return;
      if (event.key === 'PageDown' || event.key === 'ArrowRight') { event.preventDefault(); showSlide(current + 1); }
      if (event.key === 'PageUp' || event.key === 'ArrowLeft') { event.preventDefault(); showSlide(current - 1); }
    });
    const initial = Number(location.hash.match(/^#slide-(\d+)$/)?.[1] || 1);
    showSlide(initial - 1);
  </script>
</body>
</html>
'''

    OUTPUT.write_text(template.replace("__PRESENTATION_PAYLOAD__", payload), encoding="utf-8")
    print(f"Built {OUTPUT} ({OUTPUT.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build()
