# CyberSafeLanka: cyber safety lessons for young people in Sri Lanka (pilot build)

An offline web app in Sinhala, Tamil and English. It has five lessons of about 5 minutes each. Every lesson has five illustrated cards, audio and a 3-question knowledge check. There is also a help page with Sri Lankan hotlines.

## Files
- `index.html` contains the whole app. The lesson text is in `window.CONTENT` near the top of the script.
- `sw.js` and `manifest.webmanifest` let people add the app to their home screen. After the first visit it works offline.
- `audio/recording-script.csv` lists 99 clips, one row per file name, with the text to record in each language.

## Hosting
Upload this folder to any static HTTPS host, such as GitHub Pages, Netlify or a UNSW web server. The offline mode needs HTTPS.

## Before the pilot: settings at the top of the script in index.html
- `endpoint`: a URL that accepts POSTed JSON `{events:[...]}`. A Google Apps Script web app that appends rows to a Sheet works. If you leave it empty, data stays on each phone and facilitators export it.
- `recorded`: list the languages that have recordings, e.g. `["si","ta"]`. Put the files at `audio/<lang>/<file>.mp3`. If a clip is missing, the app uses the phone's built-in voice. If the phone has no voice for that language, it asks the person to read the text.
- `exitUrl`: the page that "Quick exit" opens.
- `partners`: the footer credits (UNSW Sydney, LK Foundation as implementation partner, Sasakawa Peace Foundation as funder). Put the logo files in `logos/` as `unsw.png`, `lk-foundation.png` and `sasakawa.png`, ideally under 20 KB each. Until a file is there, the footer shows the name as text.

## Pilot data
- **Sending results to a Google Sheet:** `tools/google-apps-script.gs` receives the app's anonymous events and writes them to a Sheet in two tabs: `events` (one row per event, the raw log) and `participants` (one row per person, with baseline and endline answers side by side, scores, lesson results and help use). Setup steps are at the top of that file. Paste the web app URL into `endpoint`, push the change, and phones start sending (with a queue when offline).
- **Before collecting real data:** confirm with your ethics approval that storing de-identified data in Google is allowed. Otherwise, point `endpoint` at a UNSW-hosted service that accepts the same JSON.
- On first use the app shows a consent screen. "Continue without sharing" turns logging off.
- What it logs: a random device ID, an optional participant code, the language, cards viewed, each answer (right or wrong), quiz scores, and taps on the help page and hotline numbers. It does not log names, phone numbers or contacts.
- Facilitator panel: tap the "CyberSafeLanka" title on the home screen 5 times. It shows a summary per lesson and lets you copy or download a CSV.

## Hithawathi programme content
- The app is built for the Hithawathi programme (Foundation.LK). Its content comes from the Hithawathi Cyber Security booklet (සයිබර් සුරැකුම, revised February 2024).
- **Lesson 5, Passwords and phone safety,** comes from the booklet's chapters on personal information, cyber attacks, device security and scams (strong passwords, 2FA, fake login pages, factory reset, lost-phone steps).
- **Help page:** Hithawathi comes first (helpdesk 011 421 6062 and WhatsApp/Viber 077 771 1199), followed by 1938, 101, 109, 119, 1929 and 1989. A "Learn more from Hithawathi" section links to the booklet in the reader's language, the Knowledge base, the Social media guide, Security alerts, Teens Hub, Videos and How to get help.
- Each lesson's results screen links to the booklet. The footer links to hithawathi.lk.
- Taps on these links are logged as `learn_tap`.
- Lessons 1 and 3 now point people to Hithawathi for reporting, removing fake profiles and removing photos.

## Baseline and endline survey
- **Baseline:** shown right after consent. It can be skipped, and anyone who skips can take it later from the home screen. **Endline:** a "Final check" button appears on the home screen once all 4 lessons are done. Facilitators can also open it from the facilitator panel.
- **Questions:** 12 knowledge questions (scenario-based, different from the lesson quizzes, each with an "I don't know" option) and 3 confidence statements (1–5) are asked both times. Baseline adds age group and gender. Endline adds usefulness (1–5) and "would you recommend it". That's 17 taps, about 5–6 minutes.
- **Same questions both times:** the options stay in the same order and no answers are shown, so the change from baseline to endline reflects learning.
- **Matching people:** baseline and endline are linked by device ID and, if given, the participant code. See `survey-codebook.csv` for item IDs, answer codes (0 = I don't know) and the correct options.
- **Analysis:** the `survey_done` rows give each person's knowledge score (0–12) and confidence total (3–15) at each point. Compare them with a paired test, such as Wilcoxon signed-rank, using matched pairs only.

## Content checks still needed
- The Sinhala and Tamil text is a draft. Native speakers need to review it, ideally with workers, for register and plain wording.
- Hotlines were checked in November 2026: Sri Lanka CERT 101, Women's Helpline 1938, Police 119, NCPA 1929, SLBFE 1989. Check them again before launch.
