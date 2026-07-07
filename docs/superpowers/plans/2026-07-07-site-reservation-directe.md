# Site de réservation directe — Plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construire un site Next.js bilingue (FR/EN) qui présente 2 appartements, reçoit des demandes de réservation, permet à LO d'accepter/refuser via un panneau admin, génère un lien de paiement Stripe unique après acceptation, et synchronise le calendrier avec Airbnb/Booking via iCal.

**Architecture:** Application Next.js (App Router) monolithique. Frontend et API routes dans le même repo. PostgreSQL via Prisma. Auth admin par session (mot de passe unique env var). Stripe Checkout Sessions créées à la volée. Job cron pour sync iCal. Emails via Resend.

**Tech Stack:** Next.js 15 (App Router, TypeScript), Prisma + PostgreSQL, Stripe, Resend, Tailwind CSS, next-intl (i18n), node-ical (parsing iCal), ical-generator (export iCal), Vercel (déploiement).

---

## Structure des fichiers

```
Website/
├── prisma/
│   ├── schema.prisma          # Modèles Appartement, Demande, DateBloquee
│   └── seed.ts                # Seed 2 apparts de démo
├── src/
│   ├── app/
│   │   ├── [locale]/
│   │   │   ├── layout.tsx     # Layout bilingue + header FR/EN switcher
│   │   │   ├── page.tsx       # Accueil : 2 vignettes apparts
│   │   │   ├── appartement/[slug]/page.tsx  # Page appart : galerie, calendrier, formulaire
│   │   │   └── confirmation/page.tsx        # Accusé demande envoyée
│   │   ├── admin/
│   │   │   ├── login/page.tsx     # Formulaire mot de passe
│   │   │   ├── layout.tsx         # Protection auth
│   │   │   ├── page.tsx           # Liste des demandes + boutons Accepter/Refuser
│   │   │   └── calendrier/page.tsx # Vue calendrier des 2 apparts
│   │   ├── api/
│   │   │   ├── demandes/route.ts              # POST : créer demande
│   │   │   ├── demandes/[id]/accepter/route.ts # POST : accepter (crée Stripe session)
│   │   │   ├── demandes/[id]/refuser/route.ts  # POST : refuser
│   │   │   ├── disponibilites/[slug]/route.ts  # GET : dates bloquées par appart
│   │   │   ├── ical/[slug]/route.ts            # GET : export iCal du site
│   │   │   ├── cron/sync-ical/route.ts         # GET : job sync (Vercel Cron)
│   │   │   ├── stripe/webhook/route.ts         # POST : webhook Stripe
│   │   │   └── auth/login/route.ts             # POST : login admin
│   ├── lib/
│   │   ├── db.ts              # Client Prisma singleton
│   │   ├── auth.ts            # Vérif session admin (cookie)
│   │   ├── stripe.ts          # Client Stripe + createCheckoutSession()
│   │   ├── email.ts           # Client Resend + templates
│   │   ├── ical-import.ts     # Parse iCal externes → DateBloquee
│   │   ├── ical-export.ts     # Génère iCal du site
│   │   └── dates.ts           # Helpers dispo (chevauchements, plages)
│   ├── components/
│   │   ├── ApartmentCard.tsx
│   │   ├── AvailabilityCalendar.tsx  # Calendrier lecture-seule
│   │   ├── RequestForm.tsx           # Formulaire demande
│   │   ├── LanguageSwitcher.tsx
│   │   └── admin/DemandeRow.tsx
│   ├── i18n/
│   │   ├── fr.json
│   │   └── en.json
│   └── middleware.ts          # next-intl routing + admin guard
├── tests/
│   ├── dates.test.ts
│   ├── ical-import.test.ts
│   ├── ical-export.test.ts
│   └── e2e/
│       ├── demande-flow.spec.ts
│       └── admin-flow.spec.ts
├── .env.example
├── package.json
├── next.config.ts
├── tsconfig.json
├── tailwind.config.ts
├── playwright.config.ts
├── vitest.config.ts
└── README.md
```

---

## Task 1 : Setup projet Next.js + TypeScript + Tailwind

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `.gitignore`, `.env.example`
- Create: `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`

- [ ] **Step 1: Scaffold Next.js**

```bash
cd C:/Users/edwar/Desktop/Website
npx create-next-app@latest . --typescript --tailwind --app --eslint --src-dir --import-alias "@/*" --no-turbopack --use-npm
```

Choisir : oui à tout par défaut. Accepter la fusion si demandé (existing files).

- [ ] **Step 2: Vérifier le build**

```bash
npm run build
```

Expected: build succeeds, no errors.

- [ ] **Step 3: Créer `.env.example`**

```
DATABASE_URL="postgresql://user:pass@host:5432/db?sslmode=require"
ADMIN_PASSWORD="change-me"
SESSION_SECRET="generate-a-32-char-random-string"
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
RESEND_API_KEY="re_..."
ADMIN_EMAIL="edwardmariage@gmail.com"
CRON_SECRET="generate-a-random-string"
SITE_URL="http://localhost:3000"
```

- [ ] **Step 4: Ajouter `.env` à `.gitignore`** (déjà là par défaut, vérifier)

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Next.js + Tailwind + TypeScript"
```

---

## Task 2 : Prisma + schéma base de données

**Files:**
- Create: `prisma/schema.prisma`, `src/lib/db.ts`, `prisma/seed.ts`

- [ ] **Step 1: Installer Prisma**

```bash
npm install prisma @prisma/client
npm install -D tsx
npx prisma init
```

- [ ] **Step 2: Écrire le schéma dans `prisma/schema.prisma`**

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Appartement {
  id            String         @id @default(cuid())
  slug          String         @unique
  nomFr         String
  nomEn         String
  descriptionFr String
  descriptionEn String
  equipementsFr String[]
  equipementsEn String[]
  photos        String[]
  prixParNuit   Int            // en centimes EUR
  icalAirbnb    String?
  icalBooking   String?
  demandes      Demande[]
  datesBloquees DateBloquee[]
  creeLe        DateTime       @default(now())
}

enum StatutDemande {
  EN_ATTENTE
  REFUSEE
  ACCEPTEE_ATTENTE_PAIEMENT
  PAYEE_CONFIRMEE
  EXPIREE
}

model Demande {
  id                  String        @id @default(cuid())
  appartement         Appartement   @relation(fields: [appartementId], references: [id])
  appartementId       String
  nomClient           String
  emailClient         String
  telephoneClient     String?
  dateArrivee         DateTime
  dateDepart          DateTime
  nbPersonnes         Int
  message             String?
  montant             Int           // centimes EUR
  statut              StatutDemande @default(EN_ATTENTE)
  stripeSessionId     String?       @unique
  dateExpirationLien  DateTime?
  creeLe              DateTime      @default(now())
  miseAJour           DateTime      @updatedAt

  @@index([appartementId, dateArrivee])
}

enum SourceBlocage {
  AIRBNB
  BOOKING
  DIRECT
  MANUEL
}

model DateBloquee {
  id            String        @id @default(cuid())
  appartement   Appartement   @relation(fields: [appartementId], references: [id])
  appartementId String
  date          DateTime      @db.Date
  source        SourceBlocage
  demandeId     String?

  @@unique([appartementId, date])
  @@index([appartementId, date])
}
```

- [ ] **Step 3: Créer `src/lib/db.ts` (singleton Prisma)**

```typescript
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
export const db = globalForPrisma.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
```

- [ ] **Step 4: Créer `prisma/seed.ts`**

