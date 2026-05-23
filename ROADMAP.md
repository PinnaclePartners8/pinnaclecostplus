# AlumFab — Build Roadmap

## Architecture Decision Record

**Stack:** React + Vite (TypeScript) + Express backend  
**State:** React Context + localStorage (no DB needed initially)  
**PDF:** jsPDF + jsPDF-autotable  
**Diagrams:** SVG inline (custom, no lib)  
**Calendar:** Google Calendar API  
**Styling:** Custom CSS (no Tailwind, no component library)

---

## Foundation ✅ (Done)

| File | Status |
|------|--------|
| `src/types/index.ts` | ✅ Complete data model |
| `src/lib/calculations.ts` | ✅ Bar rounding, cost engine, hidden cost allocation |
| `src/store/AppStore.tsx` | ✅ Context + reducer + localStorage |
| `src/index.css` | ✅ Orange/white/black premium theme |

---

## Build Order (Module by Module)

### Module 1 — App Shell + Navigation
> Layout, sidebar, dark mode toggle, mobile drawer

- `App.tsx` — Router + routes
- `components/AppLayout.tsx` — Shell with sidebar
- `components/Sidebar.tsx` — Nav with icons
- `pages/Dashboard.tsx` — KPI cards placeholder

---

### Module 2 — Settings
> Company info, financial defaults, T&C template

- `pages/SettingsPage.tsx`
  - Company name, address, email, phone, BRN
  - Logo upload + size
  - Template color picker
  - Labour day rate (Rs/day)
  - Default profit margin (%)
  - Terms & conditions editor with variable guide

---

### Module 3 — Profile Builder: Bar Profiles
> The most complex foundational module

- `pages/profiles/BarProfilesPage.tsx`
  - Create/edit/delete bar profiles
  - Fields: name, length (2.5m / 5m), width (inches)
  - Width > 3": show glue combination builder (e.g. 2" + 2" = 4")
  - Price per bar
  - Applicable to: ☑ Window ☑ Door ☑ Awning
  - Role: Frame | Panel | Rail
  - Direction: Horizontal Both/One | Vertical Both/One | All Around
  - Count config (horizontal/vertical count, or rail counts per panel config)
  - List view with all bar profiles

---

### Module 4 — Profile Builder: Aluminium Profiles
> Window, Door, Awning profiles with 2D diagrams

- `pages/profiles/AluminiumProfilesPage.tsx`
- `components/diagrams/ProfileDiagram.tsx` — SVG 2D diagrams for each subtype:
  - Sliding 2/4/6/8 panels with slide direction arrows
  - Opening 1/2 panels with hinge + swing arc indicator
  - Fixed/Removable with/without frame
  - Doors same as windows but taller
  - Awnings with top-hung opening indicator

Each profile stores:
  - Type + subtype selection (shows live diagram as you select)
  - Open direction / sliding direction
  - Bar profiles assignment (multi-select from created bar profiles)
  - Consumables price (fixed Rs amount)
  - Service description (text field)

---

### Module 5 — Dimension Calculator + Costing Preview
> Given dimensions, show bar breakdown with 2D diagram

- `components/DimensionCalculator.tsx`
  - Select profile (shows diagram)
  - Enter width × height (cm)
  - Live: bar usage table, totals, 2D annotated diagram
  - Filling type + price/m²
  - Labour days + profit margin
  - Shows final price (no breakdown visible in quotation later)

---

### Module 6 — Quotation Builder
> The core user-facing module for on-site use

- `pages/QuotationPage.tsx`
  - Client select / create inline
  - Add Item flow:
    1. Pick type: Window / Door / Awning
    2. Pick profile (shows 2D diagram card)
    3. Enter W × H → live calculation
    4. Set filling, labour days, margin
    5. Service description auto-fills from profile
    6. Quantity stepper
    7. Discount per item (%)
  - After 3rd item: Hidden Costs section appears
  - Fixed Services section (Powder Coating, Installation)
  - T&C preview with variables resolved
  - Deposit % input
  - Grand total (item prices only — no cost breakdown)
  - Save as Draft / Send

