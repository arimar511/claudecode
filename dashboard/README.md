# Clickwork: one click AI ops dashboard (local demo)

Prototype of a weekly AI operations service for small businesses. Each week you meet a client, log what they're struggling with, and switch on an automation that fixes it. The client gets a dashboard of one click buttons and a running count of hours saved.

**Fictional data only. Button results are prewritten simulations; nothing is sent or connected. Don't enter real client data.**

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
