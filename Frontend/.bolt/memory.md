# Project memory

## Product intent & audience

- BriefReady: one-page tool that turns vague client requests into clear project briefs. Tagline: "Vague request in, clear brief out."
- Audience: freelancers/consultants who receive ambiguous requests and need structured briefs, checklists, and client questions.
- No login, database, or Supabase. No fake/mock data — all results come from the live API.

## Brand personality & voice

- Clean, modern SaaS feel; helpful and practical rather than playful.
- Loading copy is candid and reassuring ("The server may take a minute to wake up"), error states are friendly and non-blaming.

## Visual design & UX direction

- Color system (recent restyle): soft lavender-to-white page background wash; deep indigo-to-violet gradient on the header bar, headline accent ("clear brief out."), and main "Review request" button; white cards with soft indigo-tinted shadows.
- Status group styling: Confirmed / Unclear / Missing groups use light emerald / amber / rose tinted panel backgrounds with stronger matching colored left borders.
- Text stays dark for readability; header text is white on the dark gradient bar. Status meanings still carry text labels, not color alone (accessibility).
- Disabled button is clearly distinct: grayed out, no gradient, no shadow.
- Two-column desktop layout (input left, results right); stacks to single column on mobile with request panel first; input column pinned on desktop while results scroll.
- Left column: textarea with 5000-char limit and live counter, "Try an example" (cycles sample requests), "Review request" button, privacy note, original-request panel.
- Right column: count summary, grouped status cards, editable brief, tickable checklist (strikethrough on tick), editable questions, copy buttons with "Copied" confirmation.
- Quote-bearing cards are clickable → highlight matching text in the original request (case-insensitive, fallback to first few words) and scroll into view; second click clears.
- Loading spinner + error states for API calls; response shape validated before rendering.

## Decisions, constraints & rationale

- Backend: POST `https://briefready-bmu6.onrender.com/review`, `Content-Type: application/json`, body `{"text": "..."}`; response shape: `items[{label,status,quote}]`, `brief`, `checklist[]`, `questions[]`.
- Copy buttons copy the edited text, not the original API response.
- Privacy note under textarea: "Text is sent to a third-party AI. Remove personal details." — user-facing transparency about data handling.
- No auth, no persistence; state is in-memory per session.
- Styling changes must be kept isolated from logic/layout: user explicitly separates visual passes from behavior changes.

## Open questions & assumptions

- Example sample requests are hardcoded in the client (three realistic examples) — acceptable since they're inputs, not fabricated results.
- Cold-start latency on the Render-hosted API is expected; no retry logic beyond showing the wake-up message.
- No persistence of edited briefs — assume one-shot usage per visit; confirm if saving/exporting is wanted later.