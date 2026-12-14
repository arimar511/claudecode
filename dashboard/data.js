/*
 * SAMPLE DATA: edit this file to change the automation library and the demo clients.
 * Everything here is fictional. Nothing connects to real accounts.
 *
 * RECIPES: the automation library. Each recipe becomes a one click button
 *   on a client's dashboard once you switch it on for them.
 *   id, name, blurb, color, icon (key in ICONS in app.js), minutes (time saved per run),
 *   inputLabel, demoInput, demoOutput  (prewritten, shown as a SIMULATED result)
 *
 * CLIENTS: id, name, business, neighborhood, color,
 *   enabled: recipe ids switched on at start
 *   overrides: { recipeId: { demoInput, demoOutput } } client specific sample text
 *   meetings: weekly meeting log  { daysAgo, struggle, hoursPerWeek, recipeId or "" }
 *   seedRuns: past runs so the dashboard isn't empty  { recipeId, daysAgo }
 *
 * After editing, reload. Saved changes in the browser win over this file;
 * use "Reset client" in the Operator view to reload a sample client from here.
 */
window.RECIPES = [
  {
    id: "sms-waitlist", name: "Text to join waitlist", color: "#3ddc97", icon: "chat", minutes: 90, opensWaitlist: true,
    blurb: "Guests text your number to get in line. An AI host adds them, quotes the wait, handles changes and texts them when a table opens.",
    inputLabel: "", demoInput: "", demoOutput: ""
  },
  {
    id: "staff-update", name: "Send weekly staff update", color: "#ff6b5b", icon: "megaphone", minutes: 45,
    blurb: "Turns the week's scribbled notes into a clean update for the team chat.",
    inputLabel: "This week's notes",
    demoInput: "new hire starts mon\nclosing early fri 9pm private event\nwalk in repair tues 10am\nshout out to the weekend crew",
    demoOutput: "WEEKLY UPDATE\n\nSchedule\n• Closing early Friday at 9pm for a private event.\n• New team member starts Monday. Say hi!\n\nHeads up\n• Walk in repair Tuesday at 10am. Keep the area clear.\n\nShout outs\n• Huge thanks to the weekend crew."
  },
  {
    id: "review-replies", name: "Reply to new reviews", color: "#ffc145", icon: "star", minutes: 30,
    blurb: "Drafts a reply to every new review in your voice, ready to approve.",
    inputLabel: "New reviews",
    demoInput: "★★★★★ \"Best spot on the block, fast and friendly.\"\n★★☆☆☆ \"Waited 25 min on a Tuesday.\"",
    demoOutput: "Reply to 5 stars\nThank you so much! We love being your spot on the block. See you soon.\n\nReply to 2 stars\nSorry about the wait on Tuesday, that's not the experience we want. We've added a person at the counter on weekday lunches. Hope you'll give us another shot."
  },
  {
    id: "price-update", name: "Update prices everywhere", color: "#3ddc97", icon: "tag", minutes: 40,
    blurb: "One change, rewritten for your website, Google listing, and booking app.",
    inputLabel: "What changed",
    demoInput: "Service A now $40 (was $35)\nNew: Service B $25",
    demoOutput: "Website menu\nService A, $40\nService B (new), $25\n\nGoogle listing update\nUpdated pricing: Service A $40. New: Service B $25.\n\nBooking app (150 char max)\nService A, $40. New: Service B, $25."
  },
  {
    id: "invoice-chase", name: "Chase unpaid invoices", color: "#4cc9f0", icon: "receipt", minutes: 35,
    blurb: "Polite reminders for every overdue invoice, firmer for repeat late payers.",
    inputLabel: "Overdue invoices",
    demoInput: "Client X  #1042  $1,200  14 days late\nClient Y  #1039  $450  32 days late (2nd reminder)",
    demoOutput: "To Client X (#1042, $1,200)\nHi! Quick reminder that invoice #1042 was due two weeks ago. Let us know if you need it resent.\n\nTo Client Y (#1039, $450)\nHi, following up again on invoice #1039, now 32 days past due. Could you confirm a payment date this week?"
  },
  {
    id: "meeting-actions", name: "Meeting notes to action items", color: "#b388ff", icon: "check", minutes: 25,
    blurb: "Who does what by when, from messy notes, in a table you can paste anywhere.",
    inputLabel: "Meeting notes",
    demoInput: "Sam to send proposal by Fri\nJen pulling last year's numbers\nbudget tbd",
    demoOutput: "Owner | Action | Due\nSam | Send proposal | Friday\nJen | Pull last year's numbers | Not set\n\nOpen questions\n• Budget not decided. Who owns it?"
  },
  {
    id: "reminders", name: "Send tomorrow's reminders", color: "#ff5fa2", icon: "bell", minutes: 30,
    blurb: "Reminder texts for every appointment tomorrow, with a confirm or reschedule line.",
    inputLabel: "Tomorrow's bookings",
    demoInput: "10:00 Customer A, Service A\n13:30 Customer B, Service B",
    demoOutput: "To Customer A\nHi! Reminder: Service A tomorrow at 10:00. Reply C to confirm or R to reschedule.\n\nTo Customer B\nHi! Reminder: Service B tomorrow at 1:30pm. Reply C to confirm or R to reschedule."
  },
  {
    id: "supply-order", name: "Build this week's supply order", color: "#ff9f43", icon: "box", minutes: 40,
    blurb: "Counts in, order out: what to buy, how much, grouped by supplier.",
    inputLabel: "Stock count",
    demoInput: "item A: 4 left (use ~10/wk)\nitem B: 20 left (use ~8/wk)\nitem C: 1 left (use ~3/wk)",
    demoOutput: "ORDER THIS WEEK\n• Item A: order 8 (covers next week plus buffer)\n• Item C: order 4\n\nSkip\n• Item B: 20 on hand covers about 2.5 weeks"
  },
  {
    id: "social-posts", name: "Draft this week's posts", color: "#2ee6d6", icon: "spark", minutes: 50,
    blurb: "Three ready to post captions from whatever's happening this week.",
    inputLabel: "What's happening",
    demoInput: "new seasonal special\nopen late saturday\nteam member birthday",
    demoOutput: "Post 1\nNew this week: our seasonal special is here, and it won't last. Come try it.\n\nPost 2\nOpen late this Saturday. Come by after dinner.\n\nPost 3\nHappy birthday to one of our own! Stop in and say hi."
  }
];

