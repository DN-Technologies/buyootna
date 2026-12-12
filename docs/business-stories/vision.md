# Vision

## The problem

A Kuwaiti real-estate company or office already posts stories on Buyootna, and a company already keeps a client book («قائمة العملاء»). But the two don't talk to each other:

- Every story is public: a company can't send an offer to its VIP investors only.
- A viewer who likes a property can only reply in chat; nothing records that they were interested, and nobody follows up.
- The business can't see which stories brought inquiries or viewings.
- Offices have no client book at all.

## The goal

Stories become the front door of a small, dependable sales system for companies **and** offices:

| Pillar | What the business gets | Features |
|---|---|---|
| Social publishing | Stories that carry a live property card, a poll, a video tour, an investment summary, a template | B1, B2, B4, B5, B6, B8, F4 |
| Audience | Client lists, smart segments, private stories, exclusions, a preview of who will see it | A1–A5 |
| Marketing automation | Scheduling, early access, campaigns, collections, matching | F3, B7, E1, E3, F5, D2 |
| Lead generation | «مهتم», «اطلب تفاصيل», questions, viewing requests, a leads inbox | C1–C4, B3 |
| Analytics and team | Campaign and matching insights, employees, approvals | E2, D3, F1, F2 |

## Principles

1. **One product, not a second dashboard.** Everything lives in the existing mobile app, inside the story composer, the story studio and the client book.
2. **The basic story stays one tap.** A business that only wants to post a photo sees no new steps. Everything else sits behind «خيارات متقدمة».
3. **The server decides who sees what.** A private story is filtered in the database query, never in the app.
4. **Real numbers only.** Analytics count recorded events. Estimates (yield, matching score) are labelled as estimates.
5. **No unsolicited messages.** Nothing is posted or pushed to customers without the business choosing it; customer preferences are used only when the customer shared them with that business, or the business recorded them itself.
6. **Beta first.** Each feature reaches testers in Buyootna Beta before anyone else.

## Who it serves

- **Company owner** (شركة): publishes, manages clients, runs campaigns, later invites employees.
- **Office owner** (مكتب عقاري): the same, with the office's own client book.
- **Customer** (individual persona): sees stories meant for them, taps «مهتم», asks a question, books a viewing, shares preferences with a business they trust.
- **Employee** (last phase): creates stories for the business; a manager approves them.

## Out of scope for now (owner decisions, see `decisions.md`)

- English and left-to-right screens: the app is Arabic only today. New text is kept in one strings file per feature so a later app-wide English project can translate it.
- Web portals: the companies/offices web portals have no stories or clients today; everything here is mobile.
