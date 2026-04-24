# Axis — Personal AI Command Center

A full-stack AI productivity web app built with Next.js 14, Supabase, Claude API, and Stripe. Features LinkedIn onboarding, 8 AI workflow tools, a persistent master assistant, and a Teams B2B tier with shared workspace context.

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Tailwind CSS (dark glassmorphism theme)
- **Auth + DB**: Supabase (LinkedIn OAuth, Postgres, RLS)
- **AI**: Anthropic Claude API (claude-sonnet-4-20250514)
- **Payments**: Stripe (subscriptions + webhooks)
- **Email**: Resend

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in all values in `.env.local`.

### 3. Supabase setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Run the migration in the SQL editor: `supabase/migrations/001_initial_schema.sql`
3. Enable LinkedIn OAuth in **Authentication → Providers → LinkedIn (OIDC)**
4. Set the redirect URL: `https://yourapp.com/auth/callback`

### 4. Stripe setup

1. Create products in the Stripe dashboard:
   - **Personal**: $19/month
   - **Pro**: $35/month  
   - **Teams**: $45/user/month
2. Copy the Price IDs to your `.env.local`
3. Set up webhook endpoint: `https://yourapp.com/api/stripe/webhook`
   - Events to listen for: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`

### 5. Run development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Features

### Onboarding
- LinkedIn OAuth sign-in (pulls name, title, industry, skills, summary)
- Manual form fallback with multi-select responsibilities and time drains
- AI generates personalized welcome, tool recommendations, and profile summary

### Dashboard
- Personalized home with greeting, tool grid, activity feed, and stats
- Clean dark sidebar: Home, My Tools, Assistant, Integrations, Settings, Admin
- Master AI chat bar pinned to bottom — accessible from every page

### AI Tools (8 total)
| Tool | Description |
|------|-------------|
| Email Drafter | Context-driven professional email writer |
| Meeting Prep Brief | Full prep brief from meeting title + attendees |
| Follow-Up Generator | Converts conversations into follow-up messages |
| Proposal Writer | Full proposal from client + scope + budget |
| Weekly Planner | AI-prioritized week from goals and tasks |
| Research Summarizer | Executive summary from any pasted content |
| Content Drafter | LinkedIn posts, cold outreach, announcements |
| Decision Helper | Structured decision analysis with recommendation |

All tools: guided fields (no raw prompt box), streaming output, copy & save.

### Plans
- **Personal** — $19/month: Dashboard + all tools
- **Pro** — $35/month: + Gmail/Calendar integrations
- **Teams** — $45/user/month: + shared workspace, admin panel, brand voice injection
- **Enterprise** — Contact us

### Teams Workspace
- Admin panel: set company context + brand voice → injected into all team members' AI
- Member management + email invites
- Usage analytics per tool

## File Structure

```
/app
  /api/chat              → Master assistant streaming endpoint
  /api/tools/[tool]      → Individual tool Claude API endpoints
  /api/tools/save        → Save tool outputs to history
  /api/linkedin          → AI profile generation from LinkedIn data
  /api/stripe/checkout   → Stripe checkout session creation
  /api/stripe/webhook    → Stripe event handling
  /api/stripe/teams-demo → Teams demo request via email
  /api/workspace/invite  → Team member email invites
  /(auth)/login          → LinkedIn + Google OAuth
  /(auth)/onboarding     → Multi-step onboarding flow
  /(dashboard)/home      → Personalized dashboard home
  /(dashboard)/tools     → Tool library
  /(dashboard)/tools/[tool] → Individual tool pages
  /(dashboard)/assistant → Full-page chat interface
  /(dashboard)/integrations → Integration management
  /(dashboard)/settings  → Profile, billing, AI preferences
  /(dashboard)/admin     → Teams admin panel
/components
  /ui          → Button, Card, Input, Modal, Badge, LoadingSpinner
  /tools       → 8 tool form components + ToolOutput
  /dashboard   → Sidebar, MasterChatBar, ToolCard, RecentActivity
/lib
  /supabase    → Client, server, and query helpers
  /claude      → API wrapper + dynamic system prompt builder
  /stripe      → Client + checkout helpers
  /linkedin    → Profile parser
  /tools       → Tool definitions (name, description, icon, category)
/supabase/migrations → Database schema SQL
```
