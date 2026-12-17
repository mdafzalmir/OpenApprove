# UI Styling & Motion Rules

## Stack

- Tailwind CSS v4 (CSS-first `@theme` in `src/app/(frontend)/globals.css`).
- shadcn/ui components copied into `src/components/ui/` (Radix primitives). Customize them; do not wrap them in extra abstraction layers.
- Icons: `lucide-react` for UI icons. `react-icons` **only** for brand/social logos (e.g. `FaInstagram`, `FaFacebook` from `react-icons/fa6`).
- Charts: Recharts via the shadcn `chart` component.
- No dark mode in v1. Tokens are semantic so it can be added later.

## Design tokens (source of truth)

| Token     | Value     | Use                                         |
| --------- | --------- | ------------------------------------------- |
| `--teal`  | `#003B46` | Sidebar, primary buttons, headings          |
| `--mint`  | `#00A19B` | Accent, active states, progress, focus ring |
| `--ice`   | `#E4DDD3` | Subtle fills, chips                         |
| `--paper` | `#f8f6f1` | App background                              |
| `--ink`   | `#173238` | Body text                                   |
| `--muted` | `#6b7778` | Secondary text                              |
| `--line`  | `#e2e6e2` | Borders, dividers                           |

shadcn semantic variables map onto these: `--primary` = teal, `--background` = paper, `--foreground` = ink, `--border`/`--input` = line, `--ring` = mint, `--accent` = a soft ice tint (hover backgrounds in menus), `--muted` = soft paper tint (backgrounds) and `--muted-foreground` = `#6b7778` (secondary text). Because shadcn already owns the name `--muted`, the brand muted text color is used through `text-muted-foreground`. Never use raw hex values in components; use Tailwind classes backed by tokens (`bg-teal`, `text-ink`, `border-line`, `bg-mint`, `bg-ice`, `bg-paper`, `text-muted-foreground`).

## Typography

- Headings and metric numbers: `Playfair Display` (`font-display`).
- Everything else: `DM Sans` (`font-sans`).
- Loaded with `next/font/google`, `display: swap`, exposed as CSS variables.
- Numbers in tables/metrics use `tabular-nums`.

## Layout

- Breakpoint for app chrome: **900px** (`nav:` custom breakpoint).
- Desktop (>= 900px): left sidebar, teal background, `245px` expanded, `76px` collapsed (icons only, tooltips on hover). State persisted in a cookie (`sidebar_state`) and read on the server to avoid layout flash.
- Mobile (< 900px): fixed bottom bar, `h-16`, `z-50`, padded with `env(safe-area-inset-bottom)`. Max 5 slots: 4 tabs + `More`. Active tab shows a mint pill behind the icon. `More` opens a bottom sheet that slides up.
- Content max width `1200px`, page padding `16px` mobile / `32px` desktop.
- Touch targets >= 44px.

## Status pill colors

Planned: ice / ink · Draft: line / muted · In review: amber · Approved: mint · Revision requested: rose · Scheduled: sky · Published: teal. Each pill always has a text label.

## Motion (CSS only, no animation JS library)

- Animate only `transform` and `opacity` (plus `grid-template-rows` for accordions and `width` for the sidebar). Durations 150–250ms, easing `cubic-bezier(0.2, 0.8, 0.2, 1)`.
- Page/tab change: subtle fade + 4px rise (`animate-page-in`). Use the View Transitions API only where supported, never required.
- Modals/sheets: backdrop fade, content scale-in (dialog) or slide-up (sheet) using `tw-animate-css` classes from shadcn.
- Accordions/collapsible cards: Radix Collapsible/Accordion with height keyframes based on `--radix-collapsible-content-height`.
- Progress bars: `transition-[width] duration-500`.
- Loading: skeleton shimmer for lists, upload progress bar, Meta sync spinner on the button itself.
- Buttons: `active:scale-[0.97]` tactile press.
- **Always** respect `prefers-reduced-motion: reduce` (global rule in `globals.css` that disables animations and transitions).

## Accessibility

- Visible focus ring (mint, 2px offset) on every interactive element.
- Color contrast AA minimum. Icon-only buttons have `aria-label`.
- Dialogs trap focus (Radix handles it). Toasts are announced politely (sonner).
