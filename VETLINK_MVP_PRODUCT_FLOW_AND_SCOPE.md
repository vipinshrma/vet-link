# Vetlink – MVP Product Flow & Scope

> 2 Dec 2026 · @Vipan Sharma
>
> Source: https://claude.ai/artifact/2hX5oYbkUwsfyfSVPcuGfr

## Overview

Vetlink is a live service marketplace that connects livestock farmers with the nearest verified livestock technician, from request to paid visit. The MVP proves one loop in one area: a farmer asks for help, a nearby technician accepts, visits the farm, and gets paid.

- **Problem:** when an animal is sick or due for vaccination or AI, farmers lose time finding an available technician, and there is no record of past treatments.
- **Users:** farmers (cattle, buffalo, goats, pigs, poultry), pet owners (dogs, cats, rabbits), livestock technicians and vets, and a Vetlink admin who verifies technicians.
- **Launch area:** Bharatpur / Chitwan, Nepal, the area used in the mockups.
- **Origin:** this replaces the earlier VetConnect idea (pet owners booking clinic vets in React Native). Vetlink keeps the booking-and-matching core but targets farmers and field technicians instead.

## Original flow

The first version, from the "Sustainable Technical Service Ecosystem" infographic, is a straight six-step loop with no failure paths.

1. **Farmer needs:** an animal has a health or production issue that needs treatment, vaccination, AI or nutrition advice.
2. **Farmer requests service:** opens the app, picks a service (Treatment, Vaccination, AI Service, Consultation, Nutrition, Deworming), adds details, location and photos, and submits.
3. **Live matching:** the system finds the nearest available technicians (2, 5 and 7 km away in the example) and notifies them.
4. **Technician responds:** gets an instant notification, views the request (service, location, animal), accepts it, and contacts the farmer by call or chat.
5. **Service delivery:** the technician reaches the farm, provides the service, logs details, photos and advice, and the farmer confirms completion.
6. **Payment and feedback:** the farmer pays digitally (Rs. 300 in the example), rates the technician, and earns loyalty points.

**Onboarding:** download the app (Android / iOS), register with mobile number and OTP, complete a profile (location, farming type, animals).

**Platform features:** real-time location tracking, instant notifications, verified technician network, in-app chat and call, digital payments, data and service analytics.

**Wider ecosystem (not in the app loop):** government and local bodies, training and capacity building, medicine and vaccine supply, data and monitoring, financial partners for insurance and credit.

**Intended outcomes:** higher productivity and income, better animal health, time and cost savings, and stronger farmer–technician links.

## Gap review

The core loop is right; what it lacks is failure paths, upfront pricing, and a fit for rural users. Each gap below is fixed in the improved flow.

| Gap | Why it matters | Fix in improved flow |
| --- | --- | --- |
| No one accepts the request | Farmer waits with no answer and leaves | Timeout, widen radius, re-notify, tell the farmer, fall back to admin call |
| Two technicians accept at once | Double visits and disputes | First accept wins; request locks; others see "already taken" |
| Price shown only at the end | Bargaining and surprise bills at the farm | Fixed service fee shown before submit; medicine billed as a separate line |
| No emergency vs scheduled split | A sick cow waits behind a routine vaccination | Urgency flag; emergency gets wider, faster matching |
| No cancellation or no-show rules | Wasted trips, lost trust | Cancel reasons, cancel window, no-show strikes |
| Digital-only payment | Many rural farmers pay cash | Cash plus eSewa / Khalti in v1 |
| App-only access | Many farmers won't install or can't type | Nepali UI, big icons, voice notes, call-in / agrovet assisted booking |
| "Verified" undefined | Unqualified people treating animals | Admin checks registration and qualification; services limited by role |
| Only star ratings | No way to raise a real problem | Report-an-issue flow handled by admin |
| No animal history | Each visit starts from zero | Animal profile with visit records |

## Improved flow

The improved flow keeps the six steps but adds a retry-then-admin path, upfront pricing, and a cash option, so no request is left unanswered.

Orange boxes are the new failure path; the highlighted step is where the request locks to one technician.

