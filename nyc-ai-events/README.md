# nyc-ai-events

A CLI that drafts applications to invite-only and application-gated AI events in NYC.

**It drafts. It never submits.** There is no network code in `draft_application.py` and
no third-party dependency — the only thing it writes is markdown into `drafts/`. Sending
is always a human step.

```bash
cd nyc-ai-events

./draft_application.py list                              # known events
./draft_application.py draft ai-tinkerers                # draft one (substring match works)
./draft_application.py draft all                         # draft everything into drafts/
./draft_application.py draft cerebral --stdout           # print instead of writing
./draft_application.py intros anthropic                  # who could open this door
./draft_application.py validate                          # check profile, intros, events, drafts
```

Python 3.9+, stdlib only.

## The pieces

| File | What it is |
| --- | --- |
| `profile.md` | Every factual claim about the applicant. Single source of truth. |
| `warm_intros.json` | Known contacts, tagged by the kind of room they can open. |
| `events/*.json` | One gated event per file. |
| `draft_application.py` | The drafter. |
| `drafts/*.md` | Generated output. Regenerate freely; don't hand-edit here. |

## How it drafts

`application_type: "form"` → one drafted answer per question in `application_questions`.
Each question is classified by intent (`why_attend`, `hardest_problem`, `vouch`, `links`,
`demo`, …), answered from the matching sections of `profile.md`, and trimmed to any word
limit stated in the question itself — `(150 words max)`, `(100 words)`, and
`in 200 words or fewer` are all detected.

Anything else (`outreach`, `email`, `dm`, `referral`) → a single outreach message under
150 words requesting consideration, built from the same profile.

Sentence selection is ranked against the event's own keywords and tags, so the Palantir
draft leads with the data-governance sentence and the Anthropic draft leads with the
production-Claude sentence, from the same profile. Sentences that merely paraphrase
something already used in the draft are rejected.

## The rules it won't break

- **It never invents a fact.** Anything not in `profile.md` comes out as a visible
  `[CONFIRM: ...]` blank, and any remaining blank means the draft is marked
  `NEEDS INPUT` rather than send-ready. `--strict` exits non-zero in that case.
- **It never names a contact in a draft.** `warm_intros.json` feeds a separate
  "warm intro paths" section addressed to you. Whether to name someone is your call,
  after they say yes.
- **It never writes a number that isn't in the profile.** Revenue and follower counts are
  `[CONFIRM: ...]` slots on purpose.
- **`Do Not Claim` is printed on every draft.** It's the section of `profile.md` that never
  goes into a draft — it goes into the pre-send checklist instead.

## Adding an event

Drop a JSON file in `events/`. Required: `event_name`, `organizer`, `date`, `location`,
`description`, `application_type`, `application_questions`, `gated_reason`. Optional and
used when present: `tags` (drives both intro matching and sentence selection), `url`,
`notes`, `verified`.

```json
{
  "event_name": "...",
  "organizer": "...",
  "date": "2026-09-17",
  "location": "Manhattan, NYC",
  "description": "Who is in the room and what the organizers select for.",
  "application_type": "form",
  "application_questions": ["What are you building? (150 words max)"],
  "gated_reason": "Why this room is closed — the drafter aims the pitch at this.",
  "tags": ["nyc-ai", "applied-llm"],
  "verified": false
}
```

Then `./draft_application.py validate` before you draft.

## Before you use the seeded data

The five events in `events/` are **starting points, not research** — every one is marked
`"verified": false`. Confirm the event exists, applications are open, and the date is right
before drafting against it. Every contact in `warm_intros.json` is a placeholder; replace
them with real people. The tool flags both of these on every draft it produces.
