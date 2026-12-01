# NurseQ: NCLEX-style practice site for BSCN 3001

A static website (no server, no build step) with 1,000+ questions, each with a rationale and an NCLEX tip.

**Games:** Learn (instant feedback), Flashcards, Exam simulator (timed), Speed round (60 s), Survival (3 lives), Case studies, Missed questions, Bookmarks. Progress, XP, streaks and a daily goal are saved in your browser (localStorage).

## Put it on GitHub Pages
1. Create a new GitHub repository and upload everything in this folder (keep the `.nojekyll` file).
2. In the repository go to **Settings > Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and save.
3. After about a minute your site is live at `https://<your-username>.github.io/<repository-name>/`.

To test locally run `python -m http.server 8000` in this folder and open http://localhost:8000.

## Add or update questions
`data/questions.json` is generated from the quiz-bank Word files in `banks/`.
1. Install [pandoc](https://pandoc.org) and Python 3.
2. Put your quiz-bank `.docx` or `.md` files in `banks/`. Each question should look like `**Q1.** Stem... A. ... B. ... C. ... D. ... **Answer: B.** Rationale. **NCLEX tip:** Tip.` (options may also be on separate lines, or use an answer-key table).
3. Run `python tools/build_questions.py banks data/questions.json`, then commit and push.
Week labels come from the file names; edit the `WEEKS` list in `tools/build_questions.py` to rename them.

## Notes
- Educational use only. Verify content against your textbooks, instructor and current guidelines.
- Your course's Generative AI policy may restrict AI-made study material; check with your instructor.