```typescript
import { PrismaClient } from "@prisma/client";
const db = new PrismaClient();

async function main() {
  await db.appartement.upsert({
    where: { slug: "appart-1" },
    update: {},
    create: {
      slug: "appart-1",
      nomFr: "Appartement 1",
      nomEn: "Apartment 1",
      descriptionFr: "Description FR à remplir.",
      descriptionEn: "EN description to fill.",
      equipementsFr: ["Wi-Fi", "Cuisine équipée"],
      equipementsEn: ["Wi-Fi", "Kitchen"],
      photos: [],
      prixParNuit: 10000,
    },
  });
  await db.appartement.upsert({
    where: { slug: "appart-2" },
    update: {},
    create: {
      slug: "appart-2",
      nomFr: "Appartement 2",
      nomEn: "Apartment 2",
      descriptionFr: "Description FR à remplir.",
      descriptionEn: "EN description to fill.",
      equipementsFr: ["Wi-Fi", "Parking"],
      equipementsEn: ["Wi-Fi", "Parking"],
      photos: [],
      prixParNuit: 12000,
    },
  });
}
main().finally(() => db.$disconnect());
```

Ajouter dans `package.json` :

```json
"prisma": { "seed": "tsx prisma/seed.ts" }
```

- [ ] **Step 5: Créer DB Neon gratuite (manuel) + `.env`**

Aller sur neon.tech, créer projet, copier `DATABASE_URL` dans `.env`.

- [ ] **Step 6: Migrer + seed**

```bash
npx prisma migrate dev --name init
npx prisma db seed
```

Expected: tables créées, 2 apparts insérés.

- [ ] **Step 7: Commit**

```bash
git add prisma src/lib/db.ts package.json package-lock.json
git commit -m "feat: prisma schema + seed 2 apparts"
```

---

## Task 3 : Vitest + helpers dates + tests

**Files:**
- Create: `vitest.config.ts`, `src/lib/dates.ts`, `tests/dates.test.ts`

- [ ] **Step 1: Installer Vitest**

```bash
npm install -D vitest @vitest/ui
```

Ajouter dans `package.json` : `"test": "vitest run"`, `"test:watch": "vitest"`.

- [ ] **Step 2: Créer `vitest.config.ts`**

```typescript
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";
export default defineConfig({
  test: { environment: "node", globals: true, include: ["tests/**/*.test.ts"] },
});
```

```bash
npm install -D vite-tsconfig-paths
```

- [ ] **Step 3: Écrire tests d'abord dans `tests/dates.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { rangeToDays, plagesSeChevauchent, contientDateBloquee } from "@/lib/dates";

describe("rangeToDays", () => {
  it("retourne jours entre arrivée incluse et départ exclu", () => {
    const days = rangeToDays(new Date("2026-08-01"), new Date("2026-08-04"));
    expect(days.map(d => d.toISOString().slice(0,10))).toEqual([
      "2026-08-01", "2026-08-02", "2026-08-03"
    ]);
  });
});

describe("plagesSeChevauchent", () => {
  it("détecte chevauchement", () => {
    expect(plagesSeChevauchent(
      new Date("2026-08-01"), new Date("2026-08-05"),
      new Date("2026-08-03"), new Date("2026-08-07")
    )).toBe(true);
  });
  it("pas de chevauchement quand contigu (départ = arrivée)", () => {
    expect(plagesSeChevauchent(
      new Date("2026-08-01"), new Date("2026-08-05"),
      new Date("2026-08-05"), new Date("2026-08-10")
    )).toBe(false);
  });
});

describe("contientDateBloquee", () => {
  it("true si une date bloquée est dans la plage", () => {
    const bloquees = [new Date("2026-08-03")];
    expect(contientDateBloquee(
      new Date("2026-08-01"), new Date("2026-08-05"), bloquees
    )).toBe(true);
  });
  it("false si aucune date bloquée dans la plage", () => {
    const bloquees = [new Date("2026-09-01")];
    expect(contientDateBloquee(
      new Date("2026-08-01"), new Date("2026-08-05"), bloquees
    )).toBe(false);
  });
});
```

- [ ] **Step 4: Lancer test → FAIL**

```bash
npm test
```

Expected: FAIL, module `@/lib/dates` not found.

- [ ] **Step 5: Implémenter `src/lib/dates.ts`**

```typescript
export function rangeToDays(arrivee: Date, depart: Date): Date[] {
  const days: Date[] = [];
  const cur = new Date(arrivee);
  cur.setUTCHours(0, 0, 0, 0);
  const end = new Date(depart);
  end.setUTCHours(0, 0, 0, 0);
  while (cur < end) {
    days.push(new Date(cur));
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return days;
}

export function plagesSeChevauchent(
  a1: Date, d1: Date, a2: Date, d2: Date
): boolean {
  return a1 < d2 && a2 < d1;
}

export function contientDateBloquee(
  arrivee: Date, depart: Date, bloquees: Date[]
): boolean {
  const days = rangeToDays(arrivee, depart);
  const bloqueesStr = new Set(bloquees.map(d => d.toISOString().slice(0, 10)));
  return days.some(d => bloqueesStr.has(d.toISOString().slice(0, 10)));
}

export function nuitsEntre(arrivee: Date, depart: Date): number {
  return rangeToDays(arrivee, depart).length;
}
```

- [ ] **Step 6: Test PASS**

```bash
npm test
```

Expected: 4 tests passing.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: helpers dates + tests"
```

---

## Task 4 : i18n FR/EN avec next-intl

**Files:**
- Create: `src/i18n/fr.json`, `src/i18n/en.json`, `src/i18n/config.ts`, `src/middleware.ts`, `src/i18n/request.ts`
- Modify: `src/app/layout.tsx` → déplacer sous `src/app/[locale]/layout.tsx`
- Create: `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`
- Create: `src/components/LanguageSwitcher.tsx`

- [ ] **Step 1: Installer next-intl**

```bash
npm install next-intl
```

- [ ] **Step 2: Config `src/i18n/config.ts`**

```typescript
export const locales = ["fr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fr";
```

- [ ] **Step 3: Créer `src/i18n/fr.json`**

```json
{
  "home": {
    "title": "Nos appartements",
    "subtitle": "Réservez en direct, sans commission."
  },
  "apartment": {
    "book": "Faire une demande",
    "priceNight": "€/nuit",
    "amenities": "Équipements"
  },
  "form": {
    "name": "Nom", "email": "Email", "phone": "Téléphone",
    "arrival": "Arrivée", "departure": "Départ",
    "people": "Nombre de personnes", "message": "Message",
    "submit": "Envoyer la demande"
  },
  "confirmation": {
    "title": "Demande envoyée",
    "body": "Vous recevrez une réponse par email rapidement."
  }
}
```

- [ ] **Step 4: Créer `src/i18n/en.json`** (mêmes clés en anglais)

```json
{
  "home": {
    "title": "Our apartments",
    "subtitle": "Book direct, no commission."
  },
  "apartment": {
    "book": "Send request",
    "priceNight": "€/night",
    "amenities": "Amenities"
  },
  "form": {
    "name": "Name", "email": "Email", "phone": "Phone",
    "arrival": "Check-in", "departure": "Check-out",
    "people": "Number of guests", "message": "Message",
    "submit": "Send request"
  },
  "confirmation": {
    "title": "Request sent",
    "body": "You will receive an answer by email shortly."
  }
}
```

- [ ] **Step 5: Créer `src/middleware.ts`**

```typescript
import createMiddleware from "next-intl/middleware";
import { locales, defaultLocale } from "@/i18n/config";

export default createMiddleware({
  locales: [...locales],
  defaultLocale,
  localePrefix: "always",
});

export const config = {
  matcher: ["/((?!api|_next|.*\\..*).*)"],
};
```

- [ ] **Step 6: Créer `src/i18n/request.ts`**

```typescript
import { getRequestConfig } from "next-intl/server";
import { locales, defaultLocale } from "./config";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !locales.includes(locale as any)) locale = defaultLocale;
  return { locale, messages: (await import(`./${locale}.json`)).default };
});
```

- [ ] **Step 7: Modifier `next.config.ts`**

```typescript
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
const nextConfig: NextConfig = {};
export default withNextIntl(nextConfig);
```

- [ ] **Step 8: Déplacer layout sous `[locale]`**

Supprimer `src/app/page.tsx` original. Créer `src/app/[locale]/layout.tsx` :

```typescript
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import "../globals.css";
import LanguageSwitcher from "@/components/LanguageSwitcher";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const messages = await getMessages();
  return (
    <html lang={locale}>
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        <NextIntlClientProvider messages={messages} locale={locale}>
          <header className="border-b p-4 flex justify-between">
            <a href={`/${locale}`} className="font-semibold">Réservation directe</a>
            <LanguageSwitcher />
          </header>
          <main className="max-w-5xl mx-auto p-6">{children}</main>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 9: `src/components/LanguageSwitcher.tsx`**

```typescript
"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function LanguageSwitcher() {
  const pathname = usePathname();
  const swap = (target: "fr" | "en") =>
    pathname.replace(/^\/(fr|en)/, `/${target}`) || `/${target}`;
  return (
    <nav className="flex gap-2 text-sm">
      <Link href={swap("fr")}>FR</Link>
      <span>/</span>
      <Link href={swap("en")}>EN</Link>
    </nav>
  );
}
```

- [ ] **Step 10: `src/app/[locale]/page.tsx` (accueil stub)**

```typescript
import { useTranslations } from "next-intl";

