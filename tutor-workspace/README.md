# AI Practice Workspace (local demo)

A local prototype of a per client AI tutoring workspace. Plain HTML, CSS and JavaScript. No build step, no accounts, no external APIs, no analytics. **Fictional data only. Do not enter real client data.**

## Start

From the repository root:

```
python3 -m http.server 8080 --directory tutor-workspace
```

Open **http://localhost:8080** in your browser. Stop the server with Ctrl+C.

## What's in it

**Client workspace**: pick a client from the dropdown to see their lesson, a worked before and after example (the "after" is labeled as example AI output, prewritten), a reusable prompt with a Copy button, and two practice tasks. Each task has a review checklist; "Mark task complete" unlocks once every item is checked.

**Tutor view**: add a client (blank or copied from an existing lesson), edit any client's lesson, example, prompt and tasks, reset progress, restore a sample client to its original content, or delete an added client.

## Where to edit the samples

`tutor-workspace/samples.js` holds the three built-in clients (Rosa's Taqueria, Sharp Line Barbershop, Beacon Marketing). Edit it and reload. If you already saved edits for that client in the Tutor view, the saved version wins: click **Reset to sample** to pick up the file's content.

## Where data is saved

Browser localStorage, keyed by client ID:

- `aiTutorDemo.v1.client.<id>.content` for lesson edits
- `aiTutorDemo.v1.client.<id>.progress` for checklist and completion state
- `aiTutorDemo.v1.customClientIds` for clients added in the Tutor view

Clearing site data in your browser resets everything.

## Files

- `index.html` page structure
- `styles.css` layout (mobile first)
- `app.js` rendering, storage, copy button
- `samples.js` sample content
