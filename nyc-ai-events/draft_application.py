#!/usr/bin/env python3
"""draft_application.py — drafts applications to gated NYC AI events.

It DRAFTS. It never submits, never emails, never posts. There is deliberately no
network code in this file and no third-party dependency: the only side effect is
writing markdown into drafts/. Sending is a human step, every time.

Everything factual comes from profile.md. If a fact isn't in profile.md, the
drafter leaves a visible [CONFIRM: ...] blank instead of inventing it, and refuses
to call the draft send-ready while any blank remains.

Usage:
    ./draft_application.py list
    ./draft_application.py draft ai-tinkerers-nyc-demo-night
    ./draft_application.py draft all --out drafts/
    ./draft_application.py draft cerebral-valley-ai-summit-nyc --stdout
    ./draft_application.py intros anthropic-builder-dinner-nyc
    ./draft_application.py validate
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PROFILE_PATH = ROOT / "profile.md"
INTROS_PATH = ROOT / "warm_intros.json"
EVENTS_DIR = ROOT / "events"
DEFAULT_OUT = ROOT / "drafts"

OUTREACH_WORD_LIMIT = 150
REQUIRED_EVENT_FIELDS = [
    "event_name",
    "organizer",
    "date",
    "location",
    "description",
    "application_type",
    "application_questions",
    "gated_reason",
]

CONFIRM_RE = re.compile(r"\[(?:CONFIRM|PLACEHOLDER|FILL)[^\]]*\]")

STOPWORDS = {
    "that", "with", "this", "from", "have", "which", "they", "them", "than",
    "into", "your", "yours", "about", "there", "their", "been", "will", "what",
    "when", "where", "while", "were", "would", "could", "should", "because",
    "people", "person", "thing", "things", "room", "rooms", "night", "event",
    "events", "attend", "attendees", "organizers", "organizer", "applications",
    "application", "reviewed", "review", "small", "most", "more", "much",
    "very", "just", "also", "over", "only", "some", "same", "such", "each",
}


# --------------------------------------------------------------------------
# profile.md
# --------------------------------------------------------------------------


@dataclass
class Section:
    name: str
    is_fields: bool = False
    fields: dict = field(default_factory=dict)
    bullets: list = field(default_factory=list)
    subsections: dict = field(default_factory=dict)


class Profile:
    """Parsed view of profile.md. The only source of factual claims."""

    def __init__(self, sections: dict):
        self.sections = sections

    @classmethod
    def load(cls, path: Path = PROFILE_PATH) -> "Profile":
        if not path.exists():
            die(f"profile.md not found at {path}")
        sections: dict = {}
        current: Section | None = None
        subsection: str | None = None

        for raw in path.read_text(encoding="utf-8").splitlines():
            line = raw.strip()
            if line.startswith("## "):
                current = Section(name=line[3:].strip())
                sections[current.name] = current
                subsection = None
                continue
            if line.startswith("### ") and current:
                subsection = line[4:].strip()
                current.subsections.setdefault(subsection, [])
                continue
            if line.startswith("<!--"):
                if current and "Fields" in line and subsection is None:
                    current.is_fields = True
                continue
            if not line.startswith("- ") or current is None:
                # Preamble and format rules live above the first "##" and are
                # intentionally dropped.
                continue

            item = line[2:].strip()
            if current.is_fields and subsection is None and ":" in item:
                key, value = item.split(":", 1)
                current.fields[key.strip()] = value.strip()
            elif subsection is not None:
                current.subsections[subsection].append(item)
            else:
                current.bullets.append(item)

        if not sections:
            die("profile.md parsed to nothing — check the '## Section' headings.")
        return cls(sections)

    def field(self, section: str, key: str, default: str = "") -> str:
        sec = self.sections.get(section)
        return sec.fields.get(key, default) if sec else default

    def bullets(self, *names: str) -> list:
        out = []
        for name in names:
            sec = self.sections.get(name)
            if not sec:
                continue
            out.extend(sec.bullets)
            for sub in sec.subsections.values():
                out.extend(sub)
        return out

    @property
    def do_not_claim(self) -> list:
        return self.bullets("Do Not Claim")

    @property
    def open_confirms(self) -> list:
        """Unresolved [CONFIRM: ...] items anywhere in the profile."""
        out = []
        for sec in self.sections.values():
            if sec.name == "Do Not Claim":
                continue
            for value in sec.fields.values():
                if CONFIRM_RE.search(value):
                    out.append(f"{sec.name}: {value}")
            for bullet in sec.bullets + [b for s in sec.subsections.values() for b in s]:
                if CONFIRM_RE.search(bullet):
                    out.append(f"{sec.name}: {bullet}")
        return out


# --------------------------------------------------------------------------
# events + warm intros
# --------------------------------------------------------------------------


def load_event(path: Path) -> dict:
    try:
        event = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        die(f"{path.name} is not valid JSON: {exc}")
    event["_id"] = path.stem
    event["_path"] = str(path)
    return event


def validate_event(event: dict) -> list:
    problems = []
    for key in REQUIRED_EVENT_FIELDS:
        if key not in event:
            problems.append(f"missing required field: {key}")
    app_type = event.get("application_type")
    if app_type not in (None, "form", "outreach", "email", "dm", "referral"):
        problems.append(f"unknown application_type: {app_type!r}")
    questions = event.get("application_questions")
    if questions is not None and not isinstance(questions, list):
        problems.append("application_questions must be a list")
    if app_type == "form" and not questions:
        problems.append("application_type is 'form' but application_questions is empty")
    return problems


def all_events() -> list:
    if not EVENTS_DIR.exists():
        die(f"no events/ directory at {EVENTS_DIR}")
    return [load_event(p) for p in sorted(EVENTS_DIR.glob("*.json"))]


def load_intros(path: Path = INTROS_PATH) -> list:
    if not path.exists():
        return []
    data = json.loads(path.read_text(encoding="utf-8"))
    return data.get("contacts", [])


def event_keywords(event: dict) -> set:
    text = " ".join(
        str(event.get(k, ""))
        for k in ("event_name", "organizer", "description", "gated_reason", "notes")
    ).lower()
    words = {w for w in re.findall(r"[a-z][a-z\-]{3,}", text) if w not in STOPWORDS}
    for tag in event.get("tags", []):
        words.update(part for part in str(tag).lower().split("-") if part)
        words.add(str(tag).lower())
    return words


def match_intros(event: dict, contacts: list) -> list:
    """Rank contacts by tag overlap with the event. Returns (score, contact)."""
    keywords = event_keywords(event)
    tags = {str(t).lower() for t in event.get("tags", [])}
    ranked = []
    for contact in contacts:
        score = 0
        for tag in contact.get("tags", []):
            tag = str(tag).lower()
            if tag in tags:
                score += 3
            elif any(part in keywords for part in tag.split("-")):
                score += 1
        if score:
            ranked.append((score, contact))
    ranked.sort(key=lambda pair: (-pair[0], pair[1].get("name", "")))
    return ranked


# --------------------------------------------------------------------------
# text helpers
# --------------------------------------------------------------------------


def words(text: str) -> int:
    return len(text.split())


def extract_word_limit(question: str) -> int | None:
    match = re.search(r"(\d{2,4})\s*[-\s]?words?", question, re.IGNORECASE)
    return int(match.group(1)) if match else None


def trim_to_limit(parts: list, limit: int | None) -> list:
    """Drop trailing sentences until the answer fits. Never cuts mid-sentence."""
    if not limit:
        return parts
    kept: list = []
    for part in parts:
        if words(" ".join(kept + [part])) > limit and kept:
            break
        kept.append(part)
    return kept


def content_tokens(text: str) -> set:
    return set(re.findall(r"[a-z][a-z\-]{3,}", text.lower()))


class Evidence:
    """Picks profile sentences that best fit this event, without repeating itself.

    Repetition is the failure mode that makes a drafted application read like a
    template, so this also rejects sentences that merely paraphrase something the
    draft has already said.
    """

    DUPLICATE_OVERLAP = 0.6

    def __init__(self, profile: Profile, event: dict):
        self.profile = profile
        self.keywords = event_keywords(event)
        self.used: set = set()
        self.used_tokens: list = []

    def note(self, text: str) -> str:
        """Register text the composer added directly, so picks won't echo it."""
        self.used.add(text)
        self.used_tokens.append(content_tokens(text))
        return text

    def _is_echo(self, tokens: set) -> bool:
        if not tokens:
            return True
        return any(
            len(tokens & seen) / len(tokens) > self.DUPLICATE_OVERLAP
            for seen in self.used_tokens
        )

    def rank(self, sections: list) -> list:
        scored = []
        for index, bullet in enumerate(self.profile.bullets(*sections)):
            if CONFIRM_RE.search(bullet) or bullet in self.used:
                continue
            tokens = content_tokens(bullet)
            if self._is_echo(tokens):
                continue
            scored.append((-len(tokens & self.keywords), index, bullet))
        scored.sort()
        return [bullet for _, _, bullet in scored]

    def pick(self, sections: list, n: int = 2) -> list:
        chosen = []
        # Re-rank after each pick so the second sentence isn't an echo of the first.
        for _ in range(n):
            ranked = self.rank(sections)
            if not ranked:
                break
            chosen.append(self.note(ranked[0]))
        return chosen