export default function Home() {
  const t = useTranslations("home");
  return (
    <div>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-neutral-600 mt-2">{t("subtitle")}</p>
    </div>
  );
}
```

Supprimer `src/app/layout.tsx` racine si existe encore.

- [ ] **Step 11: Vérifier**

```bash
npm run dev
```

Ouvrir `http://localhost:3000/fr` et `http://localhost:3000/en`. Voir titres FR/EN. Bouton FR/EN bascule.

- [ ] **Step 12: Commit**

```bash
git add -A
git commit -m "feat: i18n FR/EN avec next-intl + language switcher"
```

---

## Task 5 : Accueil avec vignettes des 2 apparts

**Files:**
- Create: `src/components/ApartmentCard.tsx`
- Modify: `src/app/[locale]/page.tsx`

- [ ] **Step 1: `src/components/ApartmentCard.tsx`**

```typescript
import Link from "next/link";

type Props = {
  slug: string;
  nom: string;
  descriptionCourte: string;
  photo?: string;
  prixParNuit: number;
  locale: string;
  labelBook: string;
  suffixPrix: string;
};

export default function ApartmentCard({
  slug, nom, descriptionCourte, photo, prixParNuit, locale, labelBook, suffixPrix,
}: Props) {
  return (
    <Link
      href={`/${locale}/appartement/${slug}`}
      className="block border rounded-lg overflow-hidden hover:shadow-lg transition"
    >
      <div className="aspect-video bg-neutral-200">
        {photo && <img src={photo} alt={nom} className="w-full h-full object-cover" />}
      </div>
      <div className="p-4">
        <h2 className="font-semibold text-lg">{nom}</h2>
        <p className="text-sm text-neutral-600 mt-1 line-clamp-2">{descriptionCourte}</p>
        <div className="mt-3 flex justify-between items-center">
          <span className="font-medium">{(prixParNuit / 100).toFixed(2)} {suffixPrix}</span>
          <span className="text-sm text-blue-600">{labelBook} →</span>
        </div>
      </div>
    </Link>
  );
}
```

- [ ] **Step 2: Modifier `src/app/[locale]/page.tsx`**

```typescript
import { db } from "@/lib/db";
import ApartmentCard from "@/components/ApartmentCard";
import { getTranslations } from "next-intl/server";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const tA = await getTranslations({ locale, namespace: "apartment" });
  const apparts = await db.appartement.findMany({ orderBy: { creeLe: "asc" } });

  return (
    <div>
      <h1 className="text-3xl font-bold">{t("title")}</h1>
      <p className="text-neutral-600 mt-2 mb-8">{t("subtitle")}</p>
      <div className="grid md:grid-cols-2 gap-6">
        {apparts.map(a => (
          <ApartmentCard
            key={a.id}
            slug={a.slug}
            nom={locale === "fr" ? a.nomFr : a.nomEn}
            descriptionCourte={locale === "fr" ? a.descriptionFr : a.descriptionEn}
            photo={a.photos[0]}
            prixParNuit={a.prixParNuit}
            locale={locale}
            labelBook={tA("book")}
            suffixPrix={tA("priceNight")}
          />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Vérifier `npm run dev`** → voir 2 vignettes.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: accueil avec vignettes des apparts"
```

---

## Task 6 : API disponibilités + endpoint GET

**Files:**
- Create: `src/app/api/disponibilites/[slug]/route.ts`

- [ ] **Step 1: Route API**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) return NextResponse.json({ error: "not found" }, { status: 404 });

  const now = new Date();
  const dansUnAn = new Date();
  dansUnAn.setFullYear(now.getFullYear() + 1);

  const bloquees = await db.dateBloquee.findMany({
    where: {
      appartementId: appart.id,
      date: { gte: now, lte: dansUnAn },
    },
    select: { date: true },
  });

  return NextResponse.json({
    dates: bloquees.map(b => b.date.toISOString().slice(0, 10)),
  });
}
```

- [ ] **Step 2: Tester manuellement**

```bash
curl http://localhost:3000/api/disponibilites/appart-1
```

Expected: `{"dates":[]}` (aucune date bloquée pour l'instant).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat: API disponibilités par appartement"
```

---

## Task 7 : Page appartement + calendrier lecture-seule

**Files:**
- Create: `src/components/AvailabilityCalendar.tsx`
- Create: `src/app/[locale]/appartement/[slug]/page.tsx`

- [ ] **Step 1: Installer date-fns**

```bash
npm install date-fns
```

- [ ] **Step 2: `src/components/AvailabilityCalendar.tsx`**

