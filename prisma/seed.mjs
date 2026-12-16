/**
 * Seed: a complete, realistic spa to develop and demo against.
 *
 *   npm run db:seed            (wipes and reloads — refuses in production without --force)
 *
 * Prices, rules and copy are starting points for the owner to confirm (spec §21).
 */
import "dotenv/config";
import { config as loadEnv } from "dotenv";
import { randomBytes, scryptSync } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, Prisma } from "../lib/generated/prisma/index.js";
import { IMG } from "../lib/images.js";
import { BLOG_CATEGORIES, POSTS } from "./content/blog.mjs";
import { PAGES, FAQS } from "./content/pages.mjs";

loadEnv({ path: ".env.local", override: true, quiet: true });

if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error("Refusing to wipe a production database. Pass --force if you really mean it.");
  process.exit(1);
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const hashPassword = (pw) => {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${scryptSync(pw, salt, 64).toString("base64")}`;
};
const slugify = (s) => s.toLowerCase().replace(/['’]/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const lagos = (dateKey, hhmm) => new Date(`${dateKey}T${hhmm}:00+01:00`);
const dateKey = (d) => new Date(d.getTime() + 3600000).toISOString().slice(0, 10);

/**
 * Empties this schema's tables only. The database is shared with the Internal
 * ops platform, whose own tables (entities, meta, sessions…) must never be touched.
 */
async function wipe() {
  const ours = new Set(Object.values(Prisma.ModelName));
  const tables = (await db.$queryRaw`SELECT tablename FROM pg_tables WHERE schemaname = 'public'`).map((t) => t.tablename).filter((t) => ours.has(t) || (t.startsWith("_") && t !== "_prisma_migrations")); // _X = Prisma's implicit many-to-many tables
  if (tables.length) await db.$executeRawUnsafe(`TRUNCATE ${tables.map((t) => `"${t}"`).join(", ")} RESTRICT`);
}

async function main() {
  console.log("Seeding Rejuvenating Spa…");
  await wipe();

  // ── Settings ──
  await db.setting.createMany({
    data: [
      { key: "site", value: { name: "Rejuvenating Spa", tagline: "Rest, restore, rejuvenate.", instagram: "https://instagram.com/rejuvenatingspa", facebook: "https://facebook.com/rejuvenatingspa", tiktok: "https://tiktok.com/@rejuvenatingspa", googleReviewsUrl: "https://g.page/r/rejuvenatingspa/review", rating: 4.9, reviewCount: 412 } },
      // Who receives staff alerts. Empty = printed to the server console.
      { key: "alerts", value: { default: {}, bookings: {}, orders: {}, inventory: {} } },
    ],
  });

  // ── Branch ──
  const hours = [
    { day: 1, open: "09:00", close: "20:00" },
    { day: 2, open: "09:00", close: "20:00" },
    { day: 3, open: "09:00", close: "20:00" },
    { day: 4, open: "09:00", close: "20:00" },
    { day: 5, open: "09:00", close: "21:00" },
    { day: 6, open: "09:00", close: "21:00" },
    { day: 0, open: "11:00", close: "18:00" },
  ];
  const branch = await db.branch.create({
    data: {
      // Placeholder until the real Abuja address is confirmed.
      name: "Rejuvenating Spa, Abuja",
      slug: "abuja",
      address: "Wuse 2",
      city: "Abuja",
      phone: "+2349012345678",
      whatsapp: "+2349012345678",
      email: "hello@rejuvenatingspa.ng",
      latitude: 9.0765,
      longitude: 7.4686,
      hours,
    },
  });

  // ── Rooms & equipment ──
  const roomDefs = [
    ["Serenity", ["TREATMENT"], 1],
    ["Harmony", ["TREATMENT", "FACIAL"], 1],
    ["Glow Studio", ["FACIAL", "TREATMENT"], 1],
    ["Couples Suite", ["TREATMENT", "COUPLES"], 2],
    ["Nail Lounge 1", ["NAILS"], 1],
    ["Nail Lounge 2", ["NAILS"], 1],
    ["Grooming Room", ["GROOMING", "WAXING"], 1],
    ["Waxing Suite", ["WAXING", "FACIAL"], 1],
  ];
  for (const [i, [name, types, capacity]] of roomDefs.entries()) {
    await db.room.create({ data: { branchId: branch.id, name, types, capacity, sort: i } });
  }
  await db.equipment.createMany({
    data: [
      { branchId: branch.id, name: "Stone heater A", type: "STONE_HEATER" },
      { branchId: branch.id, name: "Stone heater B", type: "STONE_HEATER" },
    ],
  });

  // ── Staff ──
  const team = [
    { firstName: "Tolu", lastName: "Adeyemi", gender: "F", level: "SENIOR", title: "Senior Massage Therapist", skills: ["MASSAGE", "HOT_STONE", "SPORTS"], specialties: ["Deep tissue", "Hot stones", "Sports therapy"], languages: ["English", "Yoruba"], bio: "Ten years in massage therapy, trained in deep tissue and sports massage. Tolu is who we send the most stubborn shoulders to.", off: [0, 3] },
    { firstName: "Ngozi", lastName: "Eze", gender: "F", level: "SENIOR", title: "Lead Facialist", skills: ["FACIAL", "WAXING"], specialties: ["Hyperpigmentation", "Sensitive skin", "Bridal skin plans"], languages: ["English", "Igbo"], bio: "Ngozi specialises in melanin-rich skin, hyperpigmentation and sensitive skin. If you're not sure which facial to book, ask for her.", off: [0, 2] },
    { firstName: "Emeka", lastName: "Obi", gender: "M", level: "SENIOR", title: "Massage & Recovery Therapist", skills: ["MASSAGE", "SPORTS", "HOT_STONE", "GROOMING"], specialties: ["Sports recovery", "Back pain", "Firm pressure"], languages: ["English", "Igbo", "Pidgin"], bio: "A former athlete turned therapist. Firm, precise and very good with sports recovery and lower-back pain.", off: [1, 4] },
    { firstName: "Amaka", lastName: "Nwosu", gender: "F", level: "JUNIOR", title: "Body & Prenatal Specialist", skills: ["MASSAGE", "PRENATAL", "BODY", "SCALP", "FACIAL"], specialties: ["Prenatal massage", "Body scrubs & wraps", "Scalp rituals"], languages: ["English", "Igbo"], bio: "Certified in prenatal massage and body treatments. Calm, gentle and meticulous.", off: [0, 5] },
    { firstName: "Funmi", lastName: "Bakare", gender: "F", level: "SENIOR", title: "Nail Artist", skills: ["NAILS", "WAXING"], specialties: ["Gel manicures", "Spa pedicures", "Nail art"], languages: ["English", "Yoruba"], bio: "Funmi's gel manicures last for weeks and her spa pedicures are legendary.", off: [1, 3] },
    { firstName: "Ibrahim", lastName: "Musa", gender: "M", level: "JUNIOR", title: "Men's Grooming Specialist", skills: ["GROOMING", "MASSAGE", "WAXING", "FACIAL"], specialties: ["Hot towel shaves", "Beard sculpting", "Men's facials"], languages: ["English", "Hausa"], bio: "Hot towel shaves, beard sculpting and men's facials, with a barber's eye for detail.", off: [2, 6] },
    { firstName: "Zainab", lastName: "Bello", gender: "F", level: "JUNIOR", title: "Nail & Waxing Technician", skills: ["NAILS", "WAXING", "SCALP"], specialties: ["Classic pedicures", "Smooth waxing"], languages: ["English", "Hausa"], bio: "Quick, gentle and thorough, Zainab makes waxing as painless as it gets.", off: [0, 4] },
  ];
  const photos = { Tolu: null, Ngozi: null };
  const staff = {};
  for (const [i, t] of team.entries()) {
    const { off, ...rest } = t;
    staff[t.firstName] = await db.staff.create({
      data: { ...rest, branchId: branch.id, role: "THERAPIST", slug: slugify(`${t.firstName} ${t.lastName}`), photo: photos[t.firstName] ?? null, isBookable: true, showOnWebsite: true, sort: i },
    });
    staff[t.firstName].off = off;
  }

  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Rejuvenate!2027";
  await db.staff.create({ data: { role: "OWNER", firstName: "Spa", lastName: "Owner", slug: "spa-owner", email: "owner@rejuvenatingspa.ng", passwordHash: hashPassword(adminPassword), branchId: branch.id } });
  await db.staff.create({ data: { role: "CONTENT_EDITOR", firstName: "Content", lastName: "Editor", slug: "content-editor", email: "editor@rejuvenatingspa.ng", passwordHash: hashPassword(adminPassword), branchId: branch.id } });
  await db.staff.create({ data: { role: "FRONT_DESK", firstName: "Front", lastName: "Desk", slug: "front-desk", email: "desk@rejuvenatingspa.ng", passwordHash: hashPassword(adminPassword), branchId: branch.id } });

  // Rosters: 100 days ahead. Weekdays split into early/late shifts so the evenings are covered.
  const shifts = [];
  const today = new Date();
  for (let d = -1; d < 100; d++) {
    const key = dateKey(new Date(today.getTime() + d * 86400000));
    const dow = new Date(`${key}T12:00:00+01:00`).getUTCDay();
    const h = hours.find((x) => x.day === dow);
    Object.values(staff).forEach((s, i) => {
      if (s.off.includes(dow)) return;
      let start = h.open;
      let end = h.close;
      if (dow !== 0) {
        const late = (i + Math.floor(d / 7)) % 2 === 1;
        start = late ? "12:00" : h.open;
        end = late ? h.close : "18:00";
      }
      shifts.push({ staffId: s.id, branchId: branch.id, start: lagos(key, start), end: lagos(key, end), type: "WORK" });
      shifts.push({ staffId: s.id, branchId: branch.id, start: lagos(key, start === "12:00" ? "15:30" : "13:00"), end: lagos(key, start === "12:00" ? "16:00" : "13:30"), type: "BREAK" });
    });
  }
  await db.shift.createMany({ data: shifts });

  // ── Services ──
  const cats = {};
  const catDefs = [
    ["Massage", "massage", "From gentle and restful to deep and therapeutic.", IMG.oilMassage],
    ["Facials", "facials", "Results-driven facials designed for melanin-rich skin and our climate.", IMG.facialMask],
    ["Body Treatments", "body-treatments", "Scrubs, wraps and rituals for soft, glowing skin.", IMG.flowerBath],
    ["Nails", "nails", "Manicures and pedicures with long-lasting results.", IMG.nails],
    ["Waxing", "waxing", "Quick, hygienic and as gentle as it gets.", IMG.bodyCare],
    ["Hair & Scalp", "hair-and-scalp", "Scalp rituals that relax the whole body.", IMG.scalp],
    ["Men's Grooming", "mens-grooming", "Shaves, beard sculpting and facials made for men.", IMG.barber],
  ];
  for (const [i, [name, slug, description, image]] of catDefs.entries()) cats[slug] = await db.serviceCategory.create({ data: { name, slug, description, image, sort: i } });

  const massageRules = [{ type: "WEEKEND", pct: 10 }, { type: "OFF_PEAK", pct: -10, days: [1, 2, 3, 4], from: "09:00", to: "12:00" }, { type: "SENIOR", pct: 10 }];
  const facialRules = [{ type: "WEEKEND", pct: 10 }, { type: "SENIOR", pct: 10 }];

  const S = (o) => ({ bufferMin: 15, benefits: [], contraindications: [], images: [], priceRules: null, ...o });
  const serviceDefs = [
    S({ cat: "massage", name: "Swedish Massage", tagline: "Long, flowing strokes to melt away stress.", durationMin: 60, price: 35000, requiredSkill: "MASSAGE", roomTypes: ["TREATMENT"], images: [IMG.oilMassage, IMG.backMassage], priceRules: massageRules, isFeatured: true,
      description: "Our classic full-body massage uses long, flowing strokes, gentle kneading and medium pressure to release tension, improve circulation and calm the nervous system. The perfect first massage and the perfect reset.",
      benefits: ["Relieves everyday stress and tension", "Improves sleep quality", "Boosts circulation", "Gentle enough for first-timers"], suitableFor: "Anyone who wants to relax and unwind, and first-time spa guests.", avoidIf: "You have a fever, an infection, recent injury or surgery, or are in the first trimester of pregnancy (book our prenatal massage instead).", whatToExpect: "A short consultation about pressure and focus areas, then 60 minutes of full-body massage with warm oil. You'll be draped with towels throughout." }),
    S({ cat: "massage", name: "Deep Tissue Massage", tagline: "Firm, focused pressure for stubborn knots.", durationMin: 60, price: 42000, requiredSkill: "MASSAGE", roomTypes: ["TREATMENT"], images: [IMG.backMassage, IMG.massageBW], priceRules: massageRules, isFeatured: true,
      description: "Slow, firm pressure works into the deeper layers of muscle and fascia to release chronic tension, the desk-bound shoulders, the tight lower back, the gym-sore legs. Intense but never sharp; your therapist works with your breath.",
      benefits: ["Releases chronic muscle tension", "Eases back, neck and shoulder pain", "Improves range of movement", "Speeds up recovery"], suitableFor: "Regular massage clients, people with desk-related tension and active people.", avoidIf: "You have a blood-clotting disorder, take blood thinners, have osteoporosis or are pregnant.", whatToExpect: "Expect firm pressure focused on problem areas. You may feel a little tender the next day, drink plenty of water.", contraindications: ["BLOOD_CLOTTING", "BLOOD_THINNERS"] }),
    S({ cat: "massage", name: "Deep Tissue Massage, 90 min", tagline: "Full-body deep work with time for your problem areas.", durationMin: 90, price: 58000, requiredSkill: "MASSAGE", roomTypes: ["TREATMENT"], images: [IMG.massageBW], priceRules: massageRules,
      description: "Our deep tissue massage with an extra 30 minutes, time for a full-body treatment and focused work on the areas that need it most.",
      benefits: ["Thorough full-body release", "Extended focus on problem areas", "Lasting relief from chronic tension"], suitableFor: "Clients with significant tension or who prefer a longer treatment.", avoidIf: "You have a blood-clotting disorder, take blood thinners, have osteoporosis or are pregnant.", whatToExpect: "As for our 60-minute deep tissue, with more time for back, neck and legs.", contraindications: ["BLOOD_CLOTTING", "BLOOD_THINNERS"] }),
    S({ cat: "massage", name: "Hot Stone Massage", tagline: "Heated basalt stones for deep, warm relaxation.", durationMin: 90, price: 55000, requiredSkill: "HOT_STONE", roomTypes: ["TREATMENT"], equipmentType: "STONE_HEATER", images: [IMG.hotStones, IMG.hotStones2], priceRules: massageRules, isFeatured: true,
      description: "Smooth basalt stones are heated and used as an extension of the therapist's hands, gliding over the body and resting on key points. The heat relaxes muscles faster and deeper than hands alone.",
      benefits: ["Deep muscular relaxation", "Soothing warmth that calms the mind", "Eases stiffness and aches"], suitableFor: "Anyone who loves warmth and wants deep relaxation without very firm pressure.", avoidIf: "You have high blood pressure, heart conditions, diabetes with reduced sensation, varicose veins or are pregnant.", whatToExpect: "Warm oil massage combined with heated stones placed along the spine, palms and feet.", contraindications: ["HIGH_BLOOD_PRESSURE", "HEART_CONDITION", "DIABETES", "VARICOSE_VEINS", "PREGNANT"] }),
    S({ cat: "massage", name: "Aromatherapy Massage", tagline: "A personalised blend of essential oils for body and mind.", durationMin: 75, price: 45000, requiredSkill: "MASSAGE", roomTypes: ["TREATMENT"], images: [IMG.eucalyptusOil, IMG.oilMassage], priceRules: massageRules,
      description: "Choose from relaxing lavender, uplifting citrus or clearing eucalyptus. Your oil is blended for you and applied with a soothing medium-pressure massage.",
      benefits: ["Calms anxiety and lifts mood", "Gentle, rhythmic massage", "Scent chosen for how you want to feel"], suitableFor: "Anyone looking for emotional as well as physical relaxation.", avoidIf: "You have allergies to essential oils, epilepsy, or are in the first trimester of pregnancy.", whatToExpect: "A quick scent consultation, then a full-body massage with your chosen blend.", contraindications: ["EPILEPSY"] }),
    S({ cat: "massage", name: "Sports Recovery Massage", tagline: "Targeted work for training, recovery and performance.", durationMin: 60, price: 45000, requiredSkill: "SPORTS", roomTypes: ["TREATMENT"], images: [IMG.shoulderMassage], priceRules: massageRules,
      description: "A firm, focused treatment combining deep tissue techniques, stretching and trigger-point work for runners, gym-goers, footballers and anyone who trains.",
      benefits: ["Faster recovery between sessions", "Improved flexibility", "Reduced soreness and injury risk"], suitableFor: "Active people and athletes.", avoidIf: "You have an acute injury (within 48 hours), see a physiotherapist first.", whatToExpect: "Firm massage with assisted stretches. Wear or bring shorts if you prefer." }),
    S({ cat: "massage", name: "Prenatal Massage", tagline: "Safe, nurturing relief for mums-to-be.", durationMin: 60, price: 40000, requiredSkill: "PRENATAL", roomTypes: ["TREATMENT"], images: [IMG.massageBW], priceRules: [{ type: "WEEKEND", pct: 10 }],
      description: "Performed side-lying with full pillow support by our specialist-trained therapist, using pregnancy-safe oils to ease back and hip pain, swelling and tired legs.",
      benefits: ["Relieves back and hip pain", "Reduces swelling in legs and feet", "Improves sleep", "A calm hour just for you"], suitableFor: "Healthy pregnancies from 12 weeks.", avoidIf: "You have bleeding, pre-eclampsia, high blood pressure or a history of blood clots, please check with your doctor.", whatToExpect: "You'll lie on your side, supported by pillows, never on your stomach.", contraindications: ["HIGH_BLOOD_PRESSURE", "BLOOD_CLOTTING"] }),

    S({ cat: "facials", name: "Signature Glow Facial", tagline: "Our most-loved facial, customised on the day.", durationMin: 60, price: 38000, requiredSkill: "FACIAL", roomTypes: ["FACIAL"], images: [IMG.facialCream, IMG.facialMask], priceRules: facialRules, isFeatured: true,
      description: "After a skin analysis, your facialist tailors every step, cleanse, exfoliation, extractions if needed, a treatment mask and a facial massage, to leave your skin calm, clear and glowing.",
      benefits: ["Fully personalised to your skin", "Instant glow", "Includes facial, neck and shoulder massage"], suitableFor: "All skin types, especially if you're unsure which facial to book.", avoidIf: "You've had a chemical peel or laser in the last 2 weeks, or have active cold sores.", whatToExpect: "A consultation and skin analysis, then a relaxing, results-driven facial. Avoid makeup for a few hours after." }),
    S({ cat: "facials", name: "Deep Cleanse Facial", tagline: "Clears congestion and calms breakouts.", durationMin: 60, price: 35000, requiredSkill: "FACIAL", roomTypes: ["FACIAL"], images: [IMG.facialTools], priceRules: facialRules,
      description: "Steam, gentle exfoliation and careful extractions clear blackheads and congestion, followed by a clarifying mask and a lightweight, non-greasy finish.",
      benefits: ["Unclogs pores", "Reduces breakouts", "Balances oily skin"], suitableFor: "Oily, congested and acne-prone skin.", avoidIf: "You are on oral isotretinoin or have very sensitive, reactive skin.", whatToExpect: "Some extractions, your therapist will always check comfort. Mild redness fades within hours." }),
    S({ cat: "facials", name: "Brightening Vitamin C Facial", tagline: "Fades dark marks and restores radiance.", durationMin: 75, price: 48000, requiredSkill: "FACIAL", roomTypes: ["FACIAL"], images: [IMG.serumStand, IMG.cucumber], priceRules: facialRules, isFeatured: true,
      description: "Enzyme exfoliation, a brightening vitamin C treatment and a lymphatic facial massage to lift dullness and soften hyperpigmentation, safely, without harsh peels.",
      benefits: ["Evens skin tone", "Softens dark marks over a course", "Boosts radiance"], suitableFor: "Dull, uneven skin and post-acne marks. Best as a course of 3.", avoidIf: "You have a vitamin C sensitivity or very active acne.", whatToExpect: "A gentle tingle during the treatment. Wear SPF daily afterwards to protect the results." }),
    S({ cat: "facials", name: "Hydrating Calm Facial", tagline: "Soothing deep hydration for dry or sensitive skin.", durationMin: 60, price: 36000, requiredSkill: "FACIAL", roomTypes: ["FACIAL"], images: [IMG.cucumber], priceRules: facialRules,
      description: "No extractions and no strong acids, just soothing masks, gentle massage and layers of hydration. A harmattan essential.",
      benefits: ["Relieves tightness and flaking", "Calms redness", "Restores the skin barrier"], suitableFor: "Dry, dehydrated and sensitive skin.", avoidIf: "None for most clients, tell us about any allergies.", whatToExpect: "A deeply relaxing facial. Skin feels plump and comfortable." }),

    S({ cat: "body-treatments", name: "Shea & Coffee Body Scrub", tagline: "Polish, smooth and nourish from head to toe.", durationMin: 45, price: 28000, requiredSkill: "BODY", roomTypes: ["TREATMENT"], images: [IMG.bodyCare, IMG.flowerBath],
      description: "A full-body exfoliation with Arabica coffee and raw shea butter, followed by a warm shower and a rich body butter massage. Skin is left soft and glowing.",
      benefits: ["Removes dead skin", "Smooths rough patches", "Deeply moisturises"], suitableFor: "Everyone, especially before an event or holiday.", avoidIf: "You've waxed or shaved in the last 24 hours, or have sunburn or broken skin.", whatToExpect: "Exfoliation, a shower and a moisturising application." }),
    S({ cat: "body-treatments", name: "Detox Seaweed Wrap", tagline: "Mineral-rich wrap to tone and revitalise.", durationMin: 60, price: 40000, requiredSkill: "BODY", roomTypes: ["TREATMENT"], images: [IMG.flowerBath],
      description: "After body brushing, a warm seaweed and clay mask is applied and you're cocooned while a scalp massage relaxes you. Finished with a hydrating lotion.",
      benefits: ["Firms and tones", "Rich in minerals", "Leaves skin smooth"], suitableFor: "Anyone wanting smoother, toned skin.", avoidIf: "You have a shellfish or iodine allergy, thyroid conditions, high blood pressure or are pregnant.", whatToExpect: "You'll be wrapped warmly for 20 minutes, some people fall asleep.", contraindications: ["HIGH_BLOOD_PRESSURE", "PREGNANT", "THYROID"] }),
    S({ cat: "body-treatments", name: "Back Facial", tagline: "A facial for the skin you can't reach.", durationMin: 45, price: 25000, requiredSkill: "FACIAL", roomTypes: ["TREATMENT", "FACIAL"], images: [IMG.backMassage],
      description: "Deep cleanse, exfoliation, extractions and a clarifying mask for the back, finished with a short shoulder massage.",
      benefits: ["Clears back breakouts", "Smooths texture", "Perfect before backless outfits"], suitableFor: "Congested or uneven skin on the back.", avoidIf: "You have sunburn or broken skin on the back.", whatToExpect: "Like a facial, lying face-down." }),

    S({ cat: "nails", name: "Classic Manicure", tagline: "Shape, cuticle care and polish.", durationMin: 40, price: 12000, bufferMin: 10, requiredSkill: "NAILS", roomTypes: ["NAILS"], images: [IMG.nailsSoft],
      description: "Nail shaping, cuticle care, a hand massage and your choice of polish.", benefits: ["Neat, healthy nails", "Relaxing hand massage"], suitableFor: "Everyone.", avoidIf: "You have a nail infection.", whatToExpect: "40 minutes; allow polish to dry for 15 minutes." }),
    S({ cat: "nails", name: "Gel Manicure", tagline: "Glossy colour that lasts up to three weeks.", durationMin: 60, price: 18000, bufferMin: 10, requiredSkill: "NAILS", roomTypes: ["NAILS"], images: [IMG.nails], isFeatured: true,
      description: "Full manicure with long-lasting gel polish cured under LED. Includes removal of existing gel.", benefits: ["Chip-free for up to 3 weeks", "Instant dry", "Includes gel removal"], suitableFor: "Anyone who wants low-maintenance nails.", avoidIf: "You have a nail infection or acrylate allergy.", whatToExpect: "Leave with dry, glossy nails." }),
    S({ cat: "nails", name: "Spa Pedicure", tagline: "Soak, scrub, massage and polish.", durationMin: 60, price: 20000, bufferMin: 10, requiredSkill: "NAILS", roomTypes: ["NAILS"], images: [IMG.pedicure], isFeatured: true,
      description: "A warm soak, callus care, a sugar scrub, a mask and a long foot and calf massage, finished with your choice of polish.", benefits: ["Softens hard skin", "Long foot massage", "Neat, polished toes"], suitableFor: "Everyone, especially on-your-feet professionals.", avoidIf: "You have a foot infection or open wounds.", whatToExpect: "Wear open-toed shoes if you're having polish." }),
    S({ cat: "nails", name: "Gel Pedicure", tagline: "Our spa pedicure with long-wear gel.", durationMin: 75, price: 25000, bufferMin: 10, requiredSkill: "NAILS", roomTypes: ["NAILS"], images: [IMG.pedicure],
      description: "Everything in our spa pedicure, finished with gel polish that lasts up to four weeks on toes.", benefits: ["Long-lasting colour", "Smooth, soft feet"], suitableFor: "Everyone.", avoidIf: "You have a foot infection or acrylate allergy.", whatToExpect: "No drying time needed." }),

    S({ cat: "waxing", name: "Full Leg Wax", tagline: "Smooth legs for weeks.", durationMin: 45, price: 18000, bufferMin: 10, requiredSkill: "WAXING", roomTypes: ["WAXING"], images: [IMG.bodyCare],
      description: "Hygienic, single-use waxing with a soothing post-wax lotion.", benefits: ["Smooth for 3 to 5 weeks", "Finer regrowth over time"], suitableFor: "Hair at least 5 mm long.", avoidIf: "You use retinoids on the area, have sunburn, or have varicose veins.", whatToExpect: "Avoid heat, gym and sun for 24 hours afterwards.", contraindications: ["VARICOSE_VEINS"] }),
    S({ cat: "waxing", name: "Brazilian Wax", tagline: "Quick, hygienic and discreet.", durationMin: 30, price: 15000, bufferMin: 10, requiredSkill: "WAXING", roomTypes: ["WAXING"], images: [IMG.bodyCare],
      description: "Performed with low-temperature hard wax for sensitive areas, by an experienced female therapist.", benefits: ["Gentler hard wax", "Long-lasting smoothness"], suitableFor: "Hair at least 5 mm long.", avoidIf: "You are menstruating (it's more sensitive) or have broken skin.", whatToExpect: "Fast and professional. Avoid tight clothing for 24 hours." }),
    S({ cat: "waxing", name: "Underarm Wax", tagline: "In and out in 15 minutes.", durationMin: 15, price: 6000, bufferMin: 10, requiredSkill: "WAXING", roomTypes: ["WAXING"], images: [IMG.bodyCare],
      description: "Quick, clean underarm waxing with hard wax.", benefits: ["Smooth for weeks", "No razor bumps"], suitableFor: "Everyone.", avoidIf: "You have broken skin or irritation.", whatToExpect: "Skip deodorant for 12 hours afterwards." }),

    S({ cat: "hair-and-scalp", name: "Scalp Ritual & Head Massage", tagline: "Deeply relaxing, and great for your scalp.", durationMin: 45, price: 22000, requiredSkill: "SCALP", roomTypes: ["TREATMENT", "FACIAL"], images: [IMG.scalp, IMG.hair],
      description: "A scalp exfoliation, a warm nourishing oil treatment and a long head, neck and shoulder massage. Wonderful for stress, tension headaches and dry scalps.",
      benefits: ["Relieves tension headaches", "Nourishes a dry scalp", "Deeply calming"], suitableFor: "Everyone, including those with braids, locs or natural hair.", avoidIf: "You have a scalp infection or a recent chemical treatment.", whatToExpect: "Oil stays in, bring a scarf or head wrap." }),

    S({ cat: "mens-grooming", name: "Men's Express Facial", tagline: "Deep-clean and reset in 45 minutes.", durationMin: 45, price: 28000, requiredSkill: "FACIAL", roomTypes: ["FACIAL", "GROOMING"], images: [IMG.groomingKit],
      description: "A deep cleanse, exfoliation, extractions and a calming mask designed for thicker, oilier skin and shaving irritation.", benefits: ["Unclogs pores", "Calms razor bumps", "Fresh, matte finish"], suitableFor: "Men with oily skin or shaving irritation.", avoidIf: "You've shaved in the last 12 hours.", whatToExpect: "Quick, effective and relaxing." }),
    S({ cat: "mens-grooming", name: "Hot Towel Shave & Beard Sculpt", tagline: "The closest shave, without the irritation.", durationMin: 45, price: 18000, requiredSkill: "GROOMING", roomTypes: ["GROOMING"], images: [IMG.shave, IMG.barber], isFeatured: true,
      description: "Hot towels, pre-shave oil and a straight-razor shave, or a precise beard shape-up, finished with a cooling balm.", benefits: ["Ultra-close shave", "Fewer bumps and ingrowns", "Sharp beard lines"], suitableFor: "Men who shave or wear a beard.", avoidIf: "You have active razor bumps, choose a beard sculpt instead.", whatToExpect: "Relaxing hot towels and a precise finish." }),
  ];
  const services = {};
  for (const [i, d] of serviceDefs.entries()) {
    const { cat, ...rest } = d;
    services[slugify(d.name)] = await db.service.create({ data: { ...rest, slug: slugify(d.name), categoryId: cats[cat].id, sort: i } });
  }
  const sv = (slug) => {
    if (!services[slug]) throw new Error(`Unknown service ${slug}`);
    return services[slug];
  };

  // Add-ons
  const addOnDefs = [
    ["Hot stones upgrade", "Warm basalt stones on the back and palms.", 8000, 15, ["swedish-massage", "deep-tissue-massage", "aromatherapy-massage"]],
    ["Scalp massage", "15 minutes of scalp and temple massage.", 6000, 15, ["swedish-massage", "deep-tissue-massage", "aromatherapy-massage", "signature-glow-facial", "hydrating-calm-facial"]],
    ["Eye revival treatment", "Cooling eye mask for puffiness and dark circles.", 7000, 10, ["signature-glow-facial", "brightening-vitamin-c-facial", "hydrating-calm-facial", "mens-express-facial"]],
    ["Aromatherapy oil upgrade", "Swap to a bespoke essential-oil blend.", 5000, 0, ["swedish-massage", "deep-tissue-massage", "sports-recovery-massage"]],
    ["Foot reflexology", "15 minutes of pressure-point foot work.", 7000, 15, ["swedish-massage", "deep-tissue-massage", "spa-pedicure"]],
    ["Paraffin hand treatment", "Warm paraffin for soft, hydrated hands.", 5000, 10, ["classic-manicure", "gel-manicure"]],
  ];
  for (const [name, description, price, durationMin, list] of addOnDefs) {
    await db.addOn.create({ data: { name, description, price, durationMin, services: { connect: list.map((s) => ({ id: sv(s).id })) } } });
  }

  // ── Packages ──
  const pkgDefs = [
    { name: "Couples Retreat", kind: "EXPERIENCE", theme: "COUPLES", guests: 2, price: 98000, compareAt: 110000, image: IMG.hotStones2, isFeatured: true, tagline: "Side by side in our private couples suite.",
      description: "Unwind together in our couples suite with side-by-side aromatherapy massages, followed by sparkling drinks and fresh fruit. The anniversary gift that always lands.",
      inclusions: ["75-min aromatherapy massage for two, side by side", "Private couples suite", "Sparkling drinks & fresh fruit platter", "Use of the steam room"], items: [["aromatherapy-massage", 1]] },
    { name: "Bridal Glow Day", kind: "EXPERIENCE", theme: "BRIDAL", guests: 1, price: 85000, compareAt: 96000, image: IMG.facialCream, isFeatured: true, tagline: "Camera-ready skin for the big day.",
      description: "Our final-week bridal ritual: a full-body polish, our signature glow facial and a long-lasting gel manicure. Book 3 to 5 days before the wedding.",
      inclusions: ["Shea & coffee body scrub", "Signature glow facial", "Gel manicure", "Herbal tea & light refreshments"], items: [["shea-and-coffee-body-scrub", 1], ["signature-glow-facial", 1], ["gel-manicure", 1]] },
    { name: "Birthday Bliss", kind: "EXPERIENCE", theme: "BIRTHDAY", guests: 1, price: 68000, compareAt: 73000, image: IMG.birthday, tagline: "The best way to start another year.",
      description: "A Swedish massage followed by our signature glow facial, with a birthday treat from us.",
      inclusions: ["60-min Swedish massage", "Signature glow facial", "Birthday cupcake & mocktail"], items: [["swedish-massage", 1], ["signature-glow-facial", 1]] },
    { name: "Men's Reset", kind: "EXPERIENCE", theme: "WELLNESS", guests: 1, price: 80000, compareAt: 91000, image: IMG.barber, tagline: "Recover, refresh, look sharp.",
      description: "A sports recovery massage, a deep-cleansing express facial and a hot towel shave or beard sculpt.",
      inclusions: ["60-min sports recovery massage", "Men's express facial", "Hot towel shave & beard sculpt"], items: [["sports-recovery-massage", 1], ["mens-express-facial", 1], ["hot-towel-shave-and-beard-sculpt", 1]] },
    { name: "Massage Series, 5 for 4", kind: "SERIES", theme: "WELLNESS", guests: 1, price: 140000, compareAt: 175000, image: IMG.oilMassage, validityDays: 180, isFeatured: true, tagline: "Five Swedish massages for the price of four.",
      description: "Make massage a habit. Five 60-minute Swedish massages to use within six months, credits appear in your account to book any time.",
      inclusions: ["5 × 60-min Swedish massage", "Valid for 6 months", "Book online with your credits"], items: [["swedish-massage", 5]] },
    { name: "Glow Facial Course", kind: "SERIES", theme: "WELLNESS", guests: 1, price: 99000, compareAt: 114000, image: IMG.facialMask, validityDays: 180, tagline: "Three signature facials for lasting results.",
      description: "Skin changes over a course, not a single visit. Three signature glow facials, ideally 3 to 4 weeks apart.",
      inclusions: ["3 × Signature glow facial", "Valid for 6 months", "Personal home-care plan"], items: [["signature-glow-facial", 3]] },
  ];
  for (const [i, p] of pkgDefs.entries()) {
    const { items, ...rest } = p;
    await db.package.create({
      data: { ...rest, slug: slugify(p.name), sort: i, items: { create: items.map(([s, q], j) => ({ serviceId: sv(s).id, quantity: q, sort: j })) } },
    });
  }

  // ── Memberships ──
  await db.membershipPlan.createMany({
    data: [
      { name: "Essential", slug: "essential", tagline: "A monthly reset.", price: 32000, includedCredits: [{ serviceId: sv("swedish-massage").id, quantity: 1 }], serviceDiscountPct: 10, retailDiscountPct: 10, perks: ["1 × 60-min Swedish massage every month", "10% off all treatments", "10% off shop products", "Unused credit rolls over 1 month"], minTermMonths: 3, sort: 0 },
      { name: "Signature", slug: "signature", tagline: "Massage and skin, every month.", price: 65000, includedCredits: [{ serviceId: sv("swedish-massage").id, quantity: 1 }, { serviceId: sv("signature-glow-facial").id, quantity: 1 }], serviceDiscountPct: 15, retailDiscountPct: 15, perks: ["1 × Swedish massage + 1 × Signature facial monthly", "15% off all treatments", "15% off shop products", "Priority weekend booking", "Birthday treat"], minTermMonths: 3, isFeatured: true, sort: 1 },
      { name: "Platinum Ritual", slug: "platinum-ritual", tagline: "The full ritual, twice a month.", price: 125000, includedCredits: [{ serviceId: sv("deep-tissue-massage").id, quantity: 2 }, { serviceId: sv("brightening-vitamin-c-facial").id, quantity: 1 }], serviceDiscountPct: 20, retailDiscountPct: 20, perks: ["2 × Deep tissue massage + 1 × Brightening facial monthly", "20% off all treatments", "20% off shop products", "Bring a friend at member price", "Complimentary steam room access"], minTermMonths: 3, sort: 2 },
    ],
  });

  // ── Products ──
  const pcats = {};
  for (const [i, [name, slug, description, image]] of [
    ["Skincare", "skincare", "Cleansers, serums and moisturisers made for melanin-rich skin.", IMG.serumStand],
    ["Body Care", "body-care", "Butters, scrubs and oils for soft, glowing skin.", IMG.bodyCare],
    ["Aromatherapy", "aromatherapy", "Pure essential oils and mists for mood and sleep.", IMG.eucalyptusOil],
    ["Home & Candles", "home-and-candles", "Bring the spa home.", IMG.candle],
    ["Gift Sets", "gift-sets", "Beautifully boxed and ready to give.", IMG.bottleTowel],
  ].entries()) pcats[slug] = await db.productCategory.create({ data: { name, slug, description, image, sort: i } });

  const B = "Rejuvenating Botanicals";
  const P = (o) => ({ brand: B, skinTypes: [], concerns: [], ...o });
  const productDefs = [
    P({ cat: "skincare", name: "Daily Defence Gel Cleanser", price: 14500, size: "150 ml", stock: 34, images: [IMG.whiteTube], tagline: "A gentle, low-foam cleanser for warm days.", skinTypes: ["oily", "combination", "normal"], concerns: ["acne", "dullness"], therapistRecommended: true, isFeatured: true,
      description: "Clears sweat, sunscreen and oil without stripping. Aloe and green tea calm; a touch of salicylic acid keeps pores clear.", ingredients: "Aqua, Aloe Barbadensis Leaf Juice, Cocamidopropyl Betaine, Glycerin, Camellia Sinensis Leaf Extract, Salicylic Acid (0.5%), Panthenol, Sodium Benzoate.", howToUse: "Massage onto damp skin morning and night. Rinse with lukewarm water." }),
    P({ cat: "skincare", name: "Vitamin C Glow Serum", price: 26000, compareAt: 29000, size: "30 ml", stock: 18, images: [IMG.serumStand, IMG.dropper], tagline: "Brightens, evens and protects.", skinTypes: ["all"], concerns: ["hyperpigmentation", "dullness", "ageing"], therapistRecommended: true, isFeatured: true,
      description: "A stable 15% vitamin C with ferulic acid and baobab extract to fade dark marks and boost radiance. Lightweight and non-sticky.", ingredients: "Aqua, Ascorbyl Glucoside (15%), Propanediol, Adansonia Digitata (Baobab) Fruit Extract, Ferulic Acid, Niacinamide, Sodium Hyaluronate.", howToUse: "Apply 3 to 4 drops each morning after cleansing, before moisturiser and SPF." }),
    P({ cat: "skincare", name: "Barrier Repair Moisturiser", price: 19500, size: "50 ml", stock: 22, images: [IMG.creamJar], tagline: "Comfort for dry, tight or sensitive skin.", skinTypes: ["dry", "sensitive", "normal"], concerns: ["sensitivity", "dryness"],
      description: "Ceramides, shea and colloidal oatmeal restore the skin barrier and stop the harmattan tightness.", ingredients: "Aqua, Butyrospermum Parkii (Shea) Butter, Glycerin, Ceramide NP, Colloidal Oatmeal, Squalane, Tocopherol.", howToUse: "Morning and night after serum." }),
    P({ cat: "skincare", name: "Clarifying Clay Mask", price: 16000, size: "75 ml", stock: 3, images: [IMG.facialMask], tagline: "A weekly deep clean for congested skin.", skinTypes: ["oily", "combination"], concerns: ["acne"],
      description: "Kaolin and Moroccan rhassoul clay draw out impurities; tea tree keeps breakouts in check.", ingredients: "Kaolin, Moroccan Lava Clay, Aqua, Glycerin, Melaleuca Alternifolia Leaf Oil, Zinc PCA.", howToUse: "Apply an even layer 1 to 2 times a week. Remove after 10 minutes." }),
    P({ cat: "skincare", name: "Mineral Sun Shield SPF 50", price: 18000, size: "50 ml", stock: 40, images: [IMG.whiteTube], tagline: "No white cast. Really.", skinTypes: ["all"], concerns: ["hyperpigmentation", "ageing"], therapistRecommended: true,
      description: "A tinted mineral sunscreen developed to blend on deeper skin tones. Broad-spectrum SPF 50, sweat-resistant.", ingredients: "Zinc Oxide (18%), Iron Oxides, Squalane, Niacinamide, Tocopherol.", howToUse: "Apply generously as the last step every morning. Reapply every 2 hours outdoors." }),
    P({ cat: "body-care", name: "Whipped Shea Body Butter", price: 15000, size: "200 ml", stock: 30, images: [IMG.creamJar, IMG.bodyCare], tagline: "Raw Nigerian shea, whipped light.", skinTypes: ["dry", "normal"], concerns: ["dryness"], isFeatured: true,
      description: "Unrefined shea from northern Nigeria, whipped with baobab and moringa oils for deep moisture that sinks in.", ingredients: "Butyrospermum Parkii Butter, Adansonia Digitata Seed Oil, Moringa Oleifera Seed Oil, Tocopherol, Parfum (natural).", howToUse: "Massage into damp skin after bathing." }),
    P({ cat: "body-care", name: "Coffee & Sugar Body Polish", price: 13500, size: "250 g", stock: 0, images: [IMG.bodyCare], tagline: "The scrub from our signature body treatment.", concerns: ["dryness"],
      description: "Arabica coffee, brown sugar and shea leave skin smooth and soft.", ingredients: "Sucrose, Coffea Arabica Seed Powder, Butyrospermum Parkii Butter, Cocos Nucifera Oil.", howToUse: "Massage onto wet skin 2 to 3 times a week. Rinse." }),
    P({ cat: "body-care", name: "Muscle Release Massage Oil", price: 17500, size: "100 ml", stock: 20, images: [IMG.dropper], tagline: "Our therapists' deep tissue blend.", therapistRecommended: true,
      description: "Arnica, ginger and black pepper in a sweet almond base to warm and soothe tired muscles.", ingredients: "Prunus Amygdalus Dulcis Oil, Arnica Montana Flower Extract, Zingiber Officinale Root Oil, Piper Nigrum Fruit Oil.", howToUse: "Massage into sore muscles after exercise or a bath. Contains almond oil." }),
    P({ cat: "aromatherapy", name: "Lavender Calm Pillow Mist", price: 11000, size: "100 ml", stock: 45, images: [IMG.eucalyptusOil], tagline: "Sleep, in a bottle.", isFeatured: true,
      description: "Lavender, chamomile and vetiver, misted on your pillow before bed.", ingredients: "Aqua, Alcohol Denat., Lavandula Angustifolia Oil, Chamomilla Recutita Oil, Vetiveria Zizanoides Oil.", howToUse: "Mist 2 to 3 times over your pillow from 30 cm." }),
    P({ cat: "aromatherapy", name: "Eucalyptus Breathe Essential Oil", price: 9500, size: "15 ml", stock: 28, images: [IMG.dropper], tagline: "Clearing, cooling, energising.",
      description: "Pure eucalyptus and peppermint for the shower floor, a diffuser or a steam inhalation.", ingredients: "Eucalyptus Globulus Leaf Oil, Mentha Piperita Oil.", howToUse: "Add 4 to 5 drops to a diffuser or the floor of a hot shower. Do not apply undiluted." }),
    P({ cat: "aromatherapy", name: "Deep Sleep Roll-On", price: 8500, size: "10 ml", stock: 50, images: [IMG.dropper], tagline: "Pulse points, lights out.",
      description: "Lavender, sandalwood and frankincense in fractionated coconut oil.", ingredients: "Caprylic/Capric Triglyceride, Lavandula Angustifolia Oil, Santalum Album Oil, Boswellia Carterii Oil.", howToUse: "Roll onto wrists and temples at bedtime." }),
    P({ cat: "home-and-candles", name: "Sandalwood & Oud Candle", price: 22000, size: "220 g · 45 hrs", stock: 16, images: [IMG.candle, IMG.candle2], tagline: "The scent of our reception.", isFeatured: true,
      description: "Hand-poured coconut and soy wax with sandalwood, oud and amber. Cotton wick, 45-hour burn.", ingredients: "Coconut wax, soy wax, fragrance oil, cotton wick.", howToUse: "Burn for 2 to 3 hours at a time. Trim the wick to 5 mm." }),
    P({ cat: "home-and-candles", name: "Lemongrass & Ginger Candle", price: 22000, size: "220 g · 45 hrs", stock: 12, images: [IMG.candle2], tagline: "Bright, fresh and uplifting.",
      description: "Hand-poured with lemongrass, ginger and a touch of lime.", ingredients: "Coconut wax, soy wax, fragrance oil, cotton wick.", howToUse: "Burn for 2 to 3 hours at a time." }),
    P({ cat: "home-and-candles", name: "Waffle Spa Robe", price: 38000, size: "One size", stock: 9, images: [IMG.bottleTowel], tagline: "The robe you'll want to live in.",
      description: "Lightweight cotton waffle robe, breathable in Abuja heat, embroidered with our mark.", ingredients: "100% cotton.", howToUse: "Machine wash at 40°C." }),
    P({ cat: "gift-sets", name: "The Calm Ritual Gift Set", price: 45000, compareAt: 51000, size: "Gift box", stock: 11, images: [IMG.bottleTowel, IMG.candle], tagline: "Candle, pillow mist and bath salts.", isFeatured: true,
      description: "Our Sandalwood & Oud candle, Lavender Calm pillow mist and a jar of mineral bath salts in a keepsake box with a handwritten card.", ingredients: "See individual products.", howToUse: "Give generously." }),
    P({ cat: "gift-sets", name: "Glow Essentials Trio", price: 52000, compareAt: 60000, size: "Gift box", stock: 7, images: [IMG.apothecary], tagline: "Cleanser, Vitamin C serum and SPF.", skinTypes: ["all"], concerns: ["hyperpigmentation", "dullness"],
      description: "Our facialists' three essentials for even, glowing skin: Daily Defence Cleanser, Vitamin C Glow Serum and Mineral Sun Shield SPF 50.", ingredients: "See individual products.", howToUse: "Cleanse, serum, SPF, every morning." }),

    // ── Derma Aesthetics & Pharmaceuticals: the ESB product line (placeholders until the real range is listed) ──
    ...[
      { cat: "skincare", name: "ESB Brightening Serum", price: 28000, size: "30 ml", stock: 20, images: [IMG.serumHand], tagline: "For a brighter, more even tone.", skinTypes: ["all"], concerns: ["hyperpigmentation", "dullness"], isFeatured: true,
        description: "A lightweight daily serum from the ESB clinic range, used alongside our brightening treatments.", howToUse: "Apply 3 to 4 drops after cleansing, morning and night. Always follow with sunscreen in the day." },
      { cat: "skincare", name: "ESB Even Tone Cream", price: 24000, size: "50 ml", stock: 18, images: [IMG.creamJar], tagline: "Daily moisture for uneven skin.", skinTypes: ["all"], concerns: ["hyperpigmentation"],
        description: "A rich daily cream from the ESB clinic range for skin with dark marks and uneven patches.", howToUse: "Apply to clean skin morning and night." },
      { cat: "skincare", name: "ESB Gentle Clinic Cleanser", price: 15000, size: "150 ml", stock: 25, images: [IMG.whiteTube], tagline: "Clean skin without the tight feeling.", skinTypes: ["all"], concerns: ["sensitivity"],
        description: "The cleanser we use before every clinic treatment, gentle enough for daily use.", howToUse: "Massage onto damp skin, then rinse." },
      { cat: "skincare", name: "ESB Daily Sun Fluid SPF 50", price: 19000, size: "50 ml", stock: 30, images: [IMG.apothecary], tagline: "The step that protects every treatment.", skinTypes: ["all"], concerns: ["hyperpigmentation", "ageing"], therapistRecommended: true,
        description: "A sheer daily sunscreen from the ESB clinic range. Sun protection is what keeps brightening results.", howToUse: "Apply generously as the last step every morning. Reapply every 2 hours outdoors." },
    ].map((o) => ({ ...P(o), brand: "ESB Derma", line: "derma" })),

    // ── Skincare Kitchen: handmade creams, grouped by concern (placeholders until the real range is listed) ──
    ...[
      { cat: "skincare", name: "Clear Skin Cream", price: 12000, size: "50 g", stock: 24, images: [IMG.facialCream], tagline: "For skin prone to acne and pimples.", skinTypes: ["oily", "combination"], concerns: ["acne"], isFeatured: true,
        description: "A light cream made by hand in our kitchen for faces prone to acne and pimples." },
      { cat: "skincare", name: "Spot Calm Night Cream", price: 13500, size: "50 g", stock: 15, images: [IMG.creamJar], tagline: "Overnight care for breakouts.", skinTypes: ["all"], concerns: ["acne", "hyperpigmentation"],
        description: "A handmade night cream for active spots and the marks they leave behind." },
      { cat: "skincare", name: "Even Tone Cream", price: 14000, size: "50 g", stock: 20, images: [IMG.serumHand], tagline: "For dark marks and uneven patches.", skinTypes: ["all"], concerns: ["hyperpigmentation"],
        description: "Made by hand for skin discolouration: dark marks, uneven patches and marks left by old spots." },
      { cat: "body-care", name: "Dark Spot Body Butter", price: 12500, size: "200 g", stock: 14, images: [IMG.bodyCare], tagline: "Even tone, from neck to knees.", skinTypes: ["all"], concerns: ["hyperpigmentation", "dryness"],
        description: "A rich handmade body butter for discoloured areas such as knees, elbows and underarms." },
      { cat: "body-care", name: "Soothing Body Balm", price: 11000, size: "100 g", stock: 18, images: [IMG.apothecary], tagline: "For scabs and irritated skin on the body.", skinTypes: ["all"], concerns: ["skin-infections"],
        description: "A soothing balm made by hand for irritated, broken or scabbed skin on the body. If a problem spreads, is painful or comes with a fever, see a doctor." },
      { cat: "body-care", name: "Body Recovery Cream", price: 12000, size: "200 g", stock: 12, images: [IMG.creamJar], tagline: "Daily care while skin heals.", skinTypes: ["all"], concerns: ["skin-infections", "dryness"],
        description: "A gentle everyday body cream for skin recovering from irritation or infection." },
      { cat: "skincare", name: "Rich Repair Cream", price: 13000, size: "50 g", stock: 16, images: [IMG.facialCream], tagline: "For dry, rough or sensitive skin.", skinTypes: ["dry", "sensitive"], concerns: ["dryness", "sensitivity"],
        description: "A handmade cream for dry, rough or easily upset skin, including in the harmattan." },
    ].map((o) => ({ ...P(o), brand: "ESB Skincare Kitchen", line: "skincare-kitchen", howToUse: o.howToUse ?? "Apply a thin layer to clean skin once or twice a day. Patch test first on a small area." })),
  ];
  const products = {};
  for (const [i, p] of productDefs.entries()) {
    const { cat, stock, ...rest } = p;
    const slug = slugify(p.name);
    products[slug] = await db.product.create({
      data: { ...rest, slug, sku: `${{ derma: "ESD", "skincare-kitchen": "SKK" }[p.line] ?? "RB"}-${String(i + 1).padStart(3, "0")}`, categoryId: pcats[cat].id, cost: Math.round(p.price * 0.4), reorderLevel: 5, stock: { create: { branchId: branch.id, onHand: stock } } },
    });
    if (stock) await db.stockMovement.create({ data: { productId: products[slug].id, branchId: branch.id, quantity: stock, reason: "DELIVERY", reference: "OPENING-STOCK" } });
  }
  await db.serviceRecipe.create({ data: { serviceId: sv("deep-tissue-massage").id, productId: products["muscle-release-massage-oil"].id, quantity: 30, unit: "ml" } });

  // ── Delivery zones ──
  await db.deliveryZone.createMany({
    data: [
      { name: "Wuse, Maitama & Asokoro", areas: ["Wuse", "Wuse 2", "Maitama", "Asokoro", "Central Business District", "Garki", "Utako"], fee: 2500, eta: "Same or next working day", sort: 0 },
      { name: "Jabi, Gwarinpa & Life Camp", areas: ["Jabi", "Jahi", "Gwarinpa", "Life Camp", "Katampe", "Kado", "Mabushi", "Wuye"], fee: 3500, eta: "1 to 2 working days", sort: 1 },
      { name: "Lugbe, Apo & Kubwa", areas: ["Lugbe", "Apo", "Gudu", "Lokogoma", "Galadimawa", "Kubwa", "Karu", "Nyanya"], fee: 4500, eta: "1 to 2 working days", sort: 2 },
      { name: "Outer FCT", areas: ["Bwari", "Gwagwalada", "Kuje", "Mararaba", "Suleja", "Airport Road"], fee: 6000, eta: "2 to 3 working days", sort: 3 },
      { name: "Other states (Lagos, Kaduna, Port Harcourt…)", areas: ["Lagos", "Kaduna", "Port Harcourt", "Ibadan", "Enugu", "Kano", "Other"], fee: 9000, eta: "3 to 5 working days", sort: 4 },
    ],
  });

  // ── Skin Institute: courses and dates (placeholders until the founder confirms fees and dates) ──
  const inDays = (n) => { const d = new Date(Date.now() + n * 86400000); return dateKey(d); };
  const courseDefs = [
    {
      slug: "foundations-of-skin-care", title: "Foundations of Skin Care", level: "Beginner", duration: "4 weeks, Monday to Thursday", fee: 350000, deposit: 100000, image: IMG.facialTools,
      summary: "Start here: how skin works, skin types and concerns, and how to build a routine for a client.",
      description: "A hands-on introduction for anyone who wants to learn about skin, with no experience needed.\n\nYou will spend most of your time practising, with small classes so the founder can work with each student.",
      outcomes: ["Explain how skin works and what changes it", "Recognise common skin types and concerns", "Carry out a basic skin consultation", "Recommend a simple daily routine"],
      intakes: [[21, 49, "Mon to Thu, 10am to 3pm", 10], [77, 105, "Mon to Thu, 10am to 3pm", 10]],
    },
    {
      slug: "professional-facial-therapy", title: "Professional Facial Therapy", level: "Intermediate", duration: "6 weeks, Monday to Friday", fee: 550000, deposit: 150000, image: IMG.facialMask,
      summary: "Learn to give professional facials, from consultation and cleansing to massage, masks and aftercare.",
      description: "For students who have finished Foundations of Skin Care or already work in beauty.\n\nYou will practise every step of a professional facial on models in the clinic.",
      outcomes: ["Plan a facial from a skin consultation", "Cleanse, exfoliate and extract safely", "Give a facial massage", "Choose masks and products for each skin type", "Give clear aftercare advice"],
      intakes: [[35, 77, "Mon to Fri, 9am to 4pm", 8]],
    },
    {
      slug: "skin-analysis-masterclass", title: "Skin Analysis Masterclass", level: "One day", duration: "1 day", fee: 85000, deposit: null, image: IMG.facialCream,
      summary: "A focused day on reading skin: what to look for, what to ask and when to refer a client on.",
      description: "A one-day class for beauty professionals and keen beginners.\n\nBring a notebook; we provide everything else, including lunch.",
      outcomes: ["Read skin type and condition by sight and touch", "Ask the right consultation questions", "Know when to refer a client to a doctor"],
      intakes: [[12, null, "Saturday, 10am to 4pm", 12], [40, null, "Saturday, 10am to 4pm", 12]],
    },
  ];
  for (const [sort, c] of courseDefs.entries()) {
    const { intakes, ...data } = c;
    await db.course.create({
      data: {
        ...data,
        sort,
        intakes: { create: intakes.map(([start, end, schedule, seats]) => ({ startDate: lagos(inDays(start), "10:00"), endDate: end ? lagos(inDays(end), "15:00") : null, schedule, seats })) },
      },
    });
  }

  // ── Promotions ──
  await db.promotion.createMany({
    data: [
      { code: "WELCOME10", name: "10% off your first treatment", type: "PERCENT", value: 10, appliesTo: "SERVICES", firstVisitOnly: true },
      { code: "GLOW5K", name: "₦5,000 off products over ₦40,000", type: "FIXED", value: 5000, appliesTo: "PRODUCTS", minSpend: 40000 },
      { code: "FREEDELIVERY", name: "Free delivery on orders over ₦30,000", type: "FREE_DELIVERY", value: 0, appliesTo: "PRODUCTS", minSpend: 30000 },
    ],
  });

  // ── Content ──
  await db.banner.createMany({
    data: [
      { placement: "ANNOUNCEMENT", title: "First visit? Enjoy 10% off with code WELCOME10", ctaLabel: "Book now", ctaHref: "/book", sort: 0 },
      { placement: "HOME_OFFER", title: "Give the gift of calm", subtitle: "Digital gift cards delivered by WhatsApp or email on the date you choose.", ctaLabel: "Send a gift card", ctaHref: "/gift-cards", image: IMG.bottleTowel, sort: 0 },
      { placement: "HOME_OFFER", title: "Couples Retreat", subtitle: "Side-by-side aromatherapy massages in our private suite.", ctaLabel: "Book for two", ctaHref: "/book?package=couples-retreat", image: IMG.hotStones2, sort: 1 },
      { placement: "POPUP", title: "10% off your first visit", subtitle: "Join our list for wellness tips, early access to offers and 10% off your first treatment.", ctaLabel: "WELCOME10", sort: 0 },
    ],
  });
  await db.faq.createMany({ data: FAQS.map((f, i) => ({ ...f, sort: i })) });
  await db.page.createMany({ data: PAGES.map((p) => ({ ...p, seoDescription: p.summary })) });
  await db.testimonial.createMany({
    data: [
      { name: "Adaeze O.", detail: "Deep Tissue Massage", quote: "Tolu found knots I didn't know I had. I walked out two inches taller. Booking online took under a minute.", sort: 0 },
      { name: "Kunle A.", detail: "Hot Towel Shave", quote: "Best shave I've had in Abuja, no bumps, no irritation. The team is professional and the space is beautiful.", sort: 1 },
      { name: "Chioma & Dayo", detail: "Couples Retreat", quote: "We did the Couples Retreat for our anniversary. Calm, spotless, and the drinks afterwards were a lovely touch.", sort: 2 },
      { name: "Halima B.", detail: "Brightening Facial", quote: "After three facials with Ngozi my dark marks have faded more than a year of products managed alone.", sort: 3 },
      { name: "Temi F.", detail: "Prenatal Massage", quote: "At 30 weeks I could barely sleep. Amaka was so gentle and knowledgeable, I've booked again for next month.", sort: 4 },
      { name: "Bisola K.", detail: "Gel Manicure", quote: "Three weeks later and not a single chip. Funmi is an artist.", sort: 5 },
    ],
  });
  await db.galleryImage.createMany({
    data: [
      [IMG.poolLounge, "The courtyard plunge pool and lounge"],
      [IMG.bath, "A calm, light-filled bathing room"],
      [IMG.hotStones, "Hot stone massage"],
      [IMG.sauna, "Our cedar sauna"],
      [IMG.facialMask, "A brightening facial in progress"],
      [IMG.pedicure, "The spa pedicure"],
      [IMG.candle, "Reception, lit by our sandalwood candles"],
      [IMG.barber, "The men's grooming room"],
    ].map(([src, alt], i) => ({ src, alt, sort: i })),
  });

  // Published, verified reviews (from the old WhatsApp-era feedback, re-entered).
  const reviewSeed = [
    ["swedish-massage", "Ifeoma N.", 5, "Exactly what I needed", "Gentle, unhurried and so relaxing. I fell asleep halfway through."],
    ["swedish-massage", "Segun T.", 5, "First massage, won't be the last", "Explained everything, checked the pressure, and the room was beautiful."],
    ["deep-tissue-massage", "Adaeze O.", 5, "Knots gone", "Firm but never painful. My shoulders feel brand new."],
    ["deep-tissue-massage", "Rotimi A.", 4, "Strong and effective", "Great pressure. I was a bit sore the next day, as they warned, then felt fantastic."],
    ["hot-stone-massage", "Nneka U.", 5, "Pure bliss", "The warmth of the stones is something else. Worth every naira."],
    ["signature-glow-facial", "Halima B.", 5, "My skin is glowing", "Ngozi really understands melanin-rich skin. No irritation at all."],
    ["signature-glow-facial", "Joy E.", 5, "Lovely experience", "Customised to my skin and the facial massage was heavenly."],
    ["brightening-vitamin-c-facial", "Mariam S.", 5, "Visible results", "My dark marks are fading after just two sessions."],
    ["spa-pedicure", "Kemi O.", 5, "Feet like new", "That foot and calf massage is the best part of my month."],
    ["gel-manicure", "Bisola K.", 5, "No chips after 3 weeks", "Neat, quick and lasts forever."],
    ["hot-towel-shave-and-beard-sculpt", "Kunle A.", 5, "Closest shave ever", "No bumps at all. Ibrahim is meticulous."],
    ["prenatal-massage", "Temi F.", 5, "So gentle", "I felt completely safe and supported. Slept like a baby that night."],
  ];
  for (const [slug, authorName, rating, title, comment] of reviewSeed) {
    await db.review.create({ data: { serviceId: sv(slug).id, authorName, rating, title, comment, verified: true, status: "PUBLISHED" } });
  }
  for (const [slug, authorName, rating, comment] of [
    ["vitamin-c-glow-serum", "Ada M.", 5, "Brightened my skin within a month and doesn't oxidise. A staple now."],
    ["vitamin-c-glow-serum", "Precious I.", 4, "Lovely texture, slight tingle at first. Seeing results."],
    ["daily-defence-gel-cleanser", "Tunde L.", 5, "Finally a cleanser that doesn't leave my skin tight."],
    ["sandalwood-and-oud-candle", "Ruth A.", 5, "Smells exactly like the spa reception. Burns cleanly."],
    ["lavender-calm-pillow-mist", "Ngozi P.", 5, "I genuinely sleep better with this."],
    ["whipped-shea-body-butter", "Fatima Y.", 5, "Light, absorbs fast and my skin stays soft all day."],
    ["mineral-sun-shield-spf-50", "Bukola D.", 5, "No white cast on my dark skin at all. Finally!"],
  ]) {
    await db.review.create({ data: { productId: products[slug].id, authorName, rating, comment, verified: true, status: "PUBLISHED" } });
  }

  // Blog
  const bcats = {};
  for (const [i, c] of BLOG_CATEGORIES.entries()) bcats[c.slug] = await db.blogCategory.create({ data: { ...c, sort: i } });
  const authors = Object.fromEntries(Object.values(staff).map((s) => [s.slug, s]));
  for (const [i, p] of POSTS.entries()) {
    await db.blogPost.create({
      data: {
        title: p.title,
        slug: p.slug,
        excerpt: p.excerpt,
        body: p.body,
        coverImage: p.cover,
        coverAlt: p.title,
        authorId: authors[p.author]?.id,
        categoryId: bcats[p.category].id,
        status: "PUBLISHED",
        publishAt: new Date(Date.now() - (POSTS.length - i) * 5 * 86400000),
        readingMinutes: Math.max(2, Math.round(p.body.split(/\s+/).length / 220)),
        isFeatured: Boolean(p.featured),
        seoDescription: p.excerpt,
        services: { connect: p.services.map((s) => ({ id: sv(s).id })) },
        products: { connect: p.products.map((s) => ({ id: products[s].id })) },
      },
    });
  }

  console.log(`\n✓ Seeded: ${serviceDefs.length} treatments, ${pkgDefs.length} packages, ${productDefs.length} products, ${POSTS.length} posts, ${courseDefs.length} courses, ${team.length} therapists, ${shifts.length} roster entries.`);
  console.log(`\n  Staff accounts (sign in through the Internal ops platform)`);
  console.log(`    owner@rejuvenatingspa.ng   (Owner)`);
  console.log(`    editor@rejuvenatingspa.ng  (Content editor)`);
  console.log(`    desk@rejuvenatingspa.ng    (Front desk)`);
  console.log(`    password: ${process.env.SEED_ADMIN_PASSWORD ? "(from SEED_ADMIN_PASSWORD)" : adminPassword}  ← change before going live\n`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