1. **Onboard:** farmer registers with phone OTP in Nepali or English and adds animals. A technician registers with qualification documents and waits for admin verification.
2. **Request:** farmer picks the animal and service, sets urgency (emergency or scheduled), adds photos or a voice note, and sees the service fee before submitting. Medicine is billed separately at the visit.
3. **Match:** the system notifies online, verified technicians allowed to perform that service, nearest first. Emergency requests search a wider radius from the start.
4. **No answer:** after 5 minutes the radius widens and technicians are re-notified once. If still no one accepts, the request becomes unmatched and the admin assigns someone by phone. The farmer sees each change.
5. **Accept:** the first technician to accept gets the job; the request locks and others see "already taken". Farmer and technician can call or chat.
6. **Visit:** the technician travels with live tracking, provides the service, and logs notes, photos, medicine used and advice against the animal's record.
7. **Confirm and pay:** the farmer confirms completion and pays by cash, eSewa or Khalti. Cash is recorded by the technician and confirmed by the farmer.
8. **Rate or report:** the farmer rates the technician or reports an issue, which the admin resolves.

**Cancellation and no-shows:** either side can cancel before the visit with a reason. Repeated late cancellations or no-shows count as strikes; three strikes pause a technician for admin review.

## Service catalog

Users pick from 48 services in six groups, covering both livestock and pets; Emergency sits on its own button rather than in the list.

### A. Livestock health (cows, buffaloes, goats, pigs, poultry)

1. General health check-up
2. Vaccination: FMD, PPR, HS, BQ, swine fever, poultry vaccines (ND, IBD)
3. Deworming
4. Treatment of sick animals
5. Mastitis diagnosis and treatment
6. Wound dressing / first aid
7. Fever, bloat, diarrhea or respiratory treatment
8. Artificial insemination (AI)
9. Pregnancy diagnosis (PD)
10. Parturition assistance (birthing help)
11. Infertility management
12. Foot and mouth care / hoof trimming
13. Poultry disease consultation
14. Postmortem (necropsy)
15. Nutrition and feeding advice
16. Insurance claim support (veterinary verification)

### B. Pets (dogs, cats, rabbits)

1. General pet check-up
2. Vaccinations: anti-rabies, canine DHPP, feline vaccines
3. Deworming
4. Skin disease, mange, tick and flea treatment
5. Emergency care / injury
6. Minor surgery
7. Birth assistance
8. Spaying / neutering (referral or booking)
9. Dental care
10. Nutrition consultation
11. Microchipping / identification
12. Grooming (basic, vet-supervised)

### C. Lab and diagnostics (optional add-ons to a visit)

1. Blood test / hematology
2. Fecal test
3. Urine test
4. Ultrasound / pregnancy test
5. Milk test (mastitis, antibiotic residue)
6. Skin scraping / allergy test

### D. Farm and field (cooperatives, large holdings)

1. Group vaccination / mass deworming
2. Livestock farm consultation
3. Farm biosecurity assessment
4. Record-keeping setup support
5. Housing / shed design advice
6. Emergency outbreak response team

### E. Documentation

1. Animal health certificate
2. Transportation permit
3. Insurance health report
4. Postmortem report for insurance claims
5. Recommendation for subsidy programs

### F. Emergency (dedicated button, 24/7)

- Emergency vet visit
- Animal stuck, injured, or in difficult delivery
- Suspected poisoning

### How the catalog fits the flow

- Each service gets a base fee, the animal types it applies to, and the roles allowed to perform it (surgery, postmortem and certificates need a registered vet).
- Lab tests attach to a visit as add-ons rather than standalone bookings.
- Group D jobs cover many animals, so the request takes a head count and may need scheduling instead of instant matching.
- The Emergency button skips the service list and starts wide-radius matching straight away.
- Suggested v1 subset: livestock A1–A10, pet B1–B5, and the Emergency button. Lab, farm, documentation and the remaining services move to v2.

## MVP scope

v1 ships two mobile apps and one admin panel covering the full request-to-payment loop; everything about scale and partners waits for v2.