- `pages/QuotationsListPage.tsx`
  - List of all quotations
  - Status badges: Draft / Sent / Accepted / Declined / Invoiced
  - Edit (with option to keep dimensions when changing profile)
  - Add fabrication commencement date → auto-adds to calendar
  - Convert to Invoice button
  - Download PDF

---

### Module 7 — Material Quantity List
> Summary of all materials needed for a quotation

- `components/MaterialList.tsx`
  - Generated per quotation
  - Grouped by bar profile: total bars needed (full + half)
  - Glass/mesh total area
  - Consumables summary
  - Printable / PDF export

---

### Module 8 — Invoice
> Converted from quotation, with payment tracking

- `pages/InvoicesPage.tsx`
  - Same view as quotation but Invoice number
  - Payment recording (partial payments)
  - Status: Unpaid / Partial / Paid
  - PDF download

---

### Module 9 — Profile Manager Pages
> Hidden cost profiles + Fixed service profiles

- `pages/profiles/HiddenCostsPage.tsx`
- `pages/profiles/FixedServicesPage.tsx`

---

### Module 10 — Accounting
> Income/expense tracking

- `pages/AccountingPage.tsx`
  - Cash book (all entries sorted by date)
  - Cash sales, expenses, purchases tabs
  - Income statement view
  - PDF export

---

### Module 11 — Calendar
> Scheduling + Google Calendar sync

- `pages/CalendarPage.tsx`
  - Month view calendar
  - Event types: Site Visit, Installation, Fabrication Start
  - Link to client + quotation
  - Google Calendar OAuth + sync

---

## Navigation Structure

```
MAIN
  Dashboard
  Quotations
  Invoices

PROFILES
  Bar Profiles
  Window / Door / Awning Profiles
  Hidden Cost Profiles
  Fixed Services

FINANCE
  Accounting
  Calendar

SETTINGS
```

---

## Quotation Item — What shows in PDF vs What's internal

| Field | Internal only | PDF |
|-------|:---:|:---:|
| Bar names & quantities | ✅ | ❌ |
| Material costs | ✅ | ❌ |
| Labour costs | ✅ | ❌ |
| Profit margin | ✅ | ❌ |
| Item service description | — | ✅ |
| Dimensions (W × H) | — | ✅ |
| Quantity | — | ✅ |
| Discount | — | ✅ (if applied) |
| Final price per item | — | ✅ |
| Hidden costs total | ✅ | ❌ (already in item prices) |
| Grand total | — | ✅ |
| Fixed services | — | ✅ |
| Terms & conditions | — | ✅ |

---

## Bar Rounding Rules (Confirmed)

```
Bar = 5m standard length:
  Raw: 0.8m  → Round to: 2.5m  (half)   → 0.5 bars
  Raw: 1.8m  → Round to: 2.5m  (half)   → 0.5 bars
  Raw: 3.2m  → Round to: 5.0m  (full)   → 1.0 bar
  Raw: 9.0m  → Round to: 10.0m (2 full) → 2.0 bars
  Raw: 12.0m → Round to: 12.5m          → 2.5 bars
  Raw: 12.1m → Round to: 15.0m (3 full) → 3.0 bars

Cost = barsUsed × pricePerBar
  (0.5 bars = half price)
```

---

## Hidden Cost Rule (Confirmed)

```
ONLY activates when items > 2

Total hidden = sum of all selected hidden cost profiles
Per item share = totalHidden ÷ numberOfItems

Example: 3 items, Rs 3000 hidden
  → Rs 1000 added to each item
  Item 1: Rs 5400 + 1000 = Rs 6400
  Item 2: Rs 4000 + 1000 = Rs 5000  
  Item 3: Rs 3000 + 1000 = Rs 4000
```
