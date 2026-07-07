# Site de réservation directe — 2 appartements

**Date:** 2026-07-07
**Auteur:** LO
**Statut:** Design validé

## Problème

LO loue 2 appartements via Airbnb, Booking et autres plateformes. Les commissions
de ces plateformes (~15-20 %) sont trop élevées. Objectif : un site propre qui
permet aux clients de réserver en direct, sans commission de plateforme, tout en
gardant Airbnb/Booking en parallèle.

## Objectif

Un site bilingue (FR/EN) présentant les 2 appartements, avec un système de
**demande de réservation** (pas de réservation directe automatique). LO valide ou
refuse chaque demande. Le paiement par carte n'est possible qu'après acceptation.

## Contraintes clés

- **Pas de réservation directe** : le client envoie une demande, LO décide.
- **Paiement conditionnel** : le lien de paiement n'existe que si LO accepte. Un
  client refusé ne peut physiquement pas payer.
- **Anti double-booking** : synchronisation automatique des dispos avec
  Airbnb/Booking (iCal), puisque les apparts restent listés sur ces plateformes.
- **Bilingue** FR/EN dès le départ.
- **Coût d'hébergement minimal** (~0-20 €/mois) pour que l'économie de commission
  soit réelle.

## Stack technique

- **Next.js** — frontend + backend API dans un seul framework. Rendu rapide,
  internationalisation (i18n) FR/EN intégrée.
- **PostgreSQL** — base de données (apparts, demandes, statuts, réservations).
  Hébergement gratuit au départ (Neon).
- **Stripe** — paiement carte via Checkout Session créée à la volée. Aucune donnée
  carte ne transite chez LO.
- **Resend (ou SMTP)** — emails transactionnels (notification LO, réponses client).
- **Vercel** — hébergement (offre gratuite suffisante pour ce volume).

## Composants

### 1. Pages publiques (client)

- **Accueil** — présentation, vignettes des 2 apparts, bascule langue FR/EN.
- **Page appartement** (×2) — galerie photos, description, équipements, calendrier
  des dispos (lecture seule), formulaire de demande.
- **Confirmation** — accusé « demande envoyée ».

### 2. Panneau admin (LO uniquement, protégé par mot de passe)

- Liste des demandes : nom client, appartement, dates, montant, statut.
- Actions **Accepter / Refuser** par demande.
- Vue calendrier des 2 apparts (dispos + dates bloquées).

### 3. Moteur de réservation

- Création de demande (statut `en_attente`).
- Transition de statut sur action admin.
- Génération du lien Stripe à l'acceptation.
- Blocage/déblocage des dates.

### 4. Service de synchronisation iCal

- Lecture périodique (toutes les quelques heures) des liens iCal Airbnb + Booking
  → import des dates bloquées.
- Export d'un iCal du site (dates confirmées en direct) → à coller dans
  Airbnb/Booking pour fermer la boucle.

## Flux de données (cœur du système)

1. Client sélectionne des dates disponibles → soumet le formulaire → une **Demande**
   est créée avec statut `en_attente`. Aucun lien de paiement n'existe.
2. Un **email** est envoyé à LO. LO ouvre l'admin.
3. **Refus** → statut `refusee`, email « pas disponible » au client. Aucun lien de
   paiement n'est jamais généré.
4. **Acceptation** → le système :
   - crée une **Stripe Checkout Session unique** (client, dates, montant),
   - passe le statut à `acceptee_attente_paiement`,
   - bloque provisoirement les dates,
   - envoie au client l'email d'acceptation contenant le lien.
5. Client paie → webhook Stripe → statut `payee_confirmee`, dates verrouillées.
   Le lien devient inactif.
6. Si non payé avant expiration (X jours) → statut `expiree`, dates libérées.

## Modèle de données (esquisse)

- **Appartement** : id, nom, description (FR/EN), équipements, photos, prix/nuit,
  liens iCal externes (Airbnb, Booking).
- **Demande** : id, appartement, nom/email/téléphone client, date_arrivee,
  date_depart, nb_personnes, message, montant, statut, stripe_session_id,
  date_expiration_lien, créé_le.
- **DateBloquee** : id, appartement, date, source (`airbnb`, `booking`,
  `direct`, `manuel`).

## Statuts d'une demande

`en_attente` → `refusee`
`en_attente` → `acceptee_attente_paiement` → `payee_confirmee`
`acceptee_attente_paiement` → `expiree`

## Gestion des erreurs

- **Conflit de dates** (deux demandes acceptées se chevauchent) : à l'acceptation,
  revérifier la dispo réelle ; refuser l'action si les dates ont été prises entre
  temps, avec message clair à LO.
- **Échec sync iCal** : logguer, réessayer au cycle suivant, alerter LO si échec
  répété (le site ne doit jamais afficher « libre » sur une donnée périmée sans
  signal).
- **Webhook Stripe manqué** : Stripe réémet les webhooks ; réconciliation possible
  depuis l'admin (statut paiement interrogé auprès de Stripe).
- **Lien de paiement expiré cliqué** : page claire « lien expiré, refaites une
  demande ».

## Sécurité

- Admin derrière authentification par mot de passe.
- Paiement délégué à 100 % à Stripe (PCI géré par Stripe).
- Liens de paiement à usage unique + expirables.
- Variables sensibles (clés Stripe, iCal, DB) en variables d'environnement.

## Tests

- Flux de demande → acceptation → paiement (bout en bout).
- Flux de demande → refus (vérifier : aucun lien de paiement généré).
- Expiration d'un lien non payé → libération des dates.
- Import iCal : dates externes correctement bloquées.
- Conflit : deux demandes sur les mêmes dates, une seule peut être confirmée.
- Bascule FR/EN sur toutes les pages.

## Hors périmètre (YAGNI pour la v1)

- Réservation directe automatique (volontairement exclue).
- Comptes clients / historique client.
- Avis / notation.
- Plus de 2 appartements (le modèle le permet, mais pas d'UI de gestion en masse v1).
- Application mobile native.
