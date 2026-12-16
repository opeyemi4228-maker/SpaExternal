// The 12 starter posts from spec §6.6. Each links to the treatments/products it
// supports (services/products by slug) so articles convert to bookings.
import { IMG } from "../../lib/images.js";

export const BLOG_CATEGORIES = [
  { name: "Skincare Tips", slug: "skincare-tips", description: "Practical routines for healthy skin in a warm city with a long dry season." },
  { name: "Wellness", slug: "wellness", description: "Rest, recovery and the habits that keep you well." },
  { name: "Self-Care", slug: "self-care", description: "Small rituals that make a big difference between visits." },
  { name: "Treatment Guides", slug: "treatment-guides", description: "What to expect, and how to choose the right treatment." },
  { name: "Spa News", slug: "spa-news", description: "New treatments, events and offers." },
  { name: "Behind the Scenes", slug: "behind-the-scenes", description: "Meet the people who look after you." },
];

export const POSTS = [
  {
    slug: "your-first-spa-visit-what-to-expect",
    title: "Your first spa visit: what to expect",
    category: "treatment-guides",
    author: "tolu-adeyemi",
    cover: IMG.poolLounge,
    excerpt: "Nervous about your first visit? Here's exactly what happens from the moment you book to the moment you leave, so you can simply relax.",
    services: ["swedish-massage", "signature-glow-facial"],
    products: [],
    featured: true,
    body: `A first spa visit can feel like walking into someone else's routine. It shouldn't. Here is everything that happens, step by step, so the only thing left for you to do is breathe out.

## Before you arrive

When you book, you'll receive a confirmation on WhatsApp with a link to a short **health form**. It takes about three minutes and asks about allergies, medical conditions, pregnancy and any areas you'd like us to avoid. Your answers are private, only your therapist and our spa manager can see them, and they help us choose oils, pressure and techniques that are safe for you.

We'll remind you 24 hours and 2 hours before your appointment.

## Arriving

Please arrive **15 minutes early**. You'll be welcomed with a cool drink, shown to a changing area and given a robe, slippers and a locker. If you'd like to use the steam room before your treatment, tell the front desk when you book.

## What to wear

For massages and body treatments you'll undress to your comfort level, most guests keep their underwear on. You'll be covered by towels throughout and only the area being worked on is uncovered. For facials, nails and grooming, you can stay dressed.

## During the treatment

Your therapist will check your form with you, ask about pressure and any problem areas, and step out while you get comfortable. Speak up at any time, "a little lighter", "warmer please" or "can we focus on my shoulders" are exactly what we want to hear.

## Afterwards

Take your time. Drink plenty of water, avoid a heavy meal straight away and, if you can, give yourself a quiet evening. If your therapist recommends products for home, you'll find them noted on your receipt and in the shop.

> **Tip:** First visit? Use code **WELCOME10** for 10% off your first treatment.

Ready? [Book your first visit](/book) or read our [FAQ](/faq).`,
  },
  {
    slug: "deep-tissue-vs-swedish-massage",
    title: "Deep tissue vs Swedish massage: which is right for you?",
    category: "treatment-guides",
    author: "tolu-adeyemi",
    cover: IMG.oilMassage,
    excerpt: "Both are wonderful, but they do different jobs. A senior therapist explains how to choose.",
    services: ["swedish-massage", "deep-tissue-massage"],
    products: ["muscle-release-massage-oil"],
    body: `"Which massage should I book?" is the question we hear most at the front desk. Here's the honest answer.

## Swedish massage: to relax and reset

Swedish massage uses long, flowing strokes, gentle kneading and light-to-medium pressure. It warms the muscles, improves circulation and calms the nervous system.

**Choose Swedish if** you're stressed, sleeping badly, new to massage, or simply want an hour of deep rest.

## Deep tissue massage: to release and repair

Deep tissue works slowly and firmly into the deeper layers of muscle and fascia. Your therapist uses forearms, elbows and sustained pressure on knots and tight bands.

**Choose deep tissue if** you have persistent tension: the desk bound shoulders, the gym tight legs, the back that aches after a long drive across Abuja.

## Will deep tissue hurt?

It should feel *intense but good*, never sharp. A good therapist works with your breathing and checks in often. You may feel a little tender the next day, like after a workout. Drink water and keep moving gently.

## Still not sure?

Book a **Swedish massage** and ask for "medium-firm with focus on my shoulders". Many of our regulars alternate: deep tissue when they're knotted up, Swedish when they need to switch off.

[Book a Swedish massage](/treatments/swedish-massage) · [Book a deep tissue massage](/treatments/deep-tissue-massage)`,
  },
  {
    slug: "skincare-routine-for-abuja-weather",
    title: "A skincare routine for Abuja weather",
    category: "skincare-tips",
    author: "ngozi-eze",
    cover: IMG.serumHand,
    excerpt: "Heat, harmattan, dry air and hyperpigmentation, a facialist's routine built for the city we actually live in.",
    services: ["signature-glow-facial", "brightening-vitamin-c-facial"],
    products: ["daily-defence-gel-cleanser", "vitamin-c-glow-serum", "barrier-repair-moisturiser"],
    featured: true,
    body: `Most skincare advice is written for cold, dry climates. Abuja asks different questions of your skin: heat, a long dry season, a dusty harmattan that pulls moisture from your skin, and strong sun that darkens every blemish.

## Morning

1. **Gentle gel cleanser.** You've been sweating overnight; a light, low-foam cleanser clears it without stripping.
2. **Vitamin C serum.** Brightens, evens tone and boosts your sunscreen's protection.
3. **Light moisturiser.** In the rainy months a gel-cream is plenty; in harmattan, switch to a richer cream.
4. **Sunscreen, SPF 30 or higher, every day.** This is the single most effective thing you can do for dark marks. Rain or shine, indoors near windows too.

## Evening

1. **Double cleanse** if you wore sunscreen or makeup: an oil or balm first, then your gel cleanser.
2. **Treatment:** a gentle exfoliating acid two or three nights a week, or a retinoid if your skin tolerates it. Never both on the same night.
3. **Moisturiser.** Richer in harmattan; lighter in the rainy season.

## Harmattan adjustments

When the dry wind arrives, swap to a cream cleanser, add a hydrating serum, use a richer moisturiser, and don't forget your lips and hands.

## Hyperpigmentation: patience and protection

Dark marks fade in months, not days. Avoid harsh scrubs and anything that stings, irritation itself can cause more darkening. A monthly **professional facial** speeds things up safely.

[Shop the routine](/shop/c/skincare) · [Book a Brightening Facial](/treatments/brightening-vitamin-c-facial)`,
  },
  {
    slug: "benefits-of-regular-massage-for-busy-professionals",
    title: "5 benefits of regular massage for busy professionals",
    category: "wellness",
    author: "emeka-obi",
    cover: IMG.backMassage,
    excerpt: "Massage isn't a luxury when your job lives in your shoulders. Five reasons to make it a monthly habit.",
    services: ["deep-tissue-massage", "swedish-massage"],
    products: [],
    body: `Long meetings, longer commutes, and a phone that never stops. Here's why many of our busiest clients book a massage every month, and why it pays off.

## 1. Less pain from desk posture

Hours at a laptop pull the shoulders forward and lock the upper back. Regular massage keeps those muscles from hardening into permanent knots.

## 2. Better sleep

Massage lowers stress hormones and switches the body into its "rest and digest" mode. Many clients tell us they sleep better that night, and that the effect builds with regular sessions.

## 3. Lower stress, clearer thinking

An hour with no screen and no decisions is rare. Your mind gets a genuine break, and you return sharper.

## 4. Fewer headaches

Tension headaches often start in the neck and shoulders. Releasing them regularly can reduce how often they happen.

## 5. You notice problems early

A therapist who sees you every month notices when one side is tighter, or a new knot appears, long before it becomes an injury.

## Making it easy

A **membership** gives you a monthly massage at a lower price, member discounts and priority booking, so self-care stops being the first thing you cancel.

[Compare memberships](/memberships)`,
  },
  {
    slug: "bridal-glow-8-week-pre-wedding-skin-plan",
    title: "Bridal glow: your 8-week pre-wedding skin plan",
    category: "skincare-tips",
    author: "ngozi-eze",
    cover: IMG.facialCream,
    excerpt: "Glowing skin on the day is planned, not hoped for. Here's the week-by-week plan we give our brides.",
    services: ["signature-glow-facial", "brightening-vitamin-c-facial"],
    products: ["vitamin-c-glow-serum"],
    packages: ["bridal-glow-day"],
    body: `The best wedding skin is calm, hydrated and even, and that takes about two months to build. Here's the plan we use with our brides.

## Weeks 8 to 7: assess and start

Book a **skin consultation and facial**. We'll look at texture, congestion and dark marks and set your home routine. Start daily sunscreen now if you haven't already.

## Weeks 6 to 4: treat

Facials every two weeks. This is the time for brightening treatments and gentle exfoliation, anything stronger needs recovery time you won't have later. Drink water, sleep, and keep your routine boringly consistent.

## Weeks 3 to 2: refine

One more facial, then **no new products**. Book a body scrub and wrap for smooth skin in your dress, and a trial of your nails.

## The final week

- A **hydrating facial 3 to 5 days before**, never the day before.
- Manicure and pedicure 1 to 2 days before.
- A relaxing massage to calm the nerves.

## The day before

Rest. Gentle cleanser, hydrating mask, moisturiser, early night.

Our **Bridal Glow Day** brings the final-week treatments together, and we host bridal parties too.

[See the Bridal Glow Day](/packages#bridal-glow-day) · [Enquire about a bridal party](/packages/enquire?type=BRIDAL)`,
  },
  {
    slug: "how-to-choose-the-right-facial",
    title: "How to choose the right facial for your skin type",
    category: "treatment-guides",
    author: "ngozi-eze",
    cover: IMG.facialTools,
    excerpt: "Oily, dry, sensitive or uneven? A quick guide to matching the facial to the skin.",
    services: ["signature-glow-facial", "deep-cleanse-facial", "brightening-vitamin-c-facial", "hydrating-calm-facial"],
    products: [],
    body: `Every facial on our menu cleanses, exfoliates, treats and hydrates. The difference is *what we treat*. Here's how to choose.

## Oily or congested skin → Deep Cleanse Facial

Steam, careful extractions, a clarifying mask and a lightweight finish. Ideal if you get blackheads, breakouts or a shiny T-zone.

## Dull or uneven skin → Brightening Vitamin C Facial

Enzyme exfoliation and vitamin C to lift dullness and soften dark marks over a course of treatments.

## Dry, tight or sensitive skin → Hydrating Calm Facial

No extractions, no strong acids. Soothing masks, gentle massage and deep hydration, perfect in harmattan.

## Not sure? → Signature Glow Facial

Our most popular treatment is fully customised on the day after your therapist looks at your skin.

## Before you book

Tell us if you use retinoids, have had a recent peel or are pregnant, it changes what we can use. Avoid waxing or threading on the face for 48 hours before.

[Browse all facials](/treatments?category=facials)`,
  },
  {
    slug: "self-care-at-home-between-spa-visits",
    title: "Self-care at home between spa visits",
    category: "self-care",
    author: "amaka-nwosu",
    cover: IMG.candle,
    excerpt: "Seven small rituals that stretch the calm of a spa day across the whole month.",
    services: [],
    products: ["lavender-calm-pillow-mist", "eucalyptus-breathe-essential-oil", "sandalwood-and-oud-candle"],
    body: `The feeling you leave the spa with doesn't have to fade by Monday. These rituals take minutes.

## 1. A phone-free first ten minutes

Before you check messages, drink a glass of water and stretch.

## 2. Scent your evening

Light a candle or mist your pillow with lavender, the same scent every night teaches your body it's time to wind down.

## 3. A five-minute shoulder release

Roll your shoulders, then press your fingertips into the muscle between neck and shoulder, breathing slowly.

## 4. A proper bath or steam shower

Add a few drops of eucalyptus oil to the shower floor and breathe in the steam.

## 5. Feet up

Lie with your legs up the wall for five minutes after a long day on your feet.

## 6. A weekly mask

Fifteen minutes, once a week. Put your phone in another room.

## 7. Book the next one

The best self-care habit is the one in the calendar.

[Shop home rituals](/shop/c/aromatherapy)`,
  },
  {
    slug: "mens-grooming-skincare-isnt-only-for-women",
    title: "Men's grooming: why skincare isn't only for women",
    category: "skincare-tips",
    author: "ibrahim-musa",
    cover: IMG.shave,
    excerpt: "Razor bumps, oil and sun damage don't care about gender. A simple routine, and the treatments that help.",
    services: ["mens-express-facial", "hot-towel-shave-and-beard-sculpt"],
    products: ["daily-defence-gel-cleanser"],
    body: `Men's skin is generally oilier and thicker, and shaving adds its own problems: razor bumps, ingrown hairs and dark marks along the beard line. The fix isn't complicated.

## The three-step routine

1. **Cleanse** morning and night with a gentle gel cleanser.
2. **Moisturise** with something light, yes, even oily skin needs it.
3. **Sunscreen** every morning.

## Shaving without bumps

- Shave after a warm shower, when hair is soft.
- Use a sharp, single or twin blade, and shave with the grain.
- Never dry shave.
- If bumps persist, try a gentle exfoliating toner a few nights a week, or let the beard grow and keep it sculpted.

## Treatments that help

A **Men's Express Facial** deep-cleans, unclogs and calms skin in 45 minutes. Our **Hot Towel Shave & Beard Sculpt** is the closest shave you'll get without irritation.

[Explore men's grooming](/treatments?category=mens-grooming)`,
  },
  {
    slug: "pregnancy-massage-safety-and-benefits",
    title: "Pregnancy massage: safety and benefits",
    category: "wellness",
    author: "amaka-nwosu",
    cover: IMG.massageBW,
    excerpt: "When it's safe, what to expect and how it helps, from a therapist trained in prenatal massage.",
    services: ["prenatal-massage"],
    products: [],
    body: `Pregnancy changes everything about how your body carries weight. Massage, done properly, can ease a lot of it.

## Is it safe?

For most healthy pregnancies, yes, **after the first trimester (12 weeks)** and with a therapist trained in prenatal massage. Always tell us you're pregnant when you book, and check with your doctor or midwife if your pregnancy is high-risk.

## What's different

- You'll lie on your side, supported by pillows, never flat on your stomach.
- We use unscented or pregnancy-safe oils only.
- Pressure is moderate and avoids certain points on the ankles and wrists.
- Your therapist will check in more often.

## Benefits

Relief for lower back and hip pain, reduced swelling in the legs and feet, better sleep, and a quiet hour that's entirely yours.

## When to avoid

If you have bleeding, high blood pressure, pre-eclampsia, or a history of clots, please speak to your doctor first.

[Book a prenatal massage](/treatments/prenatal-massage)`,
  },
  {
    slug: "spa-gift-guide-for-every-budget",
    title: "Gift guide: spa gifts for every budget",
    category: "spa-news",
    author: "funmi-bakare",
    cover: IMG.bottleTowel,
    excerpt: "Birthdays, anniversaries, Mother's Day or 'just because', thoughtful gifts from ₦15,000.",
    services: [],
    products: ["sandalwood-and-oud-candle", "the-calm-ritual-gift-set", "lavender-calm-pillow-mist"],
    featured: true,
    body: `A spa gift says "you deserve to rest", which might be the nicest thing you can say to someone.

## Under ₦25,000

- **Lavender Calm Pillow Mist**, sleep in a bottle.
- **Sandalwood & Oud Candle**, warm, grown-up, and burns for 45 hours.

## ₦25,000, ₦60,000

- **A ₦50,000 digital gift card**, they choose the treatment. Delivered on WhatsApp or email on the date you pick, with your message.
- **The Calm Ritual Gift Set**, candle, pillow mist and bath salts in a keepsake box.

## ₦60,000 and above

- **Couples Retreat**, side-by-side massages in our couples suite. The anniversary gift that always lands.
- **A membership**, a monthly treatment for three months.

## For a team

Corporate vouchers and wellness days are available with one invoice. [Talk to us about corporate gifting](/packages/enquire?type=CORPORATE).

[Send a gift card](/gift-cards) · [Shop gift sets](/shop/c/gift-sets)`,
  },
  {
    slug: "meet-our-therapists",
    title: "Meet our therapists",
    category: "behind-the-scenes",
    author: "tolu-adeyemi",
    cover: IMG.handMassage,
    excerpt: "The hands behind the treatments: who they are, what they love, and what to book with them.",
    services: [],
    products: [],
    body: `Great treatments come from great therapists. Here's a little about the team who will look after you.

## Tolu, Senior Massage Therapist

Ten years in massage, trained in deep tissue and sports therapy. Tolu is who we send the most stubborn shoulders to.

## Ngozi, Lead Facialist

Ngozi specialises in hyperpigmentation and sensitive skin. If you're unsure which facial to book, ask for her.

## Emeka, Massage & Recovery

Former athlete turned therapist. Firm, precise and very good with sports recovery and back pain.

## Amaka, Body & Prenatal Specialist

Certified in prenatal massage and body treatments. Calm, gentle and meticulous.

## Funmi, Nail Artist

Funmi's gel manicures last and her pedicures are legendary.

## Ibrahim, Men's Grooming

Hot towel shaves, beard sculpting and men's facials, with a barber's eye for detail.

You can choose your therapist when you book online, or choose "no preference" and we'll match you with the right person.

[Meet the team](/about/team) · [Book now](/book)`,
  },
  {
    slug: "corporate-wellness-reducing-stress-at-work",
    title: "Corporate wellness: reducing stress at work",
    category: "wellness",
    author: "emeka-obi",
    cover: IMG.yoga,
    excerpt: "Burnout is expensive. How Abuja teams are using wellness days, vouchers and credits to look after their people.",
    services: [],
    products: [],
    body: `Stress shows up at work as sick days, mistakes and people quietly leaving. Wellness programmes don't have to be elaborate to make a difference.

## What works

- **Wellness days.** Bring your team for chair massages, express facials and grooming, at the spa or at your office.
- **Staff wellness credits.** Give each employee a monthly or quarterly credit to book on their own schedule.
- **Thank-you vouchers.** For milestones, targets and the end of a tough quarter.

## Why it works

It's personal, it's restorative, and it signals that rest is valued, not just tolerated.

## How we make it simple

One account, agreed rates, a single monthly invoice and a report of usage. Your HR team stays in control; your people get to choose their time.

[Enquire about corporate wellness](/packages/enquire?type=CORPORATE)`,
  },
];
