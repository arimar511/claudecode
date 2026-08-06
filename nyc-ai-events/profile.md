# Applicant Profile — Ari

Single source of truth. `draft_application.py` parses this file; nothing in a draft
comes from anywhere else. If a fact is wrong here, it is wrong in every draft.

Format rules (the parser depends on them):
- `## Section` starts a section. `### Subsection` starts a subsection.
- Lines beginning `- key: value` inside a **Fields** section are parsed as fields.
- All other `- ` lines are parsed as evidence sentences and may be dropped into drafts
  verbatim. Write them as complete, standalone sentences.
- Anything in `[CONFIRM: ...]` is an unverified number or claim. The drafter carries it
  through into the draft as a visible blank and refuses to call the draft send-ready.

---

## Identity
<!-- Fields -->
- name: Ari
- age: 16
- grade: rising junior
- school: NEST+m (New Explorations into Science, Technology and Math), Manhattan
- based: Brooklyn, NYC
- email: arimaryasis@gmail.com
- pronouns: [CONFIRM: pronouns, or delete this field to leave them out]

## Links
<!-- Fields -->
- portfolio: [CONFIRM: personal site or Notion URL]
- sidestock: [CONFIRM: Sidestock NYC storefront URL]
- yahad: [CONFIRM: Yahad by Ari storefront URL]
- github: [CONFIRM: GitHub URL]
- tiktok: [CONFIRM: primary TikTok handle]

## One-Liners
<!-- Fields -->
- short: I'm 16, I run two streetwear brands out of Brooklyn, and I ship the automation that runs them myself.
- long: I'm a 16-year-old founder and builder in Brooklyn — I run two streetwear labels, Sidestock NYC and Yahad by Ari, and I build the production automation behind them with n8n, Twilio, Supabase, Voiceflow, and the Claude API, self-hosted on Railway.
- room_fit: I'm the operator in the room who is actually running an LLM in production against paying customers, and I happen to be in high school.

## Ventures

### Sidestock NYC
- I founded and run Sidestock NYC, a streetwear brand I operate end to end — product, drops, content, and customer support.
- I run Sidestock's releases as timed Shopify drops, which means the storefront, inventory, and the customer-support load all have to survive a spike on a schedule I set.
- I negotiate directly with influencers and creators on rate, deliverables, and usage rights, and I've walked away from deals that didn't clear our margin.

### Yahad by Ari
- I founded and run Yahad by Ari, my second label, which let me reuse one operating stack across two brands instead of rebuilding it.
- Running two brands at once forced me to systematize: the drop playbook, the content pipeline, and the support automation are shared infrastructure now, not per-brand hacks.

### Operating Experience
- I run a high-volume TikTok content system across both brands — scripting, shooting, posting, and reading what actually converts rather than what performs.
- I've done creator partnerships end to end: sourcing, negotiation, contracting, delivery, and measuring whether the post moved anything.
- My revenue depends on whether the systems I built worked this week, which is a different relationship to shipping than a school project.
- [CONFIRM: monthly revenue or units moved, if you want a number in the room]
- [CONFIRM: total TikTok following / typical views per post across both brands]

## Technical Work
- I ship production automation with n8n, Twilio, Supabase, Voiceflow, and the Claude API, self-hosted on Railway.
- I use the Claude API in production, not in a demo — it answers real customers, and when it's wrong a real person is annoyed at my brand.
- I self-host on Railway, so I own the deploys, the environment, and the 2am failure when a webhook silently stops firing.
- I've learned the unglamorous parts of LLM products: retries, idempotency, prompt regressions after a change, and knowing which decisions should never be handed to a model.
- Supabase is my system of record, so I've had to think about schema, access, and what customer data an automated system is allowed to touch.
- [CONFIRM: the single automation you're proudest of, in one sentence — what it does and what it replaced]

## Responsible AI
- I co-lead the responsible AI club at NEST+m, where the members are the first generation who will never have known a pre-LLM classroom.
- Co-leading a responsible AI club means I hear, weekly, what AI actually looks like to 15- and 16-year-olds — which is not what it looks like in a policy paper written about them.
- I care about the gap between how AI safety is discussed by the people building it and how it lands on the people using it before they can vote.
- Building with the Claude API commercially and co-leading a responsible AI club at the same time means I get to test my opinions about model behavior against what a model actually does to my customers.

## Distinctive Angle
- Most people my age in an AI room are there as students. I'm there as an operator whose margins depend on the thing working.
- I sit at an unusual intersection: consumer brand operations, production LLM automation, and a room full of teenagers whose relationship to AI is being decided right now.
- I bring the demand side of AI, not just the supply side — I can say what an LLM feature is worth to a small business that has to pay for it.
- I'm from Brooklyn, in high school, and building commercially. That combination is rare in these rooms, and it's the part of the distribution the room usually doesn't have.

## What I Want From Rooms
- I want to be in rooms with the people building frontier models and the infrastructure around them, and to be useful in them rather than an audience member.
- I want feedback on the LLM automation I'm running in production from people who have shipped it at a scale I haven't.
- I want to find the operators and researchers I should be learning from over the next two years, before I'm applying to anything.
- I'm looking for one or two real conversations, not a badge — I'd rather leave with a hard critique of my stack than a photo.
- I'm happy to be useful: demo the stack, take notes, help run the room, or talk to anyone curious about what AI adoption looks like in a NYC public high school.

## Constraints
<!-- surfaced in drafts only when the application asks; also used for logistics answers -->
- I'm 16, so events with a 18+ or 21+ door policy need an explicit exception, and I'd rather ask about it up front than show up and be turned away.
- I'm in school on weekdays, so I'm most reliable on evenings after 5pm and weekends.
- I'm in Brooklyn and can get anywhere in Manhattan or Brooklyn on transit; I can't do anything that needs a car or an overnight.
- A parent or guardian can be reached if an organizer needs one for a minor, and I can get consent paperwork signed quickly.

## Do Not Claim
<!-- Never goes into a draft. The drafter prints this as a pre-send check. -->
- Do not imply the brands are bigger than they are, or use a revenue/follower number that isn't in this file.
- Do not describe the responsible AI club as school-endorsed policy work or as a research program.
- Do not claim a relationship with Anthropic, OpenAI, or Palantir, or imply anyone at those companies has vouched for you.
- Do not name a mutual contact in an application or outreach message unless they have said yes to being named.
- Do not describe yourself as a founder of anything that isn't Sidestock NYC or Yahad by Ari.
- Do not overstate the AI club's size or output; say what it is.
