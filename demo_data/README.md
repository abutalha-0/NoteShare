# Local demo content

Run `.venv/bin/python manage.py seed_bangladesh_academics` and then `.venv/bin/python manage.py seed_demo_content` after the four named accounts exist. The demo command verifies each account's email, display name, and active status before writing. It does not create users or change Abu Talha's account.

The command adds four published notes with PDFs and one discussion for each of Rafi Rahman Chowdhury, Sk Dristy Ahmed, Tasnim Ahmed Protiva, and Amit Sarkar. It also fills blank affiliation, bio, and interests fields on those profiles, and adds replies, comments, likes, saves, and related notifications. It is repeatable and leaves existing matching content and profile edits alone.

The PDFs in `demo_data/pdfs/` are fictional study notes for local MVP testing, not official university materials. They are committed fixtures; the command copies each one into the app's local media storage. To edit and regenerate the fixture PDFs, run `python -m demo_data.generate_pdfs` in a Python environment with ReportLab installed, then inspect every rendered page before committing.