```typescript
"use client";
import { useEffect, useState } from "react";
import {
  addMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, format, isSameMonth, isBefore, startOfDay,
} from "date-fns";

type Props = { slug: string; onSelect?: (arrivee: Date, depart: Date) => void };

export default function AvailabilityCalendar({ slug, onSelect }: Props) {
  const [bloquees, setBloquees] = useState<Set<string>>(new Set());
  const [monthOffset, setMonthOffset] = useState(0);
  const [arrivee, setArrivee] = useState<Date | null>(null);
  const [depart, setDepart] = useState<Date | null>(null);

  useEffect(() => {
    fetch(`/api/disponibilites/${slug}`)
      .then(r => r.json())
      .then(d => setBloquees(new Set(d.dates)));
  }, [slug]);

  const today = startOfDay(new Date());
  const cursor = addMonths(today, monthOffset);
  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart, { weekStartsOn: 1 });
  const gridEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const isBlocked = (d: Date) => bloquees.has(format(d, "yyyy-MM-dd"));
  const isPast = (d: Date) => isBefore(d, today);

  const handleClick = (d: Date) => {
    if (isPast(d) || isBlocked(d)) return;
    if (!arrivee || (arrivee && depart)) {
      setArrivee(d); setDepart(null);
    } else if (isBefore(arrivee, d)) {
      setDepart(d);
      onSelect?.(arrivee, d);
    } else {
      setArrivee(d); setDepart(null);
    }
  };

  const inRange = (d: Date) => arrivee && depart && d >= arrivee && d < depart;

  return (
    <div className="border rounded p-4">
      <div className="flex justify-between mb-3">
        <button onClick={() => setMonthOffset(m => Math.max(0, m - 1))}>←</button>
        <div className="font-medium">{format(cursor, "MMMM yyyy")}</div>
        <button onClick={() => setMonthOffset(m => m + 1)}>→</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs text-center text-neutral-500 mb-1">
        {["L","M","M","J","V","S","D"].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map(d => {
          const blocked = isBlocked(d) || isPast(d);
          const selected = arrivee && format(d, "yyyy-MM-dd") === format(arrivee, "yyyy-MM-dd");
          const range = inRange(d);
          return (
            <button
              key={d.toISOString()}
              onClick={() => handleClick(d)}
              disabled={blocked}
              className={`
                aspect-square text-sm rounded
                ${!isSameMonth(d, cursor) ? "text-neutral-300" : ""}
                ${blocked ? "bg-neutral-100 text-neutral-400 line-through cursor-not-allowed" : "hover:bg-blue-100"}
                ${selected ? "bg-blue-600 text-white" : ""}
                ${range ? "bg-blue-200" : ""}
              `}
            >
              {format(d, "d")}
            </button>
          );
        })}
      </div>
      {arrivee && depart && (
        <div className="mt-3 text-sm">
          {format(arrivee, "yyyy-MM-dd")} → {format(depart, "yyyy-MM-dd")}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: `src/app/[locale]/appartement/[slug]/page.tsx`**

```typescript
import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import RequestForm from "@/components/RequestForm";
import AvailabilityCalendar from "@/components/AvailabilityCalendar";

export default async function AppartPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) notFound();
  const tA = await getTranslations({ locale, namespace: "apartment" });

  const nom = locale === "fr" ? appart.nomFr : appart.nomEn;
  const desc = locale === "fr" ? appart.descriptionFr : appart.descriptionEn;
  const equip = locale === "fr" ? appart.equipementsFr : appart.equipementsEn;

  return (
    <div className="grid md:grid-cols-2 gap-8">
      <div>
        <div className="aspect-video bg-neutral-200 mb-4 rounded overflow-hidden">
          {appart.photos[0] && (
            <img src={appart.photos[0]} alt={nom} className="w-full h-full object-cover" />
          )}
        </div>
        <h1 className="text-2xl font-bold">{nom}</h1>
        <p className="mt-2 text-neutral-700">{desc}</p>
        <h2 className="font-semibold mt-6">{tA("amenities")}</h2>
        <ul className="list-disc pl-5 mt-2">
          {equip.map((e, i) => <li key={i}>{e}</li>)}
        </ul>
        <p className="mt-4 font-medium">
          {(appart.prixParNuit / 100).toFixed(2)} {tA("priceNight")}
        </p>
      </div>
      <div>
        <RequestForm
          slug={slug}
          appartementId={appart.id}
          prixParNuit={appart.prixParNuit}
          locale={locale}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Stub `src/components/RequestForm.tsx` (formulaire réel dans Task 8)**

```typescript
"use client";
import AvailabilityCalendar from "./AvailabilityCalendar";
import { useState } from "react";

export default function RequestForm({
  slug, appartementId, prixParNuit, locale,
}: {
  slug: string; appartementId: string; prixParNuit: number; locale: string;
}) {
  const [dates, setDates] = useState<{ a: Date; d: Date } | null>(null);
  return (
    <div>
      <AvailabilityCalendar slug={slug} onSelect={(a, d) => setDates({ a, d })} />
      {dates && <div className="mt-4 text-sm">Dates sélectionnées</div>}
    </div>
  );
}
```

- [ ] **Step 5: Vérifier `npm run dev`** → naviguer sur `/fr/appartement/appart-1`, voir calendrier.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: page appartement + calendrier lecture-seule"
```

---

## Task 8 : Formulaire de demande + API POST

**Files:**
- Create: `src/app/api/demandes/route.ts`
- Create: `src/app/[locale]/confirmation/page.tsx`
- Modify: `src/components/RequestForm.tsx`

- [ ] **Step 1: Écrire `src/app/api/demandes/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { contientDateBloquee, nuitsEntre } from "@/lib/dates";
import { z } from "zod";

const schema = z.object({
  appartementId: z.string(),
  nomClient: z.string().min(1),
  emailClient: z.string().email(),
  telephoneClient: z.string().optional(),
  dateArrivee: z.string(),
  dateDepart: z.string(),
  nbPersonnes: z.number().int().min(1).max(20),
  message: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const body = await req.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "invalid", details: parsed.error.issues }, { status: 400 });
  }
  const d = parsed.data;
  const arrivee = new Date(d.dateArrivee);
  const depart = new Date(d.dateDepart);
  if (!(arrivee < depart)) {
    return NextResponse.json({ error: "dates invalides" }, { status: 400 });
  }
  const appart = await db.appartement.findUnique({ where: { id: d.appartementId } });
  if (!appart) return NextResponse.json({ error: "appart introuvable" }, { status: 404 });

  const bloquees = await db.dateBloquee.findMany({
    where: {
      appartementId: appart.id,
      date: { gte: arrivee, lt: depart },
    },
    select: { date: true },
  });
  if (contientDateBloquee(arrivee, depart, bloquees.map(b => b.date))) {
    return NextResponse.json({ error: "dates non disponibles" }, { status: 409 });
  }

  const nuits = nuitsEntre(arrivee, depart);
  const montant = nuits * appart.prixParNuit;

  const demande = await db.demande.create({
    data: {
      appartementId: appart.id,
      nomClient: d.nomClient,
      emailClient: d.emailClient,
      telephoneClient: d.telephoneClient,
      dateArrivee: arrivee,
      dateDepart: depart,
      nbPersonnes: d.nbPersonnes,
      message: d.message,
      montant,
    },
  });

  // Email admin (implémenté en Task 10). Pour l'instant, log.
  console.log("[DEMANDE] Nouvelle demande", demande.id);

  return NextResponse.json({ ok: true, id: demande.id });
}
```

Installer zod :

```bash
npm install zod
```

- [ ] **Step 2: Réécrire `src/components/RequestForm.tsx`**

```typescript
"use client";
import AvailabilityCalendar from "./AvailabilityCalendar";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";

