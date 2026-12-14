/*
 * SAMPLE CONTENT: edit this file to change the built-in clients.
 *
 * Everything here is fictional. Each client needs:
 *   id        unique, lowercase, no spaces (used as the localStorage key)
 *   name      shown in the dropdown
 *   business  short description of the business
 *   lesson    { title, goal, steps: [ ... ] }
 *   example   { before, after }   "after" is shown as EXAMPLE AI output
 *   prompt    reusable prompt the client copies into their AI tool
 *   tasks     exactly two: { id, title, instructions, input, checklist: [ ... ] }
 *
 * After editing, reload the page. If you already saved edits for a client
 * in the Tutor view, those saved edits win. Use "Reset to sample" there to
 * pick up changes from this file.
 */
window.SAMPLE_CLIENTS = [
  {
    id: "rosas-taqueria",
    name: "Rosa's Taqueria",
    business: "Restaurant, 14 staff, Jackson Heights",
    lesson: {
      title: "Turn rough staff notes into a weekly update",
      goal: "Take the scraps your managers jot down during the week and get a clear, friendly update your whole team can read in two minutes.",
      steps: [
        "Collect the week's notes as they are. Typos and shorthand are fine.",
        "Paste them into the prompt below. Tell the AI who reads the update (line cooks, servers, or everyone).",
        "Ask for fixed sections: Schedule changes, Menu and supplies, Reminders, Shout outs, Questions for the manager.",
        "Check every date, name, and number against your notes. The AI must not invent anything.",
        "Edit the tone so it sounds like you, then post it to the staff group chat or print it for the board."
      ]
    },
    example: {
      before:
"mon - walk in fridge making noise again, called Tony repair tues 10am\n" +
"carlos out thurs+fri (cousin wedding) - Luis covering grill?? confirm\n" +
"new tortilla supplier starts next wk, Sat delivery not Fri\n" +
"ppl keep leaving bus tubs by back door, fire marshal thing\n" +
"Dani got 2 great yelp mentions!!\n" +
"al pastor 86 by 8pm sat, need to prep more\n" +
"staff meal moved to 3:30",
      after:
"WEEKLY UPDATE: Rosa's Taqueria\n\n" +
"Schedule changes\n" +
"• Carlos is out Thursday and Friday. Luis is covering grill (to be confirmed).\n" +
"• Staff meal is now at 3:30.\n\n" +
"Menu and supplies\n" +
"• Al pastor sold out by 8pm Saturday. Prep more for this weekend.\n" +
"• New tortilla supplier starts next week. Delivery moves to Saturday (not Friday).\n\n" +
"Reminders\n" +
"• Do not leave bus tubs by the back door. It blocks the fire exit.\n" +
"• Walk in fridge repair is Tuesday at 10am. Keep the area clear.\n\n" +
"Shout outs\n" +
"• Dani was named in two great Yelp reviews this week. Nice work!\n\n" +
"Questions for the manager\n" +
"• Has Luis confirmed he can cover Thursday and Friday?"
    },
    prompt:
"You are helping the manager of a small neighborhood restaurant write a weekly staff update.\n\n" +
"Turn the rough notes below into a clear update with these sections:\n" +
"1. Schedule changes\n2. Menu and supplies\n3. Reminders\n4. Shout outs\n5. Questions for the manager\n\n" +
"Rules:\n" +
"• Use short bullet points in plain, friendly language. Readers are kitchen and floor staff reading on their phones.\n" +
"• Keep it under 200 words.\n" +
"• Use only facts from the notes. Do not invent names, dates, times, or numbers.\n" +
"• If something is unclear or unconfirmed, put it under \"Questions for the manager\" instead of guessing.\n" +
"• Skip any section that has nothing in it.\n\n" +
"Notes:\n[PASTE THIS WEEK'S NOTES HERE]",
    tasks: [
      {
        id: "t1",
        title: "Write this week's update",
        instructions: "Copy the prompt, replace the placeholder with the notes below, run it in your AI tool, then review the result with the checklist.",
        input:
"health inspector came wed, all good but need new thermometer in reach in\n" +
"Maria starting as new server sat, Jess training her\n" +
"price of avocados up, guac now $4 extra (was 3)\n" +
"dish machine leaking again?? maybe just the hose\n" +
"closing early Sun 12/21 for staff party, 8pm\n" +
"Kev crushed the catering order friday",
        checklist: [
          "Every date, time, and price matches the notes (guac $4, Sun 12/21, 8pm).",
          "Nothing was invented that isn't in the notes.",
          "The unclear item (dish machine) is listed as a question, not a fact.",
          "It reads easily on a phone in under two minutes.",
          "It sounds like you. You edited at least one line."
        ]
      },
      {
        id: "t2",
        title: "Make a short group chat version",
        instructions: "Take the update you wrote in task 1 and ask the AI: \"Shorten this into a text message under 60 words for the staff group chat. Keep only what changes someone's shift.\"",
        input: "(Use your finished update from task 1.)",
        checklist: [
          "Under 60 words.",
          "Kept every schedule change and early closing.",
          "Dropped nice to know items that don't affect a shift.",
          "No new facts appeared while shortening."
        ]
      }
    ]
  },

  {
    id: "sharp-line-barbershop",
    name: "Sharp Line Barbershop",
    business: "Barbershop, 4 chairs, Bed Stuy",
    lesson: {
      title: "Rewrite unclear service descriptions",
      goal: "Turn a confusing service list into descriptions a new customer understands at a glance: what they get, how long it takes, and what it costs.",
      steps: [
        "Copy your current service list exactly as it appears on your wall, booking app, or Instagram.",
        "Paste it into the prompt below with the real prices and times you charge.",
        "Ask for one entry per service: name, price, time, and one sentence on what is included.",
        "Check that no price, time, or add on changed. The AI should not upsell or invent services.",
        "Read it as a first time customer. If you'd still have a question, fix that line."
      ]
    },
    example: {
      before:
"FADE $35 (skin +5)\n" +
"Cut n Beard 50\n" +
"lineup only 15 - no walk ins after 7\n" +
"KIDS 25 (12 and under) / design ++\n" +
"hot towel avail",
      after:
"Fade, $35 (about 40 min)\n" +
"Clippers blended from short on the sides to longer on top. Want it down to the skin? Ask for a skin fade, +$5.\n\n" +
"Haircut and Beard, $50 (about 50 min)\n" +
"Any haircut plus a beard trim and shape up.\n\n" +
"Lineup, $15 (about 15 min)\n" +
"Clean edges around the hairline and beard. No full cut. Appointments only after 7pm.\n\n" +
"Kids Cut, $25 (12 and under, about 30 min)\n" +
"Any style for kids. Designs available for an added charge. Ask your barber for the price.\n\n" +
"Add on: Hot towel\n" +
"Available with any service. Ask your barber."
    },
    prompt:
"You are helping a neighborhood barbershop rewrite its service menu so first time customers understand it.\n\n" +
"Rewrite each service below as:\n" +
"Service name, price (about X min)\n" +
"One or two plain sentences on what is included.\n\n" +
"Rules:\n" +
"• Keep every price, time, and condition exactly as written. Do not change or round numbers.\n" +
"• Do not add services, discounts, or upsells that are not in the list.\n" +
"• Explain any slang or shorthand (for example \"skin\" or \"++\") in plain words.\n" +
"• If a price or time is missing, write [ASK OWNER] instead of guessing.\n" +
"• Friendly and confident tone. No emojis.\n\n" +
"Current service list:\n[PASTE YOUR SERVICE LIST HERE]",
    tasks: [
      {
        id: "t1",
        title: "Rewrite the weekend menu board",
        instructions: "Copy the prompt, paste the list below in place of the placeholder, run it, then review with the checklist.",
        input:
"BEARD SCULPT 30 w/ razor\n" +
"Taper $32\n" +
"wash + style 20 (add to any)\n" +
"Sr cut 22 (65+) wkdays only\n" +
"enhancements ask",
        checklist: [
          "Every price matches the original ($30, $32, $20, $22).",
          "\"Weekdays only\" and \"65+\" conditions are still there.",
          "Missing times or the \"enhancements\" price are marked [ASK OWNER], not guessed.",
          "A first time customer could pick a service without asking a question.",
          "No new services or discounts were added."
        ]
      },
      {
        id: "t2",
        title: "Fit it in a booking app",
        instructions: "Booking apps often cap descriptions at about 150 characters. Ask the AI: \"Shorten each description to under 150 characters. Keep price and time.\" Then review.",
        input: "(Use your rewritten menu from task 1.)",
        checklist: [
          "Each description is under 150 characters.",
          "Price and time survived shortening on every line.",
          "Still clear what is included in each service.",
          "Nothing new was added while shortening."
        ]
      }
    ]
  },

  {
    id: "beacon-marketing",
    name: "Beacon Marketing",
    business: "Marketing agency, 9 people, Flatiron",
    lesson: {
      title: "Turn meeting notes into action items",
      goal: "Go from messy meeting notes to a list of who does what by when, ready to paste into your project tool or a follow up email.",
      steps: [
        "Paste the raw notes right after the meeting, while you still remember the context.",
        "Use the prompt below. It asks for owner, task, due date, and open questions.",
        "Check that every action has a real owner from the meeting. No \"the team\".",
        "Anything without a clear owner or date goes to Open questions. Do not let the AI assign one.",
        "Send the list to attendees within an hour and ask them to flag anything wrong."
      ]
    },
    example: {
      before:
"Kickoff - Harbor Bakery spring campaign\n" +
"attendees: Priya, Marcus, Jen, (client) Sam\n" +
"sam wants launch before mother's day, budget still tbd\n" +
"Marcus to draft 3 concepts, end of next week?\n" +
"Jen pulling last yr IG numbers\n" +
"photoshoot - need location, maybe the bakery itself\n" +
"Priya send SOW revision to Sam by Fri\n" +
"someone check if they still use old logo",
      after:
"ACTION ITEMS: Harbor Bakery spring campaign kickoff\n\n" +
"Owner | Action | Due\n" +
"Priya | Send revised SOW to Sam | Friday\n" +
"Marcus | Draft 3 campaign concepts | End of next week (to confirm)\n" +
"Jen | Pull last year's Instagram numbers | Not set\n\n" +
"Decisions\n" +
"• Launch target: before Mother's Day.\n\n" +
"Open questions\n" +
"• Budget is still to be decided. Who follows up with Sam?\n" +
"• Photoshoot location: is the bakery confirmed? Who owns this?\n" +
"• Is the client still using the old logo? No owner assigned."
    },
    prompt:
"You are helping a small marketing agency turn meeting notes into clear action items.\n\n" +
"From the notes below, produce:\n" +
"1. A table with columns Owner | Action | Due\n" +
"2. Decisions made\n" +
"3. Open questions\n\n" +
"Rules:\n" +
"• Only list an owner if the notes name one. Never assign work to someone yourself.\n" +
"• Only list a due date if the notes give one. Otherwise write \"Not set\".\n" +
"• Mark any date with a question mark in the notes as \"(to confirm)\".\n" +
"• Anything with no owner, or that sounds undecided, goes under Open questions.\n" +
"• Start each action with a verb. Keep each line short.\n" +
"• Do not add tasks that were not discussed.\n\n" +
"Meeting notes:\n[PASTE YOUR MEETING NOTES HERE]",
    tasks: [
      {
        id: "t1",
        title: "Process the weekly status meeting",
        instructions: "Copy the prompt, paste the notes below in place of the placeholder, run it, then review with the checklist.",
        input:
"Weekly status 12/9 - Priya, Marcus, Jen, Omar\n" +
"Greenpoint Gym: ads live, CTR low. Omar to test new headline by Wed\n" +
"Harbor Bakery: concepts approved (#2), Marcus to do final files\n" +
"need new freelancer for video, Priya asking around\n" +
"Jen out 12/23 - 1/2\n" +
"invoice for Lotus Spa overdue?? who's chasing\n" +
"Q1 planning mtg - pick date",
        checklist: [
          "Every owner is someone named in the notes.",
          "Only Omar's task has a due date (Wednesday). Others say \"Not set\".",
          "The overdue invoice and Q1 meeting date are open questions, not assigned.",
          "\"Concept #2 approved\" is listed as a decision.",
          "No tasks appear that weren't in the notes."
        ]
      },
      {
        id: "t2",
        title: "Draft the follow up email",
        instructions: "Ask the AI: \"Turn these action items into a short follow up email to the attendees. Ask them to reply if anything is wrong.\" Then review.",
        input: "(Use your action items from task 1.)",
        checklist: [
          "Under 150 words.",
          "Action items are easy to scan (list or table, not a paragraph).",
          "Open questions are clearly called out with a request for an owner.",
          "Asks people to flag mistakes.",
          "Nothing changed from the action list while turning it into an email."
        ]
      }
    ]
  }
];