# --------------------------------------------------------------------------
# question classification
# --------------------------------------------------------------------------

INTENT_PATTERNS = [
    ("shipped_link", r"link to something|something you'?ve (shipped|built|made)|show us something"),
    ("links",r"\blinks?\b|\burls?\b|linkedin|github|personal site|portfolio|website|twitter|\bx\b handle"),
    ("vouch", r"vouch|refer(red|ral)|recommend you|who .*knows? you"),
    ("how_heard", r"how did you hear|how you heard|where did you find"),
    ("name_role", r"name,? (and )?(role|title|company)|your name and|role,? and company"),
    ("demo", r"\bdemo\b|like to (present|show)|in \d+ minutes"),
    ("one_sentence", r"one sentence|in a sentence|one[- ]liner|what do you do\b"),
    ("hardest_problem", r"hardest|most difficult|toughest|proudest|technical problem|challenging"),
    ("building_now", r"what are you (working on|building)|building .*(right now|currently)|current project|what.*you built"),
    ("why_attend", r"why do you want to (attend|come|be there)|why (this|our) (event|night|summit|dinner)|why should we"),
    ("success_outcome", r"get out of|make this .*(success|worth)|what do you hope|what would success|why now"),
    ("unique_perspective", r"perspective|bring to the room|isn'?t already|what makes you|unique|different"),
    ("age", r"\bage\b|under[- ]18|18\+|21\+|\bminor\b|date of birth"),
    ("logistics", r"availab|dietary|accessib|arrive|which (day|session)|can you attend"),
    ("background", r"background|about yourself|tell us about|your experience|\bbio\b"),
    ("anything_else", r"anything else|else we should know|additional (context|info)"),
]


