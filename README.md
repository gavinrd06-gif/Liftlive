# LiftLive — Dr. Tonymon's Chiropractic Coaching App

Mobile app for **Dr. Matthew Tonymon, DC** — Bentonville, AR. Online booking, AI health coaching, and subscription membership for independent chiropractic practice.

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Expo SDK 51 + Expo Router (file-based tabs) |
| Styling | React Native StyleSheet + NativeWind (Tailwind) |
| AI Coach | Anthropic SDK (`claude-sonnet-4-5`) with streaming |
| Payments | Stripe React Native + Supabase Edge Functions |
| Backend | Supabase (Auth, Postgres, Edge Functions) |
| Fonts | Fraunces (serif) + Figtree (sans) via Google Fonts |

## Screens

| Tab | Description |
|---|---|
| **Home** | Hero card, services carousel, next appointment, stats |
| **Coach** | Live streaming AI chat with quick-reply chips |
| **Book** | 4-step flow: service → date/time → info → confirm |
| **Plans** | Monthly/annual toggle, 3 Stripe subscription tiers |
| **Profile** | Account settings, Dr. info, sign out |

## Pricing Plans

| Plan | Monthly | Annual | Appointments | AI Coaching |
|---|---|---|---|---|
| Essential | $100/mo | $80/mo | 2/month | ✗ |
| Standard | $175/mo | $140/mo | 4/month | ✗ |
| Premium | $250/mo | $200/mo | Unlimited | ✓ |

---

## Local Setup

### 1. Clone & install

```bash
git clone <repo-url>
cd liftlive
npm install
```

### 2. Environment variables

```bash
cp .env.example .env.local
```

Fill in all values in `.env.local`:

- **Supabase**: Project URL + anon key from your Supabase dashboard
- **Anthropic**: API key from [console.anthropic.com](https://console.anthropic.com)
- **Stripe**: Publishable key + Price IDs from your Stripe dashboard

### 3. Supabase setup

1. Create a new Supabase project at [supabase.com](https://supabase.com)
2. Open **SQL Editor** in the dashboard
3. Paste and run the contents of `supabase/schema.sql`
4. Enable **Email Auth** under Authentication → Providers

### 4. Stripe setup

1. Create a Stripe account at [stripe.com](https://stripe.com)
2. Create 6 Products/Prices matching the plan tiers (see pricing table above)
3. Copy each Price ID into `.env.local`
4. Deploy the Edge Functions (see below) with your Stripe secret key

### 5. Supabase Edge Functions (Stripe backend)

The app calls these three Supabase Edge Functions for Stripe:

| Function | Purpose |
|---|---|
| `create-checkout` | Creates a Stripe Checkout Session and returns the URL |
| `get-subscription` | Returns the user's current subscription status |
| `customer-portal` | Opens the Stripe Customer Portal for plan management |

Deploy with the Supabase CLI:

```bash
npx supabase functions deploy create-checkout
npx supabase functions deploy get-subscription
npx supabase functions deploy customer-portal
```

Add secrets:
```bash
npx supabase secrets set STRIPE_SECRET_KEY=sk_live_...
npx supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
```

### 6. Run the app

```bash
# iOS Simulator
npm run ios

# Android Emulator
npm run android

# Expo Go (scan QR)
npm start
```

---

## Project Structure

```
liftlive/
├── app/
│   ├── _layout.tsx          # Root layout (fonts, Stripe, Gesture)
│   └── (tabs)/
│       ├── _layout.tsx      # Tab bar navigator
│       ├── index.tsx        # Home screen
│       ├── coach.tsx        # AI Coach chat
│       ├── book.tsx         # 4-step booking flow
│       ├── plans.tsx        # Membership plans
│       └── profile.tsx      # User profile & settings
├── constants/
│   ├── theme.ts             # Colors, fonts, spacing, radius
│   ├── services.ts          # Service definitions + time slots
│   └── plans.ts             # Membership plan definitions
├── lib/
│   ├── supabase.ts          # Supabase client + data helpers
│   ├── anthropic.ts         # AI coach streaming + system prompt
│   └── stripe.ts            # Stripe checkout + portal helpers
├── types/
│   └── index.ts             # Shared TypeScript types
├── supabase/
│   └── schema.sql           # Database schema (run in SQL Editor)
├── global.css               # NativeWind Tailwind directives
├── tailwind.config.js       # Tailwind / NativeWind config
├── babel.config.js          # Expo + NativeWind babel preset
├── metro.config.js          # Metro + NativeWind bundler config
├── app.json                 # Expo app config
└── .env.example             # Environment variable template
```

## Design System

- **Background**: `#0C0B0A` (warm dark)
- **Surface**: `#1A1917`
- **Accent**: `#D4622A` (Dr. Tonymon orange)
- **Heading font**: Fraunces (serif) — display + hero text
- **Body font**: Figtree (sans-serif) — UI, labels, body

## AI Coach Notes

The AI coach uses `claude-sonnet-4-5` with a system prompt scoped to Dr. Tonymon's practice. It streams responses token-by-token for a live feel, with a typing indicator shown while connecting.

**Security note**: For production, proxy API calls through a Supabase Edge Function (`/functions/ai-coach`) to keep the Anthropic API key off the client bundle. The current setup (direct SDK call) is fine for development.

## Deep Linking

The app uses the `liftlive://` URL scheme for Stripe redirects:

- `liftlive://plans?session=success` — after successful checkout
- `liftlive://plans?session=cancelled` — after cancelled checkout
- `liftlive://profile` — after customer portal return