export default function RequestForm({
  slug, appartementId, prixParNuit, locale,
}: {
  slug: string; appartementId: string; prixParNuit: number; locale: string;
}) {
  const t = useTranslations("form");
  const router = useRouter();
  const [dates, setDates] = useState<{ a: Date; d: Date } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!dates) { setError("Sélectionnez des dates"); return; }
    setLoading(true); setError(null);
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/demandes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        appartementId,
        nomClient: fd.get("nomClient"),
        emailClient: fd.get("emailClient"),
        telephoneClient: fd.get("telephoneClient") || undefined,
        dateArrivee: dates.a.toISOString().slice(0, 10),
        dateDepart: dates.d.toISOString().slice(0, 10),
        nbPersonnes: Number(fd.get("nbPersonnes")),
        message: fd.get("message") || undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const j = await res.json();
      setError(j.error ?? "Erreur");
      return;
    }
    router.push(`/${locale}/confirmation`);
  }

  const nuits = dates ? Math.ceil((dates.d.getTime() - dates.a.getTime()) / 86400000) : 0;
  const total = nuits * prixParNuit;

  return (
    <div>
      <AvailabilityCalendar slug={slug} onSelect={(a, d) => setDates({ a, d })} />
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input name="nomClient" placeholder={t("name")} required className="w-full border p-2 rounded" />
        <input name="emailClient" type="email" placeholder={t("email")} required className="w-full border p-2 rounded" />
        <input name="telephoneClient" placeholder={t("phone")} className="w-full border p-2 rounded" />
        <input name="nbPersonnes" type="number" min="1" max="20" defaultValue="2" placeholder={t("people")} required className="w-full border p-2 rounded" />
        <textarea name="message" placeholder={t("message")} className="w-full border p-2 rounded" rows={3} />
        {dates && (
          <div className="text-sm bg-blue-50 p-2 rounded">
            {nuits} × {(prixParNuit / 100).toFixed(2)} € = <strong>{(total / 100).toFixed(2)} €</strong>
          </div>
        )}
        {error && <div className="text-red-600 text-sm">{error}</div>}
        <button
          disabled={loading}
          className="w-full bg-blue-600 text-white p-2 rounded disabled:opacity-50"
        >
          {loading ? "..." : t("submit")}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: `src/app/[locale]/confirmation/page.tsx`**

```typescript
import { getTranslations } from "next-intl/server";

export default async function Confirmation({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "confirmation" });
  return (
    <div className="max-w-md mx-auto text-center py-16">
      <h1 className="text-2xl font-bold">{t("title")}</h1>
      <p className="mt-3 text-neutral-700">{t("body")}</p>
    </div>
  );
}
```

- [ ] **Step 4: Test manuel** — envoyer une demande, voir création DB via Prisma Studio :

```bash
npx prisma studio
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: formulaire demande + endpoint POST"
```

---

## Task 9 : Auth admin par mot de passe

**Files:**
- Create: `src/lib/auth.ts`, `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`
- Create: `src/app/admin/login/page.tsx`
- Create: `src/app/admin/layout.tsx`, `src/app/admin/page.tsx` (stub)

- [ ] **Step 1: Installer jose**

```bash
npm install jose
```

- [ ] **Step 2: `src/lib/auth.ts`**

```typescript
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const encoder = new TextEncoder();
const secret = () => encoder.encode(process.env.SESSION_SECRET!);
const COOKIE = "admin-session";

export async function createSession() {
  const token = await new SignJWT({ admin: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  try {
    await jwtVerify(token, secret());
    return true;
  } catch { return false; }
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}
```

- [ ] **Step 3: `src/app/api/auth/login/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { createSession } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { password } = await req.json();
  if (password !== process.env.ADMIN_PASSWORD) {
    return NextResponse.json({ error: "mauvais mot de passe" }, { status: 401 });
  }
  await createSession();
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 4: `src/app/api/auth/logout/route.ts`**

```typescript
import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
export async function POST() {
  await destroySession();
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 5: `src/app/admin/login/page.tsx`**

```typescript
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function AdminLogin() {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [err, setErr] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    if (!res.ok) { setErr("Mot de passe invalide"); return; }
    router.push("/admin");
  }
  return (
    <div className="max-w-sm mx-auto py-16">
      <h1 className="text-xl font-bold mb-4">Admin</h1>
      <form onSubmit={submit} className="space-y-3">
        <input
          type="password"
          value={pw}
          onChange={e => setPw(e.target.value)}
          className="w-full border p-2 rounded"
          placeholder="Mot de passe"
        />
        {err && <div className="text-red-600 text-sm">{err}</div>}
        <button className="w-full bg-blue-600 text-white p-2 rounded">Entrer</button>
      </form>
    </div>
  );
}
```

- [ ] **Step 6: `src/app/admin/layout.tsx`**

```typescript
import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import "../globals.css";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        <main className="max-w-6xl mx-auto p-6">{children}</main>
      </body>
    </html>
  );
}
```

- [ ] **Step 7: Créer helper server-side guard dans layout `admin/page.tsx`**

```typescript
import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function AdminHome() {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <div>
      <h1 className="text-2xl font-bold">Panneau admin</h1>
      <p className="text-neutral-600 mt-2">Bienvenue.</p>
    </div>
  );
}
```

- [ ] **Step 8: Test manuel**

Aller `/admin`, redirigé sur login. Entrer mot de passe. Arriver sur admin.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: auth admin par mot de passe (session JWT)"
```

---

## Task 10 : Emails Resend + notification admin sur nouvelle demande

**Files:**
- Create: `src/lib/email.ts`
- Modify: `src/app/api/demandes/route.ts`

- [ ] **Step 1: Installer Resend**

```bash
npm install resend
```

- [ ] **Step 2: `src/lib/email.ts`**

```typescript
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = "reservation@onboarding.resend.dev"; // remplacer par domaine vérifié en prod

export async function envoyerEmailAdminNouvelleDemande(demande: {
  id: string;
  nomClient: string;
  emailClient: string;
  dateArrivee: Date;
  dateDepart: Date;
  montant: number;
  nomAppart: string;
}) {
  await resend.emails.send({
    from: FROM,
    to: process.env.ADMIN_EMAIL!,
    subject: `Nouvelle demande — ${demande.nomAppart}`,
    html: `
      <p>Nouvelle demande de <strong>${demande.nomClient}</strong> (${demande.emailClient}).</p>
      <p>Appart : ${demande.nomAppart}</p>
      <p>Du ${demande.dateArrivee.toISOString().slice(0,10)} au ${demande.dateDepart.toISOString().slice(0,10)}</p>
      <p>Montant : ${(demande.montant/100).toFixed(2)} €</p>
      <p><a href="${process.env.SITE_URL}/admin">Ouvrir l'admin</a></p>
    `,
  });
}

export async function envoyerEmailAcceptation(dest: string, opts: {
  nomClient: string; nomAppart: string; lienPaiement: string;
  arrivee: Date; depart: Date; montant: number; expirationLien: Date;
}) {
  await resend.emails.send({
    from: FROM,
    to: dest,
    subject: `Votre réservation — ${opts.nomAppart}`,
    html: `
      <p>Bonjour ${opts.nomClient},</p>
      <p>Votre demande est acceptée pour <strong>${opts.nomAppart}</strong> du ${opts.arrivee.toISOString().slice(0,10)} au ${opts.depart.toISOString().slice(0,10)}.</p>
      <p>Montant : <strong>${(opts.montant/100).toFixed(2)} €</strong></p>
      <p><a href="${opts.lienPaiement}">Payer en ligne</a></p>
      <p>Ce lien expire le ${opts.expirationLien.toISOString().slice(0,10)}.</p>
    `,
  });
}

export async function envoyerEmailRefus(dest: string, opts: {
  nomClient: string; nomAppart: string;
}) {
  await resend.emails.send({
    from: FROM,
    to: dest,
    subject: `Votre demande — ${opts.nomAppart}`,
    html: `
      <p>Bonjour ${opts.nomClient},</p>
      <p>Malheureusement, ${opts.nomAppart} n'est pas disponible aux dates demandées.</p>
      <p>N'hésitez pas à essayer d'autres dates.</p>
    `,
  });
}
```

- [ ] **Step 3: Brancher dans `src/app/api/demandes/route.ts`**

Remplacer le `console.log("[DEMANDE]...")` par :

```typescript
import { envoyerEmailAdminNouvelleDemande } from "@/lib/email";

// ... après création de la demande :
try {
  await envoyerEmailAdminNouvelleDemande({
    id: demande.id,
    nomClient: demande.nomClient,
    emailClient: demande.emailClient,
    dateArrivee: demande.dateArrivee,
    dateDepart: demande.dateDepart,
    montant: demande.montant,
    nomAppart: appart.nomFr,
  });
} catch (e) { console.error("email admin failed", e); }
```

- [ ] **Step 4: Test — créer un compte Resend, mettre la clé, envoyer une demande**

Vérifier email reçu.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: emails Resend + notification admin"
```

---

## Task 11 : Stripe + endpoint acceptation + webhook

**Files:**
- Create: `src/lib/stripe.ts`, `src/app/api/demandes/[id]/accepter/route.ts`, `src/app/api/demandes/[id]/refuser/route.ts`, `src/app/api/stripe/webhook/route.ts`

- [ ] **Step 1: Installer Stripe**

```bash
npm install stripe
```

- [ ] **Step 2: `src/lib/stripe.ts`**

```typescript
import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2024-12-18.acacia" as any,
});

export async function creerSessionCheckout(opts: {
  demandeId: string;
  emailClient: string;
  nomAppart: string;
  montant: number;
  arrivee: string;
  depart: string;
  expiresAt: Date;
}) {
  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    customer_email: opts.emailClient,
    line_items: [{
      quantity: 1,
      price_data: {
        currency: "eur",
        unit_amount: opts.montant,
        product_data: {
          name: `${opts.nomAppart} — ${opts.arrivee} → ${opts.depart}`,
        },
      },
    }],
    expires_at: Math.floor(opts.expiresAt.getTime() / 1000),
    metadata: { demandeId: opts.demandeId },
    success_url: `${process.env.SITE_URL}/fr/confirmation?paid=1`,
    cancel_url: `${process.env.SITE_URL}/fr/confirmation?cancelled=1`,
  });
  return session;
}
```

- [ ] **Step 3: `src/app/api/demandes/[id]/accepter/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { creerSessionCheckout } from "@/lib/stripe";
import { envoyerEmailAcceptation } from "@/lib/email";
import { rangeToDays } from "@/lib/dates";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  const { id } = await params;

  const demande = await db.demande.findUnique({
    where: { id }, include: { appartement: true },
  });
  if (!demande) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (demande.statut !== "EN_ATTENTE") {
    return NextResponse.json({ error: "statut invalide" }, { status: 409 });
  }

  // Revérifier la dispo (anti double-booking)
  const conflit = await db.dateBloquee.findFirst({
    where: {
      appartementId: demande.appartementId,
      date: { gte: demande.dateArrivee, lt: demande.dateDepart },
    },
  });
  if (conflit) {
    return NextResponse.json({ error: "dates prises entre-temps" }, { status: 409 });
  }

  const expiresAt = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000); // 3 jours

  const session = await creerSessionCheckout({
    demandeId: demande.id,
    emailClient: demande.emailClient,
    nomAppart: demande.appartement.nomFr,
    montant: demande.montant,
    arrivee: demande.dateArrivee.toISOString().slice(0, 10),
    depart: demande.dateDepart.toISOString().slice(0, 10),
    expiresAt,
  });

  // Bloquer les dates provisoirement (source DIRECT)
  const jours = rangeToDays(demande.dateArrivee, demande.dateDepart);
  await db.$transaction([
    ...jours.map(date => db.dateBloquee.create({
      data: { appartementId: demande.appartementId, date, source: "DIRECT", demandeId: demande.id },
    })),
    db.demande.update({
      where: { id: demande.id },
      data: {
        statut: "ACCEPTEE_ATTENTE_PAIEMENT",
        stripeSessionId: session.id,
        dateExpirationLien: expiresAt,
      },
    }),
  ]);

  await envoyerEmailAcceptation(demande.emailClient, {
    nomClient: demande.nomClient,
    nomAppart: demande.appartement.nomFr,
    lienPaiement: session.url!,
    arrivee: demande.dateArrivee,
    depart: demande.dateDepart,
    montant: demande.montant,
    expirationLien: expiresAt,
  });

  return NextResponse.json({ ok: true, url: session.url });
}
```

- [ ] **Step 4: `src/app/api/demandes/[id]/refuser/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isAdmin } from "@/lib/auth";
import { envoyerEmailRefus } from "@/lib/email";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauth" }, { status: 401 });
  const { id } = await params;

  const demande = await db.demande.findUnique({
    where: { id }, include: { appartement: true },
  });
  if (!demande) return NextResponse.json({ error: "not found" }, { status: 404 });
  if (demande.statut !== "EN_ATTENTE") {
    return NextResponse.json({ error: "statut invalide" }, { status: 409 });
  }
  await db.demande.update({
    where: { id }, data: { statut: "REFUSEE" },
  });
  await envoyerEmailRefus(demande.emailClient, {
    nomClient: demande.nomClient, nomAppart: demande.appartement.nomFr,
  });
  return NextResponse.json({ ok: true });
}
```

- [ ] **Step 5: `src/app/api/stripe/webhook/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";

export async function POST(req: NextRequest) {
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try {
    event = stripe.webhooks.constructEvent(body, sig!, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (e) {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as any;
    const demandeId = session.metadata?.demandeId;
    if (demandeId) {
      await db.demande.update({
        where: { id: demandeId },
        data: { statut: "PAYEE_CONFIRMEE" },
      });
    }
  }

  if (event.type === "checkout.session.expired") {
    const session = event.data.object as any;
    const demandeId = session.metadata?.demandeId;
    if (demandeId) {
      await db.$transaction([
        db.dateBloquee.deleteMany({ where: { demandeId } }),
        db.demande.update({
          where: { id: demandeId },
          data: { statut: "EXPIREE" },
        }),
      ]);
    }
  }

  return NextResponse.json({ received: true });
}
```

- [ ] **Step 6: Config Next pour raw body sur webhook**

Vérifier que route retourne bien avec `await req.text()`. Ajouter dans le fichier :

```typescript
export const runtime = "nodejs";
```

- [ ] **Step 7: Test webhook local**

```bash
npm install -g stripe
stripe listen --forward-to http://localhost:3000/api/stripe/webhook
```

Copier `whsec_...` dans `.env`.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: Stripe Checkout + accepter/refuser + webhook"
```

---

## Task 12 : Panneau admin — liste demandes + actions

**Files:**
- Create: `src/components/admin/DemandeRow.tsx`
- Modify: `src/app/admin/page.tsx`

- [ ] **Step 1: `src/components/admin/DemandeRow.tsx`**

```typescript
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  demande: {
    id: string;
    nomClient: string;
    emailClient: string;
    dateArrivee: string;
    dateDepart: string;
    montant: number;
    statut: string;
    appartementNom: string;
  };
};

const statutLabel: Record<string, string> = {
  EN_ATTENTE: "En attente",
  REFUSEE: "Refusée",
  ACCEPTEE_ATTENTE_PAIEMENT: "Acceptée — attente paiement",
  PAYEE_CONFIRMEE: "Payée",
  EXPIREE: "Expirée",
};

export default function DemandeRow({ demande }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function action(kind: "accepter" | "refuser") {
    if (!confirm(`Confirmer ${kind} ?`)) return;
    setBusy(true);
    const r = await fetch(`/api/demandes/${demande.id}/${kind}`, { method: "POST" });
    setBusy(false);
    if (!r.ok) { const j = await r.json(); alert(j.error); return; }
    router.refresh();
  }
  return (
    <tr className="border-b">
      <td className="p-2">{demande.appartementNom}</td>
      <td className="p-2">{demande.nomClient}<br/><span className="text-xs text-neutral-500">{demande.emailClient}</span></td>
      <td className="p-2 text-sm">{demande.dateArrivee}<br/>→ {demande.dateDepart}</td>
      <td className="p-2">{(demande.montant/100).toFixed(2)} €</td>
      <td className="p-2 text-sm">{statutLabel[demande.statut] ?? demande.statut}</td>
      <td className="p-2">
        {demande.statut === "EN_ATTENTE" && (
          <div className="flex gap-2">
            <button disabled={busy} onClick={() => action("accepter")} className="px-2 py-1 bg-green-600 text-white rounded text-sm">Accepter</button>
            <button disabled={busy} onClick={() => action("refuser")} className="px-2 py-1 bg-red-600 text-white rounded text-sm">Refuser</button>
          </div>
        )}
      </td>
    </tr>
  );
}
```

- [ ] **Step 2: Réécrire `src/app/admin/page.tsx`**

```typescript
import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import DemandeRow from "@/components/admin/DemandeRow";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  if (!(await isAdmin())) redirect("/admin/login");
  const demandes = await db.demande.findMany({
    include: { appartement: true },
    orderBy: { creeLe: "desc" },
    take: 100,
  });
  return (
    <div>
      <div className="flex justify-between mb-4">
        <h1 className="text-2xl font-bold">Demandes</h1>
        <a href="/admin/calendrier" className="text-blue-600 underline">Voir calendrier</a>
      </div>
      <table className="w-full border-collapse bg-white">
        <thead className="bg-neutral-100 text-left text-sm">
          <tr>
            <th className="p-2">Appart</th>
            <th className="p-2">Client</th>
            <th className="p-2">Dates</th>
            <th className="p-2">Montant</th>
            <th className="p-2">Statut</th>
            <th className="p-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {demandes.map(d => (
            <DemandeRow key={d.id} demande={{
              id: d.id,
              nomClient: d.nomClient,
              emailClient: d.emailClient,
              dateArrivee: d.dateArrivee.toISOString().slice(0,10),
              dateDepart: d.dateDepart.toISOString().slice(0,10),
              montant: d.montant,
              statut: d.statut,
              appartementNom: d.appartement.nomFr,
            }} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

- [ ] **Step 3: Test bout-en-bout local**

Créer demande via site public → voir dans admin → Accepter → recevoir email avec lien Stripe → payer en mode test (`4242 4242 4242 4242`) → statut passe à PAYÉE.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: panneau admin - liste demandes + accepter/refuser"
```

---

## Task 13 : Import iCal (Airbnb + Booking → DateBloquee)

**Files:**
- Create: `src/lib/ical-import.ts`, `tests/ical-import.test.ts`
- Create: `src/app/api/cron/sync-ical/route.ts`
- Create: `vercel.json`

- [ ] **Step 1: Installer node-ical**

```bash
npm install node-ical
npm install -D @types/node-ical
```

- [ ] **Step 2: Test d'abord — `tests/ical-import.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { parserIcalTexte } from "@/lib/ical-import";

const ICS = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART;VALUE=DATE:20260810
DTEND;VALUE=DATE:20260815
SUMMARY:Reserved
END:VEVENT
END:VCALENDAR`;

describe("parserIcalTexte", () => {
  it("extrait les jours bloqués entre DTSTART inclus et DTEND exclus", async () => {
    const jours = await parserIcalTexte(ICS);
    expect(jours.map(d => d.toISOString().slice(0, 10))).toEqual([
      "2026-08-10", "2026-08-11", "2026-08-12", "2026-08-13", "2026-08-14",
    ]);
  });
});
```

- [ ] **Step 3: Test FAIL** → `npm test`

- [ ] **Step 4: `src/lib/ical-import.ts`**

```typescript
import ical from "node-ical";
import { rangeToDays } from "./dates";

export async function parserIcalTexte(texte: string): Promise<Date[]> {
  const data = ical.sync.parseICS(texte);
  const jours: Date[] = [];
  for (const k of Object.keys(data)) {
    const ev = data[k];
    if (ev.type !== "VEVENT") continue;
    const start = ev.start as Date;
    const end = ev.end as Date;
    if (!start || !end) continue;
    jours.push(...rangeToDays(start, end));
  }
  return jours;
}

export async function fetchIcal(url: string): Promise<Date[]> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`fetch iCal ${url} failed: ${res.status}`);
  return parserIcalTexte(await res.text());
}
```

- [ ] **Step 5: Test PASS**

```bash
npm test
```

- [ ] **Step 6: `src/app/api/cron/sync-ical/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { fetchIcal } from "@/lib/ical-import";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauth" }, { status: 401 });
  }

  const apparts = await db.appartement.findMany();
  const rapport: any[] = [];

  for (const a of apparts) {
    for (const [source, url] of [
      ["AIRBNB", a.icalAirbnb],
      ["BOOKING", a.icalBooking],
    ] as const) {
      if (!url) continue;
      try {
        const jours = await fetchIcal(url);
        await db.$transaction([
          db.dateBloquee.deleteMany({
            where: { appartementId: a.id, source: source as any },
          }),
          ...jours.map(date => db.dateBloquee.create({
            data: { appartementId: a.id, date, source: source as any },
          })),
        ]);
        rapport.push({ appart: a.slug, source, count: jours.length });
      } catch (e: any) {
        rapport.push({ appart: a.slug, source, error: e.message });
      }
    }
  }

  return NextResponse.json({ ok: true, rapport });
}
```

- [ ] **Step 7: `vercel.json` pour cron toutes les 3h**

```json
{
  "crons": [
    { "path": "/api/cron/sync-ical", "schedule": "0 */3 * * *" }
  ]
}
```

Note : Vercel Cron ajoute automatiquement `Authorization: Bearer $CRON_SECRET` si `CRON_SECRET` est en env.

- [ ] **Step 8: Test local**

```bash
curl -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/sync-ical
```

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: import iCal Airbnb/Booking + cron sync"
```

---

## Task 14 : Export iCal (site → Airbnb/Booking)

**Files:**
- Create: `src/lib/ical-export.ts`, `tests/ical-export.test.ts`
- Create: `src/app/api/ical/[slug]/route.ts`

- [ ] **Step 1: Installer ical-generator**

```bash
npm install ical-generator
```

- [ ] **Step 2: Test — `tests/ical-export.test.ts`**

```typescript
import { describe, it, expect } from "vitest";
import { genererIcal } from "@/lib/ical-export";

describe("genererIcal", () => {
  it("produit un ICS avec un VEVENT par réservation", () => {
    const ics = genererIcal("Appart 1", [
      { arrivee: new Date("2026-08-10"), depart: new Date("2026-08-15") },
    ]);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("20260810");
    expect(ics).toContain("20260815");
  });
});
```

- [ ] **Step 3: `src/lib/ical-export.ts`**

```typescript
import icalGenerator from "ical-generator";

export function genererIcal(
  nomAppart: string,
  reservations: { arrivee: Date; depart: Date }[]
): string {
  const cal = icalGenerator({ name: `Réservations — ${nomAppart}` });
  for (const r of reservations) {
    cal.createEvent({
      start: r.arrivee, end: r.depart, allDay: true, summary: "Réservé (direct)",
    });
  }
  return cal.toString();
}
```

- [ ] **Step 4: Test PASS** → `npm test`

- [ ] **Step 5: `src/app/api/ical/[slug]/route.ts`**

```typescript
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { genererIcal } from "@/lib/ical-export";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params;
  const appart = await db.appartement.findUnique({ where: { slug } });
  if (!appart) return NextResponse.json({ error: "not found" }, { status: 404 });

  const resas = await db.demande.findMany({
    where: {
      appartementId: appart.id,
      statut: { in: ["ACCEPTEE_ATTENTE_PAIEMENT", "PAYEE_CONFIRMEE"] },
    },
    select: { dateArrivee: true, dateDepart: true },
  });

  const ics = genererIcal(appart.nomFr, resas.map(r => ({
    arrivee: r.dateArrivee, depart: r.dateDepart,
  })));

  return new NextResponse(ics, {
    headers: { "content-type": "text/calendar; charset=utf-8" },
  });
}
```

- [ ] **Step 6: Test manuel**

```bash
curl http://localhost:3000/api/ical/appart-1
```

Voir un ICS valide.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: export iCal (site vers Airbnb/Booking)"
```

---

## Task 15 : Page admin calendrier (vue combinée 2 apparts)

**Files:**
- Create: `src/app/admin/calendrier/page.tsx`

- [ ] **Step 1: Page**

```typescript
import { isAdmin } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminCalendrier() {
  if (!(await isAdmin())) redirect("/admin/login");

  const now = new Date();
  const dans6mois = new Date();
  dans6mois.setMonth(now.getMonth() + 6);

  const apparts = await db.appartement.findMany({
    include: {
      datesBloquees: {
        where: { date: { gte: now, lte: dans6mois } },
        orderBy: { date: "asc" },
      },
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Calendrier — 6 prochains mois</h1>
      <div className="grid md:grid-cols-2 gap-8">
        {apparts.map(a => (
          <div key={a.id}>
            <h2 className="font-semibold mb-2">{a.nomFr}</h2>
            <ul className="text-sm space-y-1 max-h-96 overflow-y-auto border rounded p-2 bg-white">
              {a.datesBloquees.length === 0 && (
                <li className="text-neutral-500">Aucune date bloquée.</li>
              )}
              {a.datesBloquees.map(b => (
                <li key={b.id} className="flex justify-between">
                  <span>{b.date.toISOString().slice(0, 10)}</span>
                  <span className="text-xs text-neutral-500">{b.source}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: page admin calendrier des dates bloquées"
```

---

## Task 16 : Tests E2E Playwright (flux critiques)

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/demande-flow.spec.ts`

- [ ] **Step 1: Installer Playwright**

```bash
npm init playwright@latest -- --quiet --browser=chromium --install-deps
```

- [ ] **Step 2: `tests/e2e/demande-flow.spec.ts`**

```typescript
import { test, expect } from "@playwright/test";

test("visiteur envoie une demande", async ({ page }) => {
  await page.goto("http://localhost:3000/fr");
  await page.getByText("Appartement 1").click();
  await expect(page).toHaveURL(/appart-1/);
  // (Sélection dates + soumission — dépend du calendrier ; test manuel v1)
});

test("admin voit une demande en attente", async ({ page }) => {
  await page.goto("http://localhost:3000/admin");
  await page.fill('input[type=password]', process.env.ADMIN_PASSWORD ?? "test");
  await page.click("button:has-text('Entrer')");
  await expect(page.getByText("Demandes")).toBeVisible();
});
```

- [ ] **Step 3: Lancer**

```bash
npx playwright test
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "test: E2E Playwright base"
```

---

## Task 17 : Déploiement Vercel + variables d'env

- [ ] **Step 1: Push sur GitHub**

Créer un repo privé sur github.com, puis :

```bash
git remote add origin https://github.com/<user>/reservation-directe.git
git branch -M main
git push -u origin main
```

- [ ] **Step 2: Importer sur Vercel**

vercel.com → New project → importer le repo.

- [ ] **Step 3: Configurer variables d'environnement**

Sur Vercel Dashboard → Settings → Environment Variables. Copier toutes les clés du `.env.example` avec valeurs de prod (DB Neon prod, clés Stripe live, Resend prod, `SITE_URL=https://<domaine>`).

- [ ] **Step 4: Configurer webhook Stripe prod**

Stripe Dashboard → Developers → Webhooks → Add endpoint → `https://<domaine>/api/stripe/webhook` → événements `checkout.session.completed`, `checkout.session.expired`. Copier `whsec_...` dans Vercel env.

- [ ] **Step 5: Migration DB prod**

```bash
DATABASE_URL="<prod-url>" npx prisma migrate deploy
DATABASE_URL="<prod-url>" npx prisma db seed
```

- [ ] **Step 6: Test flux réel bout-en-bout en prod**

- [ ] **Step 7: Commit config**

```bash
git add vercel.json
git commit -m "chore: config Vercel Cron"
git push
```

---

## Task 18 : Fournir les vrais contenus des 2 apparts

**Files:**
- Modify: `prisma/seed.ts` (ou via `prisma studio`)

- [ ] **Step 1: Remplacer descriptions/photos placeholder par vrais contenus**

Photos : héberger sur un CDN (Cloudinary gratuit, ou Vercel Blob) et coller les URLs dans les champs `photos[]`.

- [ ] **Step 2: Ajouter les liens iCal Airbnb + Booking dans les champs `icalAirbnb`, `icalBooking`** (via Prisma Studio ou re-seed).

Sur Airbnb : Menu hôte → Calendrier → « Exporter le calendrier » → copier lien.
Sur Booking : Extranet → Calendrier → Synchro → « Exporter ».

- [ ] **Step 3: Coller `https://<domaine>/api/ical/appart-1` dans Airbnb (Importer) et Booking (Importer).** Fermer la boucle.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "chore: vrais contenus des 2 apparts + iCal branchés"
git push
```

---

## Vérifications finales (checklist manuelle)

- [ ] Demande créée sur site public → email admin reçu
- [ ] Refus depuis admin → email client reçu, aucun lien de paiement
- [ ] Acceptation → email client avec lien Stripe, dates bloquées
- [ ] Paiement carte test → statut PAYÉE, webhook OK
- [ ] Non-paiement dans les 3 jours → statut EXPIRÉE, dates libérées
- [ ] Résa faite sur Airbnb → apparaît bloquée sur le site après cron (max 3h)
- [ ] Résa acceptée sur site → apparaît bloquée sur Airbnb (via iCal exporté)
- [ ] Bascule FR/EN sur toutes les pages publiques
- [ ] Deux demandes sur mêmes dates : la 2e ne peut être acceptée

---

## Auto-évaluation du plan

**Couverture spec :** toutes les sections (pages publiques, admin, moteur réservation, sync iCal, flux, modèle données, statuts, gestion erreurs, sécurité, tests, hors périmètre) → couvertes de Task 1 à 18.

**Placeholders :** aucun « TBD » / « à remplir dans une prochaine étape » dans les steps critiques. Le seul contenu à remplir est celui des vrais apparts (Task 18), et c'est explicite.

**Cohérence des types :** `StatutDemande`, `SourceBlocage`, `Demande.stripeSessionId`, `Demande.dateExpirationLien` définis en Task 2 et utilisés cohéremment dans Tasks 8, 11, 12.

**Frais oubliés :** cautions, taxes de séjour, frais de ménage → non demandés dans la spec (peuvent être ajoutés en v2 dans `Appartement`).

---

## Handoff

**Plan complet et sauvegardé dans** [docs/superpowers/plans/2026-07-07-site-reservation-directe.md](docs/superpowers/plans/2026-07-07-site-reservation-directe.md).

**Deux options d'exécution :**

1. **Subagent-Driven (recommandé)** — je dispatche un subagent frais par task, review entre chaque, itération rapide.
2. **Inline** — j'exécute tâche par tâche dans cette session, avec checkpoints de review.

Laquelle tu veux ?