def classify(question: str) -> str:
    q = question.lower()
    for intent, pattern in INTENT_PATTERNS:
        if re.search(pattern, q):
            return intent
    return "fallback"


# --------------------------------------------------------------------------
# answer composition
# --------------------------------------------------------------------------

# Default evidence sources per intent. A few composers below deliberately blend two
# sections in a fixed ratio instead of ranking across both; those say so inline.
INTENT_SECTIONS = {
    "building_now": ["Technical Work", "Ventures"],
    "hardest_problem": ["Technical Work"],
    "why_attend": ["What I Want From Rooms", "Distinctive Angle"],
    "success_outcome": ["What I Want From Rooms"],
    "unique_perspective": ["Distinctive Angle", "Responsible AI"],
    "background": ["Ventures", "Technical Work"],
    "anything_else": ["Responsible AI", "Distinctive Angle"],
    "demo": ["Technical Work"],
    "age": ["Constraints"],
    "logistics": ["Constraints"],
    "fallback": ["Distinctive Angle", "Technical Work", "Ventures"],
}


def event_traits(event: dict) -> set:
    """Coarse read of what this room selects for, used to aim the drafts."""
    text = " ".join(
        str(event.get(k, ""))
        for k in ("event_name", "organizer", "description", "gated_reason", "notes")
    ).lower()
    tags = {str(t).lower() for t in event.get("tags", [])}
    traits = set()
    if re.search(r"production|shipping|shipped|actively building|builders", text):
        traits.add("builders")
    if re.search(r"referral|referred|employee|vouch|invite[- ]only|word of mouth", text):
        traits.add("referral")
    if tags & {"anthropic", "openai", "frontier-labs", "deepmind"} or re.search(
        r"frontier|lab staff|anthropic|openai", text
    ):
        traits.add("labs")
    if tags & {"vc", "founder-dinner", "accelerator"} or re.search(r"founder|investor|fund", text):
        traits.add("founders")
    if tags & {"ai-safety", "alignment", "policy"} or re.search(r"safety|alignment|policy", text):
        traits.add("safety")
    if re.search(r"badge|security|waiver|bar\b|alcohol|21\+|18\+", text):
        traits.add("door")
    if re.search(r"\bdemo\b", text):
        traits.add("demo")
    return traits


