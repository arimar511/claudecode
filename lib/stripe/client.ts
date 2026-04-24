import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia',
})

export const PLANS = {
  personal: {
    name: 'Personal',
    price: 19,
    priceId: process.env.STRIPE_PERSONAL_PRICE_ID!,
    features: [
      'Full dashboard access',
      '10 AI workflow tools',
      'Master AI assistant',
      '500 AI requests/month',
    ],
  },
  pro: {
    name: 'Pro',
    price: 35,
    priceId: process.env.STRIPE_PRO_PRICE_ID!,
    features: [
      'Everything in Personal',
      'Gmail & Calendar integrations',
      'Unlimited AI requests',
      'Priority support',
      'Advanced history & exports',
    ],
  },
  teams: {
    name: 'Teams',
    price: 45,
    priceId: process.env.STRIPE_TEAMS_PRICE_ID!,
    features: [
      'Everything in Pro',
      'Shared workspace & context',
      'Admin panel & usage analytics',
      'Custom brand voice & SOPs',
      'Member management',
      'Team onboarding',
    ],
  },
} as const