window.CLIENTS = [
  {
    id: "rosas-taqueria", name: "Rosa's Taqueria", business: "Restaurant, 14 staff", neighborhood: "East Village", color: "#ff6b5b",
    enabled: ["sms-waitlist", "staff-update", "review-replies", "supply-order"],
    overrides: {
      "staff-update": {
        demoInput: "carlos out thurs+fri, Luis covering grill??\nnew tortilla supplier, delivery sat not fri\nbus tubs by back door again (fire exit)\nDani got 2 great yelp mentions\nstaff meal moved to 3:30",
        demoOutput: "WEEKLY UPDATE: Rosa's Taqueria\n\nSchedule\n• Carlos is out Thursday and Friday. Luis covering grill (to be confirmed).\n• Staff meal is now at 3:30.\n\nSupplies\n• New tortilla supplier. Delivery moves to Saturday.\n\nReminders\n• No bus tubs by the back door. It blocks the fire exit.\n\nShout outs\n• Dani was named in two great Yelp reviews!\n\nNeeds an answer\n• Has Luis confirmed Thursday and Friday?"
      },
      "supply-order": {
        demoInput: "tortillas: 6 cases (use ~9/wk)\nlimes: 2 cases (use ~4/wk)\navocados: 1 case (use ~5/wk)\nonions: 8 bags (use ~4/wk)",
        demoOutput: "ORDER THIS WEEK\nTortilla supplier\n• Tortillas: 5 cases\n\nProduce\n• Avocados: 6 cases\n• Limes: 4 cases\n\nSkip\n• Onions: 8 bags covers 2 weeks"
      }
    },
    meetings: [
      { daysAgo: 13, struggle: "Manager spends Sunday night writing the staff update from scattered notes.", hoursPerWeek: 1.5, recipeId: "staff-update" },
      { daysAgo: 6, struggle: "Supply order is done from memory and they keep running out of avocados.", hoursPerWeek: 1, recipeId: "supply-order" }
    ],
    seedRuns: [
      { recipeId: "staff-update", daysAgo: 7 }, { recipeId: "review-replies", daysAgo: 5 },
      { recipeId: "supply-order", daysAgo: 4 }, { recipeId: "review-replies", daysAgo: 2 }
    ]
  },
  {
    id: "sharp-line-barbershop", name: "Sharp Line Barbershop", business: "Barbershop, 4 chairs", neighborhood: "Harlem", color: "#ffc145",
    enabled: ["sms-waitlist", "reminders", "price-update"],
    overrides: {
      "reminders": {
        demoInput: "9:30 Marcus T, Fade\n11:00 Andre P, Cut and Beard\n2:15 Kids cut (Jaylen, mom Tasha)",
        demoOutput: "To Marcus T\nYo Marcus! Fade tomorrow at 9:30 with us. Reply C to confirm or R to reschedule.\n\nTo Andre P\nHey Andre, Cut and Beard tomorrow at 11:00. Reply C to confirm or R to reschedule.\n\nTo Tasha\nHi Tasha! Jaylen's cut is tomorrow at 2:15. Reply C to confirm or R to reschedule."
      },
      "price-update": {
        demoInput: "Fade now $38 (was $35)\nSkin fade add on stays +$5\nNew: Hot towel shave $30",
        demoOutput: "Wall menu\nFade, $38 (about 40 min). Skin fade +$5.\nHot towel shave (new), $30\n\nGoogle listing\nUpdated prices: Fade $38. New: Hot towel shave $30.\n\nBooking app (150 char max)\nFade, $38. Clippers blended short to long. Skin fade +$5."
      }
    },
    meetings: [
      { daysAgo: 10, struggle: "No shows on Saturdays. Owner texts every client by hand the night before.", hoursPerWeek: 2, recipeId: "reminders" },
      { daysAgo: 3, struggle: "Raised prices but the wall, Google, and booking app all say different things.", hoursPerWeek: 0.5, recipeId: "price-update" },
      { daysAgo: 3, struggle: "Saturday walk in line gets chaotic; people leave before they're seen.", hoursPerWeek: 2, recipeId: "sms-waitlist" },
      { daysAgo: 1, struggle: "Owner wants a monthly loyalty text but never gets to it.", hoursPerWeek: 1, recipeId: "" }
    ],
    seedRuns: [
      { recipeId: "reminders", daysAgo: 6 }, { recipeId: "reminders", daysAgo: 5 },
      { recipeId: "reminders", daysAgo: 1 }
    ]
  },
  {
    id: "beacon-marketing", name: "Beacon Marketing", business: "Agency, 9 people", neighborhood: "Flatiron", color: "#4cc9f0",
    enabled: ["meeting-actions", "invoice-chase", "social-posts"],
    overrides: {
      "meeting-actions": {
        demoInput: "Weekly status: Priya, Marcus, Jen, Omar\nGreenpoint Gym ads CTR low, Omar test new headline by Wed\nHarbor Bakery concept #2 approved, Marcus final files\nneed video freelancer, Priya asking around\nLotus Spa invoice overdue?? who's chasing",
        demoOutput: "Owner | Action | Due\nOmar | Test new headline for Greenpoint Gym | Wednesday\nMarcus | Final files for Harbor Bakery | Not set\nPriya | Find a video freelancer | Not set\n\nDecisions\n• Harbor Bakery: concept #2 approved.\n\nOpen questions\n• Lotus Spa invoice overdue. Who's chasing it?"
      },
      "invoice-chase": {
        demoInput: "Lotus Spa  #2207  $3,400  21 days late\nGreenpoint Gym  #2211  $1,850  9 days late",
        demoOutput: "To Lotus Spa (#2207, $3,400)\nHi! Following up on invoice #2207, now three weeks past due. Can you confirm when payment is going out?\n\nTo Greenpoint Gym (#2211, $1,850)\nHi! Friendly reminder that invoice #2211 was due last week. Happy to resend if helpful."
      }
    },
    meetings: [
      { daysAgo: 14, struggle: "Action items get lost after Monday status. Nobody owns the follow up.", hoursPerWeek: 2, recipeId: "meeting-actions" },
      { daysAgo: 7, struggle: "$5k+ in invoices overdue; chasing is awkward so nobody does it.", hoursPerWeek: 1, recipeId: "invoice-chase" }
    ],
    seedRuns: [
      { recipeId: "meeting-actions", daysAgo: 13 }, { recipeId: "meeting-actions", daysAgo: 6 },
      { recipeId: "invoice-chase", daysAgo: 6 }, { recipeId: "social-posts", daysAgo: 3 },
      { recipeId: "meeting-actions", daysAgo: 0 }
    ]
  }
];

// Sample guests already waiting when a client's live waitlist first opens (fictional numbers).
window.WAITLIST_SEED = [
  { name: "Maya", size: 2, phone: "(212) 555-0142", minutesAgo: 26, notes: "", firstText: "hi! 2 people, Maya" },
  { name: "Jordan", size: 5, phone: "(212) 555-0177", minutesAgo: 17, notes: "stroller", firstText: "Party of 5 please, we have a stroller. Jordan" },
  { name: "Li", size: 3, phone: "(212) 555-0163", minutesAgo: 6, notes: "", firstText: "3 for Li" }
];