| Area | v1 (MVP) | v2 (later) |
| --- | --- | --- |
| Farmer app | OTP login, profile, animals, request with photos and urgency, fee shown upfront, live status, call/chat, confirm, pay, rate, report issue | Loyalty points, service history insights, multiple farms |
| Technician app | Registration with documents, online/offline toggle, request alerts, accept/decline, navigation link, visit notes and photos, earnings list | Schedule planning, medicine inventory, ratings dashboard |
| Admin panel | Verify technicians, set service fees, see live requests, reassign unmatched requests, handle issues | Analytics dashboards, payouts automation, multi-district ops |
| Matching | Nearest available, role-allowed technicians; timeout and radius widening | Ranking by rating, workload, specialisation |
| Payments | Cash and eSewa / Khalti, recorded per job | Wallet, platform commission, automated payouts |
| Access | Nepali and English UI, voice notes | IVR / SMS booking, agrovet partner booking |
| Ecosystem | Not in v1 | Government reporting, supplier links, insurance and credit partners |

Out of v1 on purpose: loyalty points, analytics dashboards, iOS polish (Android first), and partner integrations.

## Data model and tech stack

Seven core tables cover v1; a service request moves through one status field that every app reads.

| Entity | Key fields |
| --- | --- |
| User | id, phone, role (farmer / technician / admin), name, language, created_at |
| FarmerProfile | user_id, location (lat/lng), ward / municipality, farming type |
| Animal | id, farmer_id, species, tag or name, age, notes |
| TechnicianProfile | user_id, qualification, registration no., documents, allowed services, verified, online, last location, rating |
| ServiceType | id, name, base fee (Rs), allowed roles |
| ServiceRequest | id, farmer_id, animal_id, service_type_id, urgency, description, photos, location, status, technician_id, fee, medicine cost, timestamps |
| Payment / Review / Issue | request_id, method (cash / eSewa / Khalti), amount, status; rating and comment; issue type and resolution |

**Request status:** pending → matching → accepted → en_route → in_service → completed → paid → rated. Side exits: unmatched (sent to admin), cancelled (with reason and who cancelled), disputed (issue opened).

### Suggested stack

- **Apps:** React Native (Expo) + TypeScript, one codebase for farmer and technician roles, Android first.
- **Backend:** Supabase (Postgres + PostGIS for nearest-technician queries, Auth with phone OTP, Realtime for live status, Storage for photos).
- **Matching:** a server function that queries online, verified, role-allowed technicians within radius, sorted by distance; first accept locks the row in a transaction.
- **Notifications:** Firebase Cloud Messaging push, SMS fallback for OTP and critical alerts.
- **Payments:** eSewa and Khalti SDKs, cash recorded by the technician and confirmed by the farmer.
- **Admin:** React + Vite + Tailwind + shadcn/ui web panel.

## Launch plan, metrics and open questions

Launch in one area, sign up technicians before farmers, and judge the MVP on whether requests get accepted and completed.

### Launch steps

1. Recruit and verify 10–20 technicians in Bharatpur / Chitwan before opening to farmers.
2. Onboard farmers through local agrovets, dairy cooperatives and in-person sign-up.
3. Run a staffed admin desk during the pilot to rescue unmatched requests by phone.
4. Review every cancelled, unmatched and disputed request weekly and fix the flow.

### Metrics to track

- Share of requests accepted, and time to first accept (emergency vs scheduled).
- Share of accepted requests completed and paid.
- Repeat requests per farmer within 30 days.
- Active technicians per week and jobs per technician.
- Average rating and number of issues raised.

### Open questions

- [ ] Which qualifications count as "verified", and which services can each role perform?
- [ ] Pricing: by distance or by experience? Recommended for v1: a fixed base fee per service plus a distance-based travel fee, no experience pricing yet. Does Vetlink take a commission in v1?
- [x] Medicine (decided): the vet or technician carries and supplies medicine for now; it is billed as a separate line at the visit.
- [x] Admin desk (decided): yes, it runs 24/7 for emergencies during the pilot.
- [ ] Which animals are in scope at launch: cattle and buffalo only, or goats and poultry too?

## Nepal launch readiness

Vetlink can go live in Nepal once four blockers clear: a Nepal company (with investment approval if any owner is foreign), an e-commerce listing, the platform audit and complaint system, and council-registered technicians. Facts are as of December 2026; confirm each with a Nepal lawyer and tax adviser before launch.

The last column shows what each stage needs: a demo with test data, a cash-only pilot in one district where Vetlink takes no fee, and the public MVP.

