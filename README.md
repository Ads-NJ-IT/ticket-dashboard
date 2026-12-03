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

A second userscript in this repo: a page where Claude's triage suggestions for unassigned tickets show up as a form, and you apply them with one click. Page: https://adsofnjinc.freshservice.com/a/ticket-triage

## Install
Same as the dashboard: open https://raw.githubusercontent.com/Ads-NJ-IT/ticket-dashboard/main/ticket-triage.user.js and click **Install**.

## Using it
- **Three runs on top:** Full run, Quick pass since last run, and Learning pass only. **Run now** opens a Claude chat with the run typed in. Press Enter there. When Claude finishes, this page fills in.
- Every ticket shows who sent it, when, how long it's been open (working hours), Claude's summary and a **Why** line, a tech and a priority dropdown, and a notes box.
- **Tick tickets** (or a whole section with the box next to its name) and a bar appears at the bottom with **Apply picks** and **Delete tickets** (asks to confirm; deletes are restorable). Each section also has **Skip section** and **Apply section**.

## How it works
- Claude writes its suggestions into this browser's local storage (key `adsTriage.v1`) through Claude in Chrome. Nothing is stored on the tickets, and only the browser Claude ran in shows them.
- Assign, priority and delete are applied directly with your own Freshservice login, then read back to confirm.
- Merges and notes can't be done from the page: they open a Claude chat with the Piertotum Locomotor lines typed in.
