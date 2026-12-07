Shared tables and give each staff member a personal Supabase Auth identity. When someone registers Aspire Academy, that person becomes its first owner. Each manager or coach who joins later signs in with their own account and receives a membership in the same academy.

**Creating an Auth user can be automatic as part of signup.** The screenshot shows the existing *sign-in* flow for returning users. The proposed *Create an academy* flow would call Supabase signup for a new founder, or let someone who already has an Auth account sign in and continue. Your existing publishable key supports ordinary signup and sign-in. [Supabase signup documentation](https://supabase.com/docs/reference/javascript/auth-signup)

### How the three records fit together

| Record | What it represents | Aspire Academy example |
|---|---|---|
| `auth.users` | A person who can authenticate. Its primary key is `id`. | The founder and each manager have distinct user IDs. |
| `academies` | The academy itself. In your schema its primary key is **`academies.id`**. | Aspire gets one database-generated UUID shared by all its memberships. |
| `staff_members` | A person’s membership and authority within an academy. It has its own `id`, plus `user_id`, `academy_id`, `role`, and `status`. | The founder’s row links their Auth ID to Aspire as `owner`. A manager’s row links a different Auth ID to Aspire as `manager`. |

Your proposed foreign keys are correct, with one naming detail: **`staff_members.academy_id` references `academies.id`**, and **`staff_members.user_id` references `auth.users.id`**. Knowing an academy’s UUID gives someone no entitlement to join it. The active membership is what gives them access. This structure also lets an owner deactivate one manager while everyone else at the academy continues working.

### How I would implement onboarding

1. **Offer “Sign in” and “Create an academy” on the entry screen.** Returning staff go straight to sign-in. A new founder enters their academy details and verifies their personal email, or phone if you enable phone authentication.
2. **After verification, create the academy and its first owner membership in one database transaction.** The database generates `academies.id`, obtains the founder’s identity from the authenticated session, and creates their `active` membership with the `owner` role. The onboarding form supplies the academy details. The database assigns ownership only for the academy it just created.
3. **Make that transaction safe to retry.** If the founder refreshes or double-clicks, return the academy already created for them. If membership creation fails, roll back the academy insert. If the founder verifies their email and closes the browser before finishing, their next sign-in should resume setup. This gives the “simultaneous” experience you want while allowing identity verification to finish separately.
4. **Give invited staff a distinct path.** An authorized owner invites a manager to Aspire and assigns the role. The manager signs in or signs up, proves ownership of the invited identity, and accepts the invitation. The invitation determines the academy and role. The manager never needs to type an academy UUID or select their own privileges.

This also explains the blank-dashboard issue you encountered earlier. **An authenticated person with no active membership is a valid onboarding state.** The app should offer that person the appropriate next step: finish creating an academy, accept an invitation, or see that access is pending. A person whose membership was deactivated should not be able to reactivate it through signup.

### How access should work after sign-in

For an Aspire manager opening attendance, Supabase identifies the person through `auth.uid()`. Your database resolves their active `staff_members` row, obtains Aspire’s `academy_id` and the `manager` role, and enforces both conditions: **does this record belong to Aspire, and may a manager perform this action?** A manager at another academy goes through the same checks with a different academy ID. This is the established SaaS distinction between authenticating a person, authorizing an action, and isolating each tenant’s resources. [AWS tenant-isolation guidance](https://docs.aws.amazon.com/whitepapers/latest/saas-architecture-fundamentals/tenant-isolation.html) · [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)

Two project-specific points affect readiness:

- **Your current schema permits one active academy per Auth user.** It already supports many managers at one academy and different managers across academies. That is a reasonable product rule for launch. If one person later needs to manage several academies with the same login, you’ll need explicit academy selection and membership checks for the selected academy.
- **Two inventory functions still need the same authorization checks as the tables.** The earlier database review found that `record_inventory_sale` and `reverse_inventory_sale` accept an academy ID without verifying the caller’s active academy and role. Onboarding does not close that gap. Before real academies use inventory, enforce those checks and verify them with users from two different academies.

**My recommendation is to keep the existing data model.** The next implementation work is the founder-onboarding transaction, the invitation flow, and the two inventory authorization fixes. The clearest acceptance test is that a founder can refresh midway and still end up with exactly one academy, an invited manager joins that same academy with the assigned role, and neither person can read or change another academy’s records.