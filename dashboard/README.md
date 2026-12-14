# Clickwork: one click AI ops dashboard (local demo)

Prototype of a weekly AI operations service for small businesses. Each week you meet a client, log what they're struggling with, and switch on an automation that fixes it. The client gets a dashboard of one click buttons and a running count of hours saved.

**Fictional sample businesses. Nothing is sent to or connected with real accounts. Don't enter real client data.**

## AI text waitlist (Waitlist tab)

Guests text the business to get in line, and an AI host runs the list with real tools on the page: it adds parties, quotes waits from the live list, handles "running late", party changes and cancellations, and answers questions. When a table opens, enter the seats and the AI picks the right party (fit, wait time, lateness, notes like strollers) and texts them. The on screen phone stands in for a real number; wiring a real one needs an SMS carrier and a small always on server (see the conversation notes). Waitlists are saved per client under `clickwork.v1.waitlist.<client id>`. Sample guests are in `WAITLIST_SEED` in `data.js`.

## Where the AI runs

On the hosted claude.ai page, the app calls Claude through the page's built in `sample` capability (no API key, the viewer approves AI access on first use):

- **Build**: switching an automation on in the Operator library makes Claude design that automation for this specific business, from its profile and meeting log: custom instructions, the 1 to 3 fields the owner fills in, output format, and minutes saved. "See instructions" shows exactly what it wrote. "Rebuild" redoes it after new meetings.
- **Diagnose**: "Suggest a fix with AI" reads a struggle and picks the library automation that fits, with an hours estimate.
- **Custom build**: for a struggle nothing in the library fixes, "Design one with AI" invents a new automation for that business and adds it as a button.
- **Run**: a client button sends the owner's input plus the built instructions to Claude and streams the result.

Opened locally (`python3 -m http.server`), there is no Claude connection, so the badge says "AI off" and buttons show the prewritten samples from `data.js`, labeled as simulated.

## Start

From the repository root:

```
python3 -m http.server 8080 --directory dashboard
```

Open **http://localhost:8080**. Stop with Ctrl+C.

## Two views

**Client dashboard**: pick a client under "Viewing as". The banner shows hours saved in the last 30 days. Each colored tile is one automation; clicking it "runs" it, shows a simulated result with a Copy button, and adds the time saved.

**Operator**: totals across all clients, client cards, and for the selected client a weekly meeting log (struggle, hours lost per week, which automation fixes it, or "Needs a custom build") plus the automation library with on/off switches. Logging a struggle with a fix switches that automation on. You can also add, reset, and delete clients.

## Where to edit the samples

`dashboard/data.js`:
- `RECIPES` is the automation library (name, color, minutes saved per run, sample input and output).
- `CLIENTS` holds the three demo clients, their starting automations, meeting log, past runs, and client specific sample results.

Reload after editing. Changes you've made in the browser take priority over the file; use **Reset client** in the Operator view to reload a sample client from `data.js`.

## Where data is saved

Browser localStorage, one key per client: `clickwork.v1.client.<client id>`. Added clients are listed under `clickwork.v1.customIds`. Clearing site data resets everything.
