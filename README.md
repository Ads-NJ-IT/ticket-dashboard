# Ticket Dashboard

A Tampermonkey userscript that shows open and pending Freshservice tickets per tech, grouped by team, using your own logged-in Freshservice session. No API key.

## Install
1. Install Tampermonkey (Chrome Web Store or Edge Add-ons). In Chrome, turn on **Allow User Scripts** in the extension's Details page.
2. Open https://raw.githubusercontent.com/Ads-NJ-IT/ticket-dashboard/main/ticket-dashboard.user.js and click **Install**.
3. Go to https://adsofnjinc.freshservice.com/a/ticket-dashboard while logged in to Freshservice.
4. Optional, own window: make a desktop shortcut to `"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --app=https://adsofnjinc.freshservice.com/a/ticket-dashboard` (or in Chrome: Cast, save and share > Create shortcut > Open as window).
5. Optional, always on top: use **Pop out**, or PowerToys Always On Top (Win+Ctrl+T).

## Search
The search box (top right) searches every open and pending ticket from the last refresh by ticket number, subject, requester name or email, and assigned tech. Every word must match. Esc clears it.

## Arranging cards
Drag a tech card onto another card to put it there. Drop it into the other team to move the tech to that team. Settings > Card order switches between Most open first and My order.

## Settings
**Pop out** (Chrome and Edge) opens the dashboard in a small floating window that stays on top of other windows. Close it to bring the dashboard back.

Settings (top right) holds the refresh interval, card height, color limits, and which team each tech is on (US, PH or Hidden). Settings are saved per browser. Use **Copy settings** and **Paste settings** to move a setup to another computer.

## How it works
Each refresh reads all Open, Pending and Pending Customer Reply tickets in the My Team workspace, 100 per call (about 6 calls), through the same endpoints the Freshservice website uses. It only reads. Nothing is sent anywhere except Freshservice.

## Updating
Raise `@version` in the script header and push. Tampermonkey picks up the new version on its next update check (daily, or Tampermonkey > Utilities > Check for userscript updates).

---

# Ticket Triage

A second userscript in this repo. Claude suggests a tech and priority for every unassigned ticket, right inside Freshservice, and you apply them from the same page. Page: https://adsofnjinc.freshservice.com/a/ticket-triage

## Install
Open https://raw.githubusercontent.com/Ads-NJ-IT/ticket-dashboard/main/ticket-triage.user.js and click **Install**. First time only: **Settings** (top right), paste the Claude API key, Save. The key is shared by everyone who uses the page.

## Using it
- **Full run**: every unassigned Open ticket. **Quick pass since last run**: only new tickets, only the important ones. **Learning pass only**: reviews today's assignments, asks questions, and proposes rule updates you can add with one click. Each takes about a minute.
- Every ticket shows who sent it, when, how long it's been open (working hours), Claude's summary and a **Why** line, a tech and a priority dropdown, and a private note box.
- **Tick tickets** (or a whole section) and a bar appears with **Apply picks** and **Delete tickets**. Each section also has **Skip section** and **Apply section**. Merges are shown with both tickets; do the merge itself in Freshservice.

## How it works
- Runs entirely in the page with your own Freshservice login: reads the queue, each ticket and its conversations, each tech's open count, and any older tickets a ticket refers to.
- Sends that to Claude through the Anthropic API with the routing rules, and shows the answer.
- The routing rules and the shared API key are in agents-only Freshservice articles (Solutions > AI Assignment > Triage page), not in this public repo. Edit the **Triage rules** article to change how tickets are routed.
- Assign, priority, private notes and delete are applied with your login and read back to confirm.
