# Audit de sécurité — 2026-07-15

Périmètre : API routes (`src/app/api/**`), auth admin (`src/lib/auth.ts`), envoi d'emails (`src/lib/email.ts`), formulaires client.

## 1. Rate limiting sur endpoints publics — RÉSOLU

- **Sévérité** : high (abus/spam avant fix)
- **Fichiers** : `src/app/api/demandes/route.ts`, `src/app/api/contact/route.ts`
- **Description** : les deux endpoints publics acceptaient des soumissions illimitées, ouvrant la porte au spam et à l'épuisement de la messagerie Resend.
- **Fix** : ajout d'un rate limit Postgres (table `RateLimit`) — 1 soumission / 60s par email et par IP, sur les deux routes. Voir `src/lib/rate-limit.ts`.

## 2. Endpoint `POST /api/auth/login` sans rate limiting — RÉSOLU

- **Fichier** : `src/app/api/auth/login/route.ts`
- **Description** : le mot de passe admin est comparé en clair (`password !== process.env.ADMIN_PASSWORD`) sans limite de tentatives. Un attaquant peut brute-forcer le mot de passe par requêtes répétées.
- **Fix** : ajout de `checkAttempts(key, maxAttempts, windowSeconds)` dans `src/lib/rate-limit.ts` (fenêtre glissante avec compteur `hits`), appliqué par IP en tête du handler `POST` : 5 tentatives / 15 min, réponse `429` générique (`"Trop de tentatives. Réessayez dans 15 minutes."`) au-delà. Voir commit `fix(security): rate limit login + HTML escape emails + sanitize headers`.

## 3. Injection HTML dans les emails (contenu utilisateur non échappé) — RÉSOLU