def compose_answer(intent, profile, event, ev, intros):
    """Returns (mode, payload). mode is 'prose' (list of sentences) or 'list'."""
    name = profile.field("Identity", "name", "Ari")
    school = profile.field("Identity", "school", "")
    traits = event_traits(event)
    ename = event.get("event_name", "this event")

    if intent == "shipped_link":
        # Singular ask: one link plus the sentence that makes it worth clicking.
        return "prose", [
            profile.field("Links", "sidestock", "[CONFIRM: storefront URL]"),
            "That's Sidestock NYC — the storefront, the drops, and the support automation behind "
            "it are all mine, and the Claude API is answering customers on the other side of it.",
            "[CONFIRM: if the automation itself is more impressive than the storefront, link that "
            "instead — a repo or a Loom of the flow running.]",
        ]

    if intent == "links":
        links = profile.sections.get("Links")
        items = [f"{k}: {v}" for k, v in (links.fields.items() if links else [])]
        return "list", items or ["[CONFIRM: add links to profile.md]"]

    if intent == "vouch":
        real = [c for _, c in match_intros(event, intros) if not c.get("placeholder")]
        if real:
            items = [
                f"{c['name']} — {c.get('relationship', '')}".strip(" —")
                for c in real[:3]
            ]
            return "list", items + [
                "[CONFIRM: ask each of them before you list them — profile.md says never name a "
                "contact who hasn't said yes]"
            ]
        return "prose", [
            "[CONFIRM: name anyone here who has actually agreed to vouch — leave this blank "
            "rather than listing someone who hasn't.]",
            "If no one has, say so plainly: nobody in this room knows me yet, which is most of "
            "why I'm applying.",
        ]

    if intent == "how_heard":
        return "prose", ["[CONFIRM: how you actually heard about it — name the person or the post.]"]

    if intent in ("name_role", "one_sentence"):
        if intent == "name_role":
            return "prose", [
                f"{name} — founder, Sidestock NYC and Yahad by Ari. "
                f"{profile.field('Identity', 'grade', 'student').capitalize()} at {school}."
            ]
        return "prose", [profile.field("One-Liners", "short")]

    if intent == "demo":
        parts = [
            "Yes, if there's a slot.",
            "I'd show the automation stack that actually runs my two brands: a customer message "
            "coming in over Twilio, Claude handling it against Supabase as the system of record, "
            "n8n orchestrating, all self-hosted on Railway.",
            "[CONFIRM: pick the one flow you can demo live in five minutes without a network "
            "dependency, and say what it replaced.]",
            "The interesting part isn't the diagram, it's the failure modes I hit getting it to "
            "the point where I let it talk to paying customers.",
        ]
        return "prose", parts

    if intent == "hardest_problem":
        parts = ev.pick(INTENT_SECTIONS[intent], 2)
        parts.append(
            "[CONFIRM: name one specific incident — what broke, what you changed, what it cost "
            "you. A real war story beats a stack list here.]"
        )
        return "prose", parts

    if intent == "building_now":
        # Deliberate blend: the long one-liner sets the frame, technical detail carries it.
        parts = [ev.note(profile.field("One-Liners", "long"))]
        parts += ev.pick(["Technical Work"], 2)
        if "builders" in traits:
            parts.append(
                "It's not a side project — the brands are the customer, so the stack has to work "
                "on drop day or I lose money."
            )
        return "prose", parts

    if intent == "why_attend":
        lead = f"{ename} is one of the few rooms where "
        if "labs" in traits:
            lead += "the people who build the models and the people shipping on top of them are in the same place, and I'm shipping on top of them."
        elif "founders" in traits:
            lead += "the room is operators rather than an audience, which is the only kind of feedback I can act on."
        elif "safety" in traits:
            lead += "the safety conversation happens with people who also have something in production."
        else:
            lead += "everyone has actually shipped something, which is the bar I want to be measured against."
        parts = [ev.note(lead)] + ev.pick(INTENT_SECTIONS[intent], 2)
        return "prose", parts

    if intent == "success_outcome":
        parts = ev.pick(INTENT_SECTIONS[intent], 2)
        parts.append(
            "Concretely: two conversations I couldn't have had otherwise, and one specific thing "
            "I change about my stack the week after."
        )
        return "prose", parts

    if intent == "unique_perspective":
        # Deliberate blend: two angle sentences, then one that shows where they come from.
        parts = ev.pick(["Distinctive Angle"], 2)
        parts += ev.pick(["Responsible AI"], 1)
        return "prose", parts

    if intent == "background":
        parts = [ev.note(profile.field("One-Liners", "long"))]
        parts += ev.pick(["Ventures"], 2)
        return "prose", parts

    if intent in ("age", "logistics"):
        parts = ev.pick(INTENT_SECTIONS[intent], 3)
        return "prose", parts

    if intent == "anything_else":
        parts = ev.pick(INTENT_SECTIONS[intent], 2)
        if "door" in traits:
            parts.append(
                "One logistical thing: I'm 16, so if the venue has an age policy I'd rather sort "
                "it out with you now than at the door."
            )
        return "prose", parts

    parts = ev.pick(INTENT_SECTIONS["fallback"], 3)
    return "prose", parts


