# Pro Badminton database baseline

The six migrations in `migrations/` capture the application schema inspected on 30 November 2026 in the Sydney project `flyvqsuovlamnybuvxgq` (PostgreSQL 17.6). Apply them in filename order to a fresh Supabase database using the normal migration role with ownership equivalent to `postgres`. The historical SQL under `src/lib/supabase/` documents earlier versions and fixture repairs. Replaying it alongside this baseline would install overlapping definitions.

| File suffix | Sydney inventory |
| --- | --- |
| `extensions_and_types` | Three application extensions in `extensions` and 20 ENUMs with their original label order |
| `tables` | 19 tables, 211 columns, RLS enabled on all tables and six column comments |
| `constraints_and_indexes` | 106 constraints, including 30 foreign keys, and 52 standalone indexes. Constraints create the other 27 indexes. |
| `routines` | 26 database routines and per-signature execution grants |
| `views_and_triggers` | The invoker-security membership view, 31 table triggers and the database-wide `ensure_rls` event trigger |
| `policies_and_grants` | 66 row policies and explicit access grants for the existing relations |

## Decisions to retain during rehearsal

- Sydney grants all table privileges on its application relations to `anon`, `authenticated` and `service_role`. Its row policies target `authenticated`. The baseline reproduces these existing grants, including privileges broader than the Data API uses. Review any privilege reductions as a separate change after parity testing.
- Sydney gives 24 public routines execution privileges through `PUBLIC`. Its receipt adjustment and clearance RPCs have narrower grants. These differences are explicit in the routines migration.
- Future-table exposure follows the destination project's default privileges. Keep automatic API access unchecked in Mumbai and declare grants in future migrations. Sydney's broad future-object defaults are the deliberate configuration difference.
- The receipt coverage exclusion constraint requires `btree_gist`. Sydney's separate `student_payments_receipt_shape` check has `NOT VALID` status. PostgreSQL still enforces that check on new or updated rows.
- Supabase provisions the managed schemas, built-in roles and platform event triggers. Sydney also had `plpgsql`, `pg_stat_statements` and `supabase_vault` installed. Compare those managed components during rehearsal. The application event trigger can already exist when automatic RLS was selected during project creation.
- Inspection found no Storage buckets, published tables, custom Auth user triggers or policies in the managed schemas. Auth settings, service secrets and the deployed `clever-endpoint` Edge Function are separate project configuration and deployment work.

## Verification status

On 4 December 2026 the hosted Mumbai project `jbqlhdjksthalohdqxsg` was compared with Sydney after applying the baseline and the seventh enquiry-enrollment migration. The application table and view definitions, column types and defaults, ENUMs, constraints, indexes, policies, functions, triggers, and application extension placement matched. Some column ordinals differ. The enrollment RPC grants execution to authenticated users in both projects. Only Sydney also grants that RPC to the service role.

The app reads `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. With the Supabase CLI installed and logged in, run `npm run db:types` from the repo root to regenerate types for the project named in the environment. Set the same two variables in each hosting environment before building it.

Mumbai returned HTTP 200 for a signed-out Data API read. Signed-in feature and cross-academy tests are pending. Mumbai's CLI migration history table was absent at inspection time. Record the seven manually applied migration versions before using CLI push for subsequent migrations.