- **Fichier** : `src/lib/email.ts`
- **Description** : `nomClient`, `emailClient`, `nomExpediteur`, `message`, `nomAppart`, `lienPaiement` étaient interpolés directement dans du HTML d'email sans échappement. Un client pourrait injecter des balises HTML/liens dans le corps de l'email envoyé à l'admin.
- **Fix** : ajout d'une fonction `escapeHtml()` (échappe `&`, `<`, `>`, `"`, `'`) appliquée à toutes les chaînes fournies par l'utilisateur dans les 4 fonctions d'envoi (`envoyerEmailAdminNouvelleDemande`, `envoyerEmailAcceptation`, `envoyerEmailContact`, `envoyerEmailRefus`). Pour `envoyerEmailContact`, le message est d'abord échappé puis les sauts de ligne convertis en `<br/>`. Voir commit `fix(security): rate limit login + HTML escape emails + sanitize headers`.

## 4. Injection d'en-tête email potentielle via `nom`/`nomExpediteur` — RÉSOLU

- **Fichier** : `src/lib/email.ts`
- **Description** : le champ `nom`/`nomExpediteur` n'avait pas de contrainte contre les retours à la ligne (`\n`/`\r`) avant d'être placé dans le sujet ou le `replyTo` de l'email. Le SDK Resend traite normalement le sujet comme une chaîne unique (peu de risque d'injection SMTP brute), mais par défense en profondeur une normalisation a été ajoutée.
- **Fix** : ajout d'une fonction `sanitizeHeader()` (strip `\r`, `\n`, `\t`, `\0`, trim, tronque à 320 caractères) appliquée au `replyTo` et à tous les `subject` des 4 fonctions d'envoi d'email. Voir commit `fix(security): rate limit login + HTML escape emails + sanitize headers`.

## 5. Auth — couverture `isAdmin()` — OK

Vérifié sur tous les endpoints d'écriture/admin :
- `POST /api/admin/blocage` ✓
- `GET/PATCH /api/admin/config` ✓
- `POST /api/demandes/[id]/accepter` ✓
- `POST /api/demandes/[id]/annuler` ✓
- `POST /api/demandes/[id]/refuser` ✓
- `GET /api/demandes/[id]/lien-paiement` ✓
- `GET /api/cron/sync-ical` protégé par `Authorization: Bearer CRON_SECRET` (pas `isAdmin`, attendu vu que c'est un cron externe) ✓
- Pages admin (`/admin/*`) redirigent vers `/admin/login` si non authentifié ✓

Aucun endpoint d'écriture sans protection trouvé.

## 6. Session cookie admin — OK

`src/lib/auth.ts:14-20` : cookie `admin-session` avec `httpOnly: true`, `sameSite: "lax"`, `secure` en production, `path: "/"`, expiration 7j signée en JWT (HS256). Conforme aux bonnes pratiques ; combiné à `sameSite: lax` cela atténue le CSRF pour les endpoints admin.

## 7. SQL Injection — OK (aucun `$queryRaw`/`$executeRaw`)

Grep sur `queryRaw`/`executeRaw` dans `src/` : aucun résultat. Toutes les requêtes passent par le client Prisma typé.

## 8. XSS — OK avec réserve mineure (info)

- `dangerouslySetInnerHTML` utilisé à 3 endroits :
  - `src/app/[locale]/layout.tsx:94` — script anti-FOUC, contenu statique, pas de données utilisateur. OK.
  - `src/app/[locale]/page.tsx:80` et `src/app/[locale]/appartement/[slug]/page.tsx:124` — JSON-LD (`JSON.stringify(jsonLd)`), les données proviennent d'`Appartement` (contenu géré par l'admin en base, pas d'input public direct). Risque faible mais `JSON.stringify` ne neutralise pas `</script>` dans une chaîne : si un jour un champ texte de `Appartement` contenait `</script><script>...`, cela casserait l'échappement.
  - **Recommandation (info, pending)** : remplacer par `JSON.stringify(jsonLd).replace(/</g, "\\u003c")` par précaution défensive.

## 9. CSRF — OK

Pas de token CSRF explicite, mais cookie de session `sameSite: "lax"` + `httpOnly` empêche l'envoi du cookie sur requêtes cross-site POST initiées par formulaire/JS tiers (SameSite=Lax bloque les requêtes POST cross-site). Risque résiduel jugé faible pour ce périmètre.

## 10. Stripe webhook — OK

`src/app/api/stripe/webhook/route.ts:11-15` vérifie la signature via `stripe.webhooks.constructEvent(body, sig, STRIPE_WEBHOOK_SECRET)` avant tout traitement. Conforme.

## 11. Validation des entrées (zod) — OK

Tous les endpoints POST/PATCH publics et admin utilisent un schema zod (`demandes`, `contact`, `admin/blocage`, `admin/config`). `auth/login` n'a pas de schema zod mais ne traite qu'un champ `password` comparé directement — acceptable.

## 12. Fuite de variables d'environnement côté client — OK

Grep de `process.env` dans les fichiers `"use client"` : aucune variable serveur exposée. Les secrets (`ADMIN_PASSWORD`, `SESSION_SECRET`, `RESEND_API_KEY`, `STRIPE_*`, `CRON_SECRET`, `DATABASE_URL`) ne sont référencés que dans du code serveur (`route.ts`, `src/lib/*.ts` sans directive `"use client"`).

## 13. Secrets en dur dans le code — OK

Grep de motifs `sk_live`, mots de passe/API keys en clair : aucun résultat. Tous les secrets passent par `process.env`.

---

## Résumé

| # | Sujet | Sévérité | Statut |
|---|-------|----------|--------|
| 1 | Rate limiting demandes/contact | High | **RÉSOLU** |
| 2 | Pas de rate limit sur login admin | Med | **RÉSOLU** |
| 3 | HTML non échappé dans emails | Med | **RÉSOLU** |
| 4 | Injection en-tête email (nom) | Low | **RÉSOLU** |
| 5 | Auth sur endpoints admin | — | OK |
| 6 | Cookie session admin | — | OK |
| 7 | SQL injection | — | OK |
| 8 | XSS / dangerouslySetInnerHTML | Info | OK (note défensive) |
| 9 | CSRF | — | OK |
| 10 | Stripe webhook signature | — | OK |
| 11 | Validation zod | — | OK |
| 12 | Fuite env vars client | — | OK |
| 13 | Secrets en dur | — | OK |