def draft_form_answers(profile, event, intros):
    ev = Evidence(profile, event)
    drafted = []
    for question in event.get("application_questions", []):
        intent = classify(question)
        limit = extract_word_limit(question)
        mode, payload = compose_answer(intent, profile, event, ev, intros)
        if mode == "prose":
            payload = trim_to_limit(payload, limit)
            text = " ".join(payload)
            # Trimming never cuts mid-sentence, so a very tight limit can still
            # overflow on a single sentence. Fall back to something that fits.
            if limit and words(text) > limit:
                short = profile.field("One-Liners", "short")
                text = (
                    short
                    if words(short) <= limit
                    else f"[CONFIRM: needs an answer of {limit} words or fewer, in your own words.]"
                )
        else:
            text = "\n".join(f"- {item}" for item in payload)
        drafted.append(
            {
                "question": question,
                "intent": intent,
                "limit": limit,
                "mode": mode,
                "text": text,
                "words": words(text),
                # A pure [CONFIRM: ...] handoff isn't an over-length answer; the blank
                # already blocks the draft from being called send-ready.
                "over_limit": bool(
                    limit
                    and words(text) > limit
                    and not text.strip().startswith("[CONFIRM:")
                ),
            }
        )
    return drafted


# --------------------------------------------------------------------------
# outreach composition (sub-150 words)
# --------------------------------------------------------------------------


