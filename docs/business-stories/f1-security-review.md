# F1 «فريق العمل»: security review

Business Stories F1 lets the owner of a company or office let other Buyootna
users post stories for it. That is the first time anyone but the account
that owns a persona can act for it, so this review comes before the code.
It is also the PR description's first section.

## 1. The rule this must not break

Today, a request acts as exactly one persona: the JWT's `ident`, which
`JwtStrategy.validate` accepts only if `identity.userId === sub`
(`apps/api/src/features/auth/strategies/jwt.strategy.ts`). Every endpoint
(chat, payments, invoices, clients, leads, settings, ads) trusts
`RequestUser.identityId` as "the caller is this persona".

**F1 does not change that.** No token, login, persona switch or existing
endpoint changes. A member never receives the business's identity in a
token and never "switches into" the business. Membership grants only a
short list of new endpoints, under `business-stories/team/:businessId/…`,
which name the business explicitly and check membership on every request.
Everything not on that list stays out of a member's reach by construction.

## 2. Who can do what

The owner is the account that owns the business persona (`identity.userId`),
acting on that persona. A member is an ACTIVE `BusinessMember` row
(business, user, role).

| Action | Owner | Manager | Editor | Anyone else |
|---|---|---|---|---|
| Invite, change a role, remove a member | ✅ | ❌ | ❌ | ❌ |
| See the members list and the activity log | ✅ | ❌ | ❌ | ❌ |
| Accept / decline an invite, leave | — | own only | own only | ❌ |
| Upload a story for the business | ✅ (as today) | ✅ | ✅ F2: a draft for review | ❌ |
| Publish a story as the business | ✅ (as today) | ✅ own uploads | ❌ (F2: only by an approval) | ❌ |
| Delete a story | ✅ any (as today) | ✅ the ones they made | ❌ | ❌ |
| Leads, clients, client lists, audiences, chat, campaigns, analytics, invoices, settings, ads | ✅ (as today) | ❌ | ❌ | ❌ |

Members' stories are always for everyone (no private audience): choosing
an audience means reading the business's clients, which members can't.
The spec lets a manager see leads and clients; F1 leaves that out (stricter);
it can be a later, separate change with its own review.

## 3. How every team request is checked (server side)

`BusinessActor` is resolved from the database on every team request, never
from the token or the app:

1. The caller is signed in (`AuthGuard('jwt')`: account not disabled or
   blocked, session valid).
2. `business-stories` and `bstories-team` are on for the caller (else 404).
3. A `BusinessMember` row exists for (`:businessId`, caller's user) with
   status ACTIVE (else 404, so a business's existence isn't revealed).
4. The business is a company or office, and its owner's account is neither
   disabled nor blocked; `bstories-team` and `business-stories` are on for
   the owner too (else 404).
5. The action's role is allowed (table above; else 403).
6. Then the existing rules run as for the owner: approved provider, running
   subscription, story limits, the listing is the business's own, content
   filter, server-side file checks.

Removing a member, a member leaving, the owner's account being disabled, or
either flag being turned off ends access on the next request: nothing is
cached and no token carries membership.

## 4. Invites

- Only the owner invites, by phone number, as MANAGER or EDITOR; at most 10
  members (invited or active).
- **No account discovery:** the answer is the same whether or not the number
  has a Buyootna account ("sent, if the number has an account"). The pending
  invite shows the masked number only; the person's name appears only once
  they accept.
- The owner's own account can't be invited; inviting someone already ACTIVE
  changes nothing.
- At most 10 invite attempts per business per hour, whether or not the
  number has an account (counted per API instance, and real invites also
  from the audit log across instances).
- What the owner can still learn: after an attempt, a pending row appears
  only for a number that has an account. That is the owner of an approved
  business, at most 10 numbers an hour, and the row shows only the masked
  number; the name appears only if the person accepts. Accepted as the
  price of letting the owner see and cancel pending invites.
- Two invites of the same person at once leave one row (unique index).
- The invitee gets an in-app notice and a push (`TEAM_INVITE`); nothing
  happens until they accept. Declining or ignoring gives no access.

## 5. Audit

- `BusinessMemberEvent`: invited, accepted, declined, role changed, removed,
  left: who did it (user id), when, and the role. Never deleted with the
  member's status changes; deleted only with the business.
- Stories record `createdByUserId` (who uploaded) and `publishedByUserId`
  (who published) for team stories; the owner's own stories leave them
  empty, meaning the owner.
- The owner's «فريق العمل» shows each member's published stories count
  and the recent activity log.

## 6. Data and storage

- Each person has their own pending upload for a business (the owner's and
  each member's), so members can't replace each other's uploads; that is at
  most 11 pending uploads per business, still bounded, and the existing
  cleanup removes expired ones.
- Deleting the business deletes its members and log; deleting a member's
  account deletes their membership rows; their published stories stay with
  the business (the user ids become dangling plain ids, shown as «عضو سابق»).

## 7. Rollout

- Behind `bstories-team` (and `business-stories`), **off in production**.
  With it off, every new endpoint is 404 and nothing else changes.
- Additive migration only (new enums, two new tables, two nullable columns on
  `Story`, a new notification type).

## 8. Tests that hold this

- Role matrix on every team endpoint: owner, manager, editor, invited (not
  accepted), removed, stranger, flag off → the expected 2xx / 403 / 404.
- Removal ends access on the next request; a disabled owner ends access.
- Invite answers are identical for a number with and without an account.
- A member's publish never touches another member's upload.

## 9. F2 «مراجعة القصص» (approvals)

- **Who:** an editor sends their own uploaded draft for review; the owner
  (on its persona) or an active manager approves, rejects or sends it back,
  each with the F1 check on every request. Nobody reviews a draft they
  prepared themselves.
- **No draft goes live without its approval.** `publish` (and scheduling)
  refuse a story whose review state is IN_REVIEW, CHANGES_REQUESTED or
  REJECTED (409 «القصة بانتظار المراجعة»), the owner's own endpoints
  included. Only an approval publishes a draft in review, and the approval
  (`reviewState = APPROVED`, who approved, and a `StoryReview` row) is
  written in the same transaction as the story going live, under the same
  re-checks as any publish (limits, subscription, own listing, content
  filter, the file on S3).
- **What a reviewer sees:** the draft's picture through a short-lived
  signed link, its text, the editor's name and the review history. Nothing
  of the editor's account beyond their name.
- **Storage:** a draft in review or sent back keeps its files for 72 hours
  (its `expiresAt`), then the existing cleanup removes it; a rejected one's
  files are deleted at once. At most 10 drafts waiting per business. A
  draft isn't replaced by the editor's next upload.
- **Reasons** for rejecting or asking for changes are 3–300 characters,
  through the content filter, and shown to the editor.
- **Audit:** `StoryReview` (SUBMITTED, APPROVED, REJECTED,
  CHANGES_REQUESTED; who, when, reason) keeps a plain story id, so the
  history outlives the story row.

