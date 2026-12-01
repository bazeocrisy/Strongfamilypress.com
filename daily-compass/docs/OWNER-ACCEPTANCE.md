# Owner acceptance tests

These are for the product owner to run before approving the merge. Steps marked **iPhone** must be done on a physical iPhone. The automated suite only *simulates* iPhone screen sizes in Chromium. It does not run Safari or WebKit and cannot test the real Home Screen.

Preview: run `python3 -m http.server 8765` from the repository root and open `http://localhost:8765/daily-compass/`. Once the owner approves and the branch is merged, it is available at the live URL.

| # | Where | Steps | Expected |
|---|---|---|---|
| A1 | Desktop or phone | Open the app in the morning | "Good morning", today's date, *Who I am* with all 16 lines, today's KJV scripture, devotional, morning prayer, today's prayer, one optional step, the Seven Pillars house, the motto, the morning reflection |
| A2 | Any | Read *Who I am*, the declaration, mission, vision, motto, prayers, affirmations, boundaries, letter and vision at 75 (My Compass) | Your words appear exactly as you wrote them |
| A3 | Any | Tap each of the seven columns of the house | Each opens its full pillar with the exact title and motto |
| A4 | Any | Read three devotionals of your choosing in Journey, including February 29 | The verse is the KJV wording you know. The context and application are faithful, and nothing promises what scripture does not |
| A5 | Any | Switch to Evening; answer two questions with Yes / Somewhat / Needs Attention, write in the journal, save | Saved message; nothing is totalled or scored |
| A6 | Any | Reflect → New weekly, New monthly, New general; then edit and delete one | All work; delete asks for confirmation |
| A7 | Any | More → My data → Export backup file; then Import the same file and choose Merge | A summary is shown before anything changes; entries are kept |
| A8 | Any | More → Portrait → choose your photo | It appears on Today; More → Privacy explains it stays on the device |
| A9 | **iPhone** | Safari → Share → Add to Home Screen → open it | Opens full-screen with the compass icon; the bottom tabs clear the home indicator; nothing is hidden under the notch or Dynamic Island |
| A10 | **iPhone** | With the Home Screen app opened once, turn on Airplane Mode, close it fully, reopen | Today, Journey, pillars and journal all work offline |
| A11 | **iPhone** | Leave the app open past midnight (or lock the phone overnight) and return | The next day's devotional shows without a manual reload |
| A12 | **iPhone** | Settings → Accessibility → Display & Text Size → larger text; also try Reduce Motion and Dark Mode | Text stays readable; layout doesn't overflow; dark theme looks calm |
| A13 | Any | Visit The Mountain and the main Strong Family Press page | Both work as before |
| A14 | Any | Read More → Privacy and storage | You are comfortable with what is said about unencrypted local storage and possible loss |

Please note anything that feels off in tone, theology or design. Content changes go in `content/*.json`, then you rebuild (see the README).