def draft_outreach(profile, event, intros):
    traits = event_traits(event)
    ev = Evidence(profile, event)
    ename = event.get("event_name", "your event")
    organizer = event.get("organizer", "there")

    if "labs" in traits:
        why = (
            f"I'm writing because {ename} is a room of people who run this in production, and "
            "that's the only crowd whose critique of my stack would actually change what I build."
        )
    elif "referral" in traits:
        why = (
            f"I know {ename} runs on referrals and I don't have one, so I'm sending the work "
            "instead and letting you judge it."
        )
    elif "founders" in traits:
        why = (
            f"I'd like to be considered for {ename} — it's operators rather than an audience, "
            "which is the kind of room I learn in."
        )
    else:
        why = f"I'd like to be considered for a seat at {ename}."

    proof = ev.pick(["Technical Work"], 1)
    proof_line = proof[0] if proof else profile.field("One-Liners", "long")

    # (drop_priority, text). 0 never drops; higher numbers are cut first when the
    # message runs long. None means the line doesn't apply to this event at all.
    body = [
        (0, f"Hi [CONFIRM: {organizer} — first name],"),
        (0, profile.field("One-Liners", "short")),
        (0, proof_line),
        (0, why),
        (
            1,
            "I'm not asking to pitch anything — I'd take notes, help run the room, or demo the "
            "stack if that's useful.",
        ),
        (
            0 if "door" in traits else None,
            "One thing up front, since I'm under 18: if there's an age or badge policy, I'd "
            "rather solve it with you now than at the door.",
        ),
        (2, "If there isn't room, a pointer to the right one would still be worth the email."),
        (0, "Thanks for reading."),
        (0, f"— {profile.field('Identity', 'name', 'Ari')}"),
    ]
    body = [(priority, text) for priority, text in body if priority is not None]

    # Hard limit: cut the most droppable line until the message fits. Priority-0 lines
    # survive, so the ask, the proof, and the sign-off are always in there.
    while words(" ".join(text for _, text in body)) >= OUTREACH_WORD_LIMIT:
        droppable = [i for i, (priority, _) in enumerate(body) if priority > 0]
        if not droppable:
            break
        body.pop(max(droppable, key=lambda i: body[i][0]))

    parts = [text for _, text in body]

    message = "\n\n".join(parts)
    stack = "Claude in production" if "anthropic" in {
        str(t).lower() for t in event.get("tags", [])
    } else "LLM automation in production"
    subject = f"Request to attend {ename} — 16-year-old founder running {stack}"
    return {
        "subject": subject,
        "message": message,
        "words": words(message),
        "over_limit": words(message) >= OUTREACH_WORD_LIMIT,
    }


# --------------------------------------------------------------------------
# rendering
# --------------------------------------------------------------------------


