# Win-back emails, approved copy (issue #396)

These three files are the exact email HTML Wesley approved on Dec 2, 2026, 5:02 AM CT, rendered at phone width in the approval email (Resend 01a23659-8c3c-76f1-931d-43c235e6e87c).

- `d30.html` — 30-59 days, WEMISSYOU30, 10% off
- `d60.html` — 60-179 days, WEMISSYOU60, 15% off
- `d180.html` — 180+ days, WEMISSYOU180, 20% off

Each file is the complete email including the branded shell. The body the sender must reproduce is everything inside the shell's body div (between the red header block and the navy footer block). Two substitutions only:

1. the token `{first}` becomes the recipient's first name (`${firstName}` in the function);
2. the unsubscribe placeholder `PERSONAL_LINK` becomes that recipient's real `unsubscribe_token`.

Everything else — words, punctuation, photos, colours, the code box, the terms line — stays byte for byte as approved.