| Area | What Nepal requires | What Vetlink does | Gate |
| --- | --- | --- | --- |
| Company and ownership | A foreign investor needs Department of Industry approval under FITTA, then incorporation at the Office of the Company Registrar. The general minimum is NPR 20 million per foreign investor; IT-based industries may have no minimum on the automatic route (source). | Decide who owns Vetlink. If an Indian or other foreign founder holds shares, apply as an IT platform and allow 4–8 weeks (source); a company owned by a Nepali co-founder is the faster path. | **Blocker** — Demo: skip. Pilot: skip. MVP: required. |
| E-commerce listing | The E-Commerce Act 2081, in force since 15 April 2025, makes every seller of goods or services online list on the Department of Commerce, Supplies and Consumer Protection portal; unlisted sellers face fines up to NPR 200,000. Intermediary platforms must sign written and digital agreements with vendors (source). | List Vetlink on the portal. Add a signed technician agreement step to onboarding. | **Blocker** — Demo: skip. Pilot: likely skip while Vetlink takes no money; confirm with a lawyer. MVP: required. |
| Platform standards | The E-commerce Guidelines (January 2026) require a system audit report, privacy and return policies, encrypted personal data, online complaint handling, e-invoices even for cash, refunds for failed payments within 7 days and records kept 5 years (source). The app must show the business name, registration and PAN/VAT numbers, grievance contact and listing number (source). | Build the complaint flow, an e-invoice per visit, a 7-day refund job, 5-year record retention and a legal footer in the app; pass a system audit. | **Blocker** — Demo: complaint and e-invoice screens with test data. Pilot: a phone complaint line. MVP: full standards and audit. |
| Professional registration | Vets register with the Nepal Veterinary Council after passing the NLEV exam (source). Technicians and paravets register with the Animal Health and Livestock Service Professionals Council; practising without registration is prohibited (source). | Admin verification records the council and registration number, checks the certificate and shows a Registered badge. No unregistered profiles in v1. | **Blocker** — Demo: registration-number field in verification. Pilot: registered technicians only. MVP: required. |
| Privacy | The Individual Privacy Act 2075 and Regulation 2077 need consent before collecting personal data; users must be able to view, change or deactivate their data. There is no data protection authority (source). | Consent screen for location and phone number, delete-account option, privacy policy in Nepali and English. | **Before launch** — Demo: consent screen. Pilot: consent and a privacy policy. MVP: required. |
| Payments | Nepalis pay with eSewa and Khalti wallets, Fonepay QR and ConnectIPS (source); merchant accounts need business KYC (source). Cash is still the most used method (source). | Price in NPR. Offer eSewa and Khalti at checkout and cash on visit with an e-invoice. Pay technicians to a bank account or wallet. | **Before launch** — Demo: Khalti test keys. Pilot: farmer pays the technician in cash. MVP: eSewa and Khalti live. |
| Tax | Standard VAT is 13%; a non-resident selling digital services to Nepali consumers also owes a 2% digital service tax (source). | Get PAN and VAT registration after incorporation. Confirm the VAT status of vet visit fees and the withholding on technician payouts. | **Before launch** — Demo: skip. Pilot: skip while Vetlink earns nothing. MVP: required. |
| Access and language | About half of Nepalis used the internet at the end of 2026 (source); 77.5% of rural households own a smartphone, but digital skills are low (source). | Nepali-first interface, picture-led service picker, call-to-book fallback, SMS status updates, works on slow 3G. | **Before launch** — Demo: Nepali toggle and call-to-book. Pilot: required. MVP: required. |
| Government services | Rural municipalities run livestock service centres that can lack staff and medicine (source); provinces fund Village Livestock Promoters to fill the gap (source). | Position Vetlink as a complement. Recruit technicians and pilot users through the municipality and local dairy cooperatives. | **Before launch** — Demo: skip. Pilot: partner one municipality or cooperative. MVP: expand partners. |

### Open questions for Nepal

- [ ] May technicians sell medicines during a visit, and does Vetlink invoice them?
- [ ] Are vet visit fees VAT-exempt, and how much tax is withheld from technician payouts?
- [ ] Which district is the pilot, and which municipality or cooperative partners there?