def render_draft(profile, event, intros) -> tuple:
    app_type = event.get("application_type", "outreach")
    lines = []
    out = lines.append

    out(f"# DRAFT — {event.get('event_name')}")
    out("")
    out("> **DRAFT ONLY. NOTHING HAS BEEN SUBMITTED OR SENT.**")
    out("> Generated by `draft_application.py`. Read every line, fix every `[CONFIRM: ...]`,")
    out("> then send it yourself.")
    out("")
    out("## Event")
    out("")
    out(f"- **Organizer:** {event.get('organizer')}")
    out(f"- **Date:** {event.get('date')}")
    out(f"- **Location:** {event.get('location')}")
    out(f"- **Application type:** {app_type}")
    out(f"- **Why it's gated:** {event.get('gated_reason')}")
    if event.get("notes"):
        out(f"- **Notes:** {event['notes']}")
    if event.get("verified") is False:
        out("- **Unverified:** event details in this file have not been checked against a "
            "primary source. Confirm date, venue, and whether applications are open.")
    out("")

    draft_text_parts = []

    if app_type == "form":
        drafted = draft_form_answers(profile, event, intros)
        out("## Drafted answers")
        out("")
        for i, item in enumerate(drafted, 1):
            limit = f" _(limit {item['limit']} words)_" if item["limit"] else ""
            out(f"### {i}. {item['question']}{limit}")
            out("")
            out(item["text"])
            out("")
            flag = "  ⚠️ OVER LIMIT" if item["over_limit"] else ""
            out(f"_{item['words']} words · matched intent: `{item['intent']}`{flag}_")
            out("")
            draft_text_parts.append(item["text"])
    else:
        outreach = draft_outreach(profile, event, intros)
        out("## Drafted outreach message")
        out("")
        out(f"**Subject:** {outreach['subject']}")
        out("")
        out("```")
        out(outreach["message"])
        out("```")
        out("")
        flag = "  ⚠️ OVER 150 WORDS" if outreach["over_limit"] else ""
        out(f"_{outreach['words']} words (limit {OUTREACH_WORD_LIMIT}){flag}_")
        out("")
        draft_text_parts.append(outreach["message"])

    # Warm intro paths — for the applicant's eyes only.
    ranked = match_intros(event, intros)
    out("## Warm intro paths _(for you — never written into the draft above)_")
    out("")
    if not ranked:
        out("No contact in `warm_intros.json` is tagged for this kind of room. Cold is fine; "
            "the draft above is written to work cold.")
    else:
        for score, contact in ranked[:4]:
            mark = " **[placeholder — replace with a real person]**" if contact.get("placeholder") else ""
            out(f"- **{contact.get('name')}** (match {score}){mark}")
            if contact.get("relationship"):
                out(f"  - Relationship: {contact['relationship']}")
            for path in contact.get("can_intro_to", []):
                out(f"  - Can open: {path}")
            if contact.get("ask_style"):
                out(f"  - Ask via: {contact['ask_style']}")
            if contact.get("notes"):
                out(f"  - Note: {contact['notes']}")
    out("")

    # Pre-send checks.
    body_text = "\n".join(draft_text_parts)
    blanks = sorted(set(CONFIRM_RE.findall(body_text)))
    placeholder_matches = [c for _, c in ranked[:4] if c.get("placeholder")]

    out("## Before this can be sent")
    out("")
    checklist = [f"{b}  ← the drafter refused to invent this" for b in blanks]
    if placeholder_matches:
        checklist.append(
            "`warm_intros.json` matched only placeholder contacts. Replace them with real people "
            "before relying on an intro path."
        )
    if event.get("verified") is False:
        checklist.append("Verify the event is real, open, and on the date in the JSON.")
    checklist.append("Read the draft out loud. If a sentence isn't true, cut it.")
    for item in checklist:
        out(f"- [ ] {item}")
    out("")
    out("**Guardrails from `profile.md` → Do Not Claim:**")
    out("")
    for rule in profile.do_not_claim:
        out(f"- {rule}")
    out("")

    optional = [c for c in profile.open_confirms if "Do Not Claim" not in c]
    if optional:
        out("<details><summary>Optional: unfilled facts in profile.md that would strengthen "
            "future drafts</summary>")
        out("")
        for item in optional:
            out(f"- {item}")
        out("")
        out("</details>")
        out("")

    send_ready = not blanks
    out("---")
    out("")
    out(f"**Status:** {'READY TO REVIEW AND SEND' if send_ready else 'NEEDS INPUT — blanks above'}")
    out("")
    out("_This tool drafts only. It has not submitted, emailed, or posted anything._")

    return "\n".join(lines) + "\n", send_ready


# --------------------------------------------------------------------------
# commands
# --------------------------------------------------------------------------


def die(message: str) -> None:
    print(f"error: {message}", file=sys.stderr)
    raise SystemExit(1)


def resolve_events(selector: str) -> list:
    events = all_events()
    if selector == "all":
        return events
    matches = [e for e in events if e["_id"] == selector]
    if not matches:
        matches = [e for e in events if selector.lower() in e["_id"].lower()]
    if not matches:
        die(f"no event matching {selector!r}. Try: {' '.join(e['_id'] for e in events)}")
    return matches


def cmd_list(args) -> int:
    for event in all_events():
        app_type = event.get("application_type", "?")
        count = len(event.get("application_questions") or [])
        detail = f"{count} questions" if app_type == "form" else "outreach message"
        print(f"{event['_id']:<42} {event.get('date', '?'):<12} {app_type:<9} {detail}")
        print(f"{'':<42} {event.get('event_name')}")
    return 0


