# Design system

The values are in `source/app/tokens.css`. This page lists the components that use them.

## Rules for every component

- Each button, field, tab and link row is 44 px high or more.
- Keyboard focus shows a 2 px ring with a 2 px space. The ring is gold on dark areas and dark gold on light areas.
- Cards have a 1 px border and no shadow. The border gets darker on hover.
- Icons are Lucide, 20 px, with a 1.5 px line.
- Text uses Inter 400 or 600. Prices and tables use equal-width numbers.

## Components

| Component | Design | Used for | Source |
|---|---|---|---|
| Button, primary | Flat gold, dark text, 8 px radius | One main action in each area | Change `ui/button.tsx` |
| Button, secondary | 1 px border, no fill | Other actions | Change `ui/button.tsx` |
| Text link | Dark gold on light, gold on dark, underline | Actions inside text | Change `ui/button.tsx` |
| Button states | Disabled: muted fill. Loading: spinner, and the width stays the same | All buttons | Change `ui/button.tsx` |
| Field and select | Label above, help text below, 6 px radius. Error text with an icon | All forms | Change `ui/input.tsx`, `ui/native-select.tsx`, `ui/field.tsx` |
| Tabs | Text with a 2 px gold underline | Listing types, dashboards | Change `ui/tabs.tsx` |
| Chip | Status chip, or filter chip with a remove button | Cards, active filters | Change `ui/badge.tsx` |
| Breadcrumbs | Links with a small arrow between them | All inner pages | Change `ui/breadcrumb.tsx` |
| Pagination | Real links, with previous and next | Browse pages | Change `ui/pagination.tsx` |
| Sort menu | A select with a visible label | Browse pages | Uses the select |
| Table | Plain lines, numbers on the right | Price breakdown, dashboards | Change `ui/table.tsx` |
| Dialog | Centred on desktop. Focus stays inside, and Esc closes it | Payment, confirmation | Change `ui/dialog.tsx` |
| Bottom sheet | Opens from the bottom on a phone | Filters | Change `ui/drawer.tsx` |
| Photo viewer | Full screen, arrow keys, room label and count | Listing photos | Change `site/gallery.tsx` |
| Listing card | Photo 4:3, chip, price, title, place, facts | Home, browse, similar listings | Change `site/listing-card.tsx` |
| Photo | Fixed shape. House icon when there is no photo | All photos | Change `site/photo.tsx` |
| Loading shape | Flat cream block in the shape of the content | Browse, listing | Change `ui/skeleton.tsx` |
| Empty state | One sentence and one button | No results, no data | Change `ui/empty.tsx` |
| Error state | What happened, and a "Try again" button | Failed load | New |
| Toast | Short message at the bottom right | After an action | Change `ui/sonner.tsx` |
| Header, drawer and footer | See page 1 of the brief | All public pages | Change `site/header.tsx`, `site/footer.tsx` |
| Logo | Gold on dark, or dark on light | Header, footer, sign-in, dashboard | Done: `site/logo.tsx` |

## What goes away

- The Fraunces font, and Inter 500 and 700.
- Gold gradients, shine, glow, grain, blur and the gold frame.
- Small capital labels with wide spacing.
- Card lift, photo zoom and fade-in movement.

## Differences to know

- The header links are 15 px, as the brief says. This size is not in the type scale, so it stays a single exception.
- Old pages keep the old styles until their turn. The old styles go when the last page changes.

## Update, 20 December 2026

- Photos and large panels use a 16 px radius (`--radius-photo`).
- Listing cards have no border. The photo carries the shape.
- The search bar and the payment panel use the float shadow.
- Headings on every page, including the dashboards, use Inter.
