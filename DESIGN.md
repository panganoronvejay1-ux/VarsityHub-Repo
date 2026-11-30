---
version: 1.0
name: "VarsityHub — Adidas-Style Athletic Design System"
base_spec: "adidas DESIGN.md (Rectilinear Athletic Grotesk + 3px Interactive Chrome)"
palette_mode: "VarsityHub Dark Green & White (Preserved)"
---

## Overview

VarsityHub adopts the **adidas `DESIGN.md`** architectural grammar—rectilinear `0px` containers, `3px` almost-square interactive buttons and inputs, flat `1px` hairline elevation, and tracked uppercase athletic grotesk typography—paired with VarsityHub's **Dark Green & White** identity (`#14532D` / `#1E2E26`, `#22C55E`, `#FFFFFF`, `#F8FAFC`, `#E2E8F0`) and **Motion Brew** interactive components.

## Colors (Preserved VarsityHub Palette)

| Token | Value | Role |
|---|---|---|
| `primary-dark` | `#14532D` / `#1E2E26` | Primary CTA fill, active tabs, dark performance surfaces, headings |
| `secondary-green` | `#166534` | Hover fills, secondary dark bands |
| `accent-green` | `#22C55E` | Live status dots, pulse rings, progress fills, focus rings |
| `canvas` | `#FFFFFF` | Card surfaces, top navigation, primary content blocks |
| `floor` | `#F8FAFC` / `#F5F7F5` | Page background floor |
| `ink` | `#0F172A` | Primary body & display ink |
| `ink-muted` | `#64748B` / `#475569` | Secondary labels & metadata (WCAG AA compliant) |
| `hairline` | `#E2E8F0` / `#CBD5E1` | 1px structural borders & input outlines |

## Typography

- **Display & Headings (`adineue` / `Inter`):** `font-weight: 700`, `text-transform: uppercase`, `letter-spacing: 0.04em`, tight athletic line-height (`1.15`).
- **Body & Labels (`Inter`):** `font-weight: 400–600`, `tabular-nums` on all scores, standings, biometrics, and timers.
- **Buttons & Inputs (`Arial, sans-serif`):** Functional system stack (`15px–16px`, `font-weight: 500–700`) per the adidas `DESIGN.md` chrome specification.

## Shapes & Elevation

- **Containers, Cards, Modals, Nav Bars:** `0px` (`--vh-card-radius: 0px`) with `1px solid #E2E8F0` hairline borders and **flat elevation** (no heavy drop shadows).
- **Buttons, Inputs, Selects, Tabs, Chips:** `3px` (`--vh-pill-radius: 3px`, `--vh-inner-radius: 3px`)—almost-square rectilinear chrome.
- **Exceptions:** Athlete/Coach avatars, SVG data rings (`UsageRing`, `QuotaGauge`), and live status pulse dots remain circular (`9999px`) for legibility.

## Motion Brew & UI/UX Pro Max

- All Motion Brew components (`SidebarNav`, `VerifyFlow`, `OtpCode`, `RangeChart`, `QuotaGauge`, `UsageRing`, `GrowthStream`, `TeamMorph`, gliding tabs, pulse beacons, number tickers, shimmer buttons) remain active and restyled to `0px / 3px` Adidas geometry.
- `:focus-visible` green focus rings (`2px solid #22C55E`), `44px+` touch targets, and `@media (prefers-reduced-motion: reduce)` are enforced across all portals.