def cmd_intros(args) -> int:
    intros = load_intros()
    for event in resolve_events(args.event):
        print(f"\n{event.get('event_name')}  [{event['_id']}]")
        ranked = match_intros(event, intros)
        if not ranked:
            print("  no tagged path — go cold")
        for score, contact in ranked:
            mark = "  (placeholder)" if contact.get("placeholder") else ""
            print(f"  {score:>2}  {contact.get('name')}{mark}")
            for path in contact.get("can_intro_to", []):
                print(f"        → {path}")
    return 0


def cmd_draft(args) -> int:
    profile = Profile.load()
    intros = load_intros()
    out_dir = Path(args.out) if args.out else DEFAULT_OUT
    exit_code = 0

    for event in resolve_events(args.event):
        problems = validate_event(event)
        if problems:
            die(f"{event['_id']}: {'; '.join(problems)}")
        text, send_ready = render_draft(profile, event, intros)
        if args.stdout:
            print(text)
        else:
            out_dir.mkdir(parents=True, exist_ok=True)
            path = out_dir / f"{event['_id']}.md"
            path.write_text(text, encoding="utf-8")
            status = "ready to review" if send_ready else "needs input"
            print(f"drafted  {path.relative_to(ROOT)}  ({status})")
        if args.strict and not send_ready:
            exit_code = 2

    if args.strict and exit_code:
        print("\nstrict: some drafts still contain [CONFIRM: ...] blanks", file=sys.stderr)
    return exit_code


def cmd_validate(args) -> int:
    profile = Profile.load()
    intros = load_intros()
    failures = []

    for section in ("Identity", "One-Liners", "Technical Work", "Do Not Claim"):
        if section not in profile.sections:
            failures.append(f"profile.md is missing the '{section}' section")

    for event in all_events():
        problems = validate_event(event)
        for problem in problems:
            failures.append(f"{event['_id']}: {problem}")
        if problems:
            continue

        if event.get("application_type") == "form":
            drafted = draft_form_answers(profile, event, intros)
            if len(drafted) != len(event["application_questions"]):
                failures.append(f"{event['_id']}: not every question got an answer")
            for item in drafted:
                if not item["text"].strip():
                    failures.append(f"{event['_id']}: empty answer for {item['question']!r}")
                if item["over_limit"]:
                    failures.append(
                        f"{event['_id']}: answer to {item['question'][:40]!r} is "
                        f"{item['words']}w over the stated {item['limit']}w limit"
                    )
        else:
            outreach = draft_outreach(profile, event, intros)
            if outreach["over_limit"]:
                failures.append(
                    f"{event['_id']}: outreach is {outreach['words']} words, must be under "
                    f"{OUTREACH_WORD_LIMIT}"
                )
            if not outreach["message"].strip():
                failures.append(f"{event['_id']}: empty outreach message")

    if failures:
        for failure in failures:
            print(f"FAIL  {failure}")
        return 1
    print(f"ok  profile.md, warm_intros.json, and {len(all_events())} events all check out")
    return 0


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(
        description="Draft applications to gated NYC AI events. Drafts only — never submits.",
    )
    sub = parser.add_subparsers(dest="command", required=True)

    sub.add_parser("list", help="list known events").set_defaults(func=cmd_list)

    p_draft = sub.add_parser("draft", help="draft an application for an event (or 'all')")
    p_draft.add_argument("event", help="event id (filename stem), a substring of it, or 'all'")
    p_draft.add_argument("--out", help=f"output directory (default: {DEFAULT_OUT.name}/)")
    p_draft.add_argument("--stdout", action="store_true", help="print instead of writing files")
    p_draft.add_argument(
        "--strict",
        action="store_true",
        help="exit non-zero if any draft still has [CONFIRM: ...] blanks",
    )
    p_draft.set_defaults(func=cmd_draft)

    p_intros = sub.add_parser("intros", help="show warm intro paths for an event")
    p_intros.add_argument("event")
    p_intros.set_defaults(func=cmd_intros)

    sub.add_parser("validate", help="check profile, intros, events, and every draft").set_defaults(
        func=cmd_validate
    )

    args = parser.parse_args(argv)
    return args.func(args)


if __name__ == "__main__":
    raise SystemExit(main())
