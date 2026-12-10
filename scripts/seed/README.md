# Seed data — Nepal pilot

Development data for the launch area, Bharatpur / Chitwan. Everything here is
fake: clinics, names, phone numbers and coordinates are plausible, not verified
real businesses.

Run these in the Supabase SQL editor of the project the app uses (check the
project ref in the dashboard URL matches `SUPABASE_URL` in `.env`). Paste each
file whole, with nothing selected.

## Order

| # | File | What it does |
|---|------|--------------|
| 1 | `nepal-reset.sql` | Snapshots the tables it touches into schema `seed_backup`, deletes all requests, appointments, reviews, seeded providers and clinics. Keeps real accounts and their pets. Skips any table that does not exist on the project, so it cannot fail on a missing `reviews`. |
| 2 | `nepal-seed-1-clinics.sql` | 8 clinics across Bharatpur, Ratnanagar, Khairahani, Meghauli, Gaindakot and Kawasoti |
| 3 | `nepal-seed-2-providers.sql` | 18 providers — 10 veterinarians, 8 technicians — verified, online, placed at their clinic, with Mon–Sat schedules |
| 4 | `nepal-pricing.sql` | The 16-service catalog with Nepal fees and Nepali names |

1 is optional on a database that already needs cleaning. 2–4 are idempotent, so
you can re-run them after editing.

## What the seeds give you

- **IDs:** clinics `c4e0a000-0000-4000-8000-…`, providers `7e7e0000-0000-4000-8000-…`,
  emails `…@vetlink-seed.test`. Seed providers have no password and cannot sign in.
- **Matching works immediately:** every provider is `is_verified` and `is_online`
  with a location, and six of them sit within 1 km of Bharatpur centre
  (27.6833, 84.4333).
- **Roles:** `provider_role` is `vet` or `technician`. Livestock services accept
  both; `B1`, `B4` and `B5` are vet-only, matching the MVP rule that surgery and
  certificates need a registered vet.
- **Fees:** fixed per-visit NPR, medicine always billed separately. Edit them in
  `nepal-pricing.sql`, not in the app — the app reads `base_fee_npr` from
  `service_types`.

## Testing the app against this data

The simulator defaults to San Francisco, which is thousands of km from every
provider, so nothing will ever match. Pin it to Bharatpur first:

```sh
xcrun simctl location <udid> set 27.6833,84.4333
```

Then a request from the app is visible to the seeded providers, because they
are already verified and online. Nothing accepts it automatically: until the
technician screens exist, accept it with `scripts/db/demo-technician-steps.sql`. Reset it afterwards with
`xcrun simctl location <udid> clear`.

## Undo

`seed_backup.*` holds the pre-wipe rows. The restore statements are at the bottom
of `nepal-reset.sql`. Auth users are not restorable from there — re-run the seed
file instead. Photos in Supabase Storage under `request-<userid>/` and
`pet-<petid>/` are never deleted by these scripts; clear them in the dashboard if
the old demo images bother you.

Drop the backup when you are satisfied:

```sql
DROP SCHEMA seed_backup CASCADE;
```
