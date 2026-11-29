# Grove & Glow — Sales Operations Dashboard

A responsive React admin dashboard for **Grove & Glow**, an organic wellness retailer, built from ten reference
dashboard screenshots. Everything on screen is calculated from one JSON dataset (96 transactions): there is no
backend and no invented figures.

- **Stack:** React 18, Vite 5, CSS Modules, [lucide-react](https://lucide.dev) icons, [Recharts](https://recharts.org) charts
- **Live preview:** _add your Vercel/Netlify URL here after deploying_
- **Node:** 18+ (developed and tested on Node 22)

## Setup

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build -> dist/
npm run preview    # serve the production build locally
npm test           # 22 unit tests (Node's built-in test runner)
```

Deploy as a static site (Vercel: preset *Vite*; Netlify: build `npm run build`, publish `dist`). No environment
variables or secrets.

## What's in the UI

| Area | Features |
|---|---|
| **Shell** | Sidebar with grouped nav (Menu / Tools), collapse button, light/dark pill; sticky top bar with search, notifications, account menu; bottom tab bar on mobile |
| **Overview** | 4 pastel KPI cards (icon, trend pill vs previous month, sparkline) · highlight banner · Sales analytics area chart (metric select, Week/Month) · Order status donut · Top selling products · Revenue by category donut · Revenue by region · full Transactions table |
| **Transactions** | Search, Status/Channel/Region filters (AND), sortable columns, empty state, **Export CSV** of the rows currently shown |
| **Products** | Storefront-style product cards (grid) or table; category filter, sort, derived badges, "View orders" jumps to that product's transactions |
| **Insights** | Completion / value-realised / refund-rate gauges · stacked order value by status per month · revenue by channel, region, category · units by product |
| **Settings** | Theme, compact rows, validation notes, sidebar collapse, reset (all saved in the browser); data-source facts |

### Working controls

- **Period selector** (page header): *Aug - Nov 2026* or any single month. It scopes the KPIs, charts, top products, table, Products, Insights and search. Month cards compare with the previous month (a partial latest month is compared with the same days of the month before).
- **Global search** (top bar): live results from the selected period; click a result or press Enter to open Transactions filtered to it.
- **Notifications** (bell): pending and refunded orders (with values) and a "metrics validated" notice; clicking an alert opens Transactions pre-filtered. Badge clears when read.
- **Theme**: light/dark from the sidebar, account menu or Settings; follows the system preference on first visit.
- Deep links and Back/Forward work: `#overview`, `#transactions`, `#products`, `#insights`, `#settings`.

## Required components

`Sidebar`, `Header`, `MainContent`, `StatCard` and `TransactionTable` are all present as functional components
with hooks, PascalCase names and scoped CSS Modules (`src/components`, `src/styles`). `Topbar`, the charts and the
other views are supporting components built from the reference screenshots.

## Data and metrics

`public/transactions.json` and `public/summary_reference.json` are the unchanged supplied fixtures. Nothing is hardcoded in components.

| Metric (Completed rows only) | Definition | All-time result |
|---|---|---|
| Gross sales | sum of `total_inr` | ₹67,006 |
| Completed orders | count | 67 |
| Average order value | gross sales ÷ completed orders | ₹1,000.09 |
| Units sold | sum of `quantity` | 134 |

All-time cards are cross-checked against `summary_reference.json` ("Validated from transaction records"). Revenue,
orders and units in every chart and breakdown use the same Completed-only basis, and the unit tests assert that
they reconcile with these totals. "Orders by status" and "Order value by status" intentionally include every status.

## Project structure

```
src/
  App.jsx                 state: route, period, settings, search/notification requests
  components/             Sidebar, Topbar, SearchBox, NotificationMenu, UserMenu, Header,
                          MainContent (Overview), StatCard, HighlightBanner, SalesChart, DonutCard,
                          TopProducts, BarChart, Gauge, TransactionTable, ProductsView,
                          InsightsView, SettingsView, StatusBadge, CategoryIcon, ChartTooltip
  hooks/                  useTransactions, useHashRoute, useSettings, useDismiss
  utils/                  metrics, analytics (periods, series, deltas), summaries, transactions
                          (filter/sort), format (₹, dates), csv, chartColors
  styles/                 one CSS Module per component, base.css (tokens, light + dark), shared.module.css
tests/
  utils.test.js           unit tests
  e2e/browser_checks.py   Playwright checks (results in docs/browser_check_results.json)
docs/                     screenshots + raw browser-check output
```

## How the ten references were used

The screenshots are ten different products, so they were merged into one consistent system rather than copied:

- **Layout and navigation:** left sidebar with grouped menu and Light/Dark pill (refs 3, 6, 7), top bar with search, bell and avatar (1, 2, 3, 10), collapse arrow (2), page header with period dropdown (9).
- **KPI cards:** pastel tinted cards with icon tiles (2, 6, 8, 10), trend pills (3, 8, 9) and sparklines (1, 9).
- **Charts:** smooth area chart (3, 8), donuts with legends (1, 2, 6, 7, 8), gauges (5), stacked bars (7), progress-bar rankings (6, 9), top-products list with thumbnails (2, 8, 9).
- **Banner:** dark promo card with a call to action (3, 7).
- **Product cards:** pill badges and rounded cards from the storefront shot (4).
- **Brand:** the Grove & Glow forest/leaf/sage palette from `BRAND_GUIDELINES.md` is kept throughout.

Not reproduced, because the data has nothing to back them: calendar/schedule (3), customer and user counts and avatars (1, 2, 6, 9), product photos (replaced by category-icon tiles), shipment/delivery statuses.

## Deploying

The app is a static site (hash routing, so no rewrite rules are needed).

**1. Push to GitHub** (from the project folder; create an empty repository on github.com first):

```bash
git init
git add .
git commit -m "Grove & Glow dashboard"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo-name>.git
git push -u origin main
```

`node_modules` and `dist` are git-ignored. A GitHub Actions workflow (`.github/workflows/ci.yml`) runs the tests
and the build on every push.

**2. Deploy** (either one):

- **Vercel:** *Add New... > Project*, import the repository. Framework preset **Vite**, build command `npm run build`, output directory `dist`, then *Deploy*.
- **Netlify:** *Add new site > Import an existing project*, pick the repository. `netlify.toml` already sets build `npm run build` and publish `dist`.

**3.** Open the live URL, confirm the four KPI cards and 96 rows load, then paste the URL into the *Live preview* line at the top of this file.

## Accessibility and responsiveness

- No inline styles in the project source. (The Recharts library adds its own layout `style` attributes inside chart containers at runtime.)
- Landmarks, skip link, real tables with `scope`/`aria-sort`/captions, labelled controls, live result counts, visible focus rings, `prefers-reduced-motion`.
- Every chart has its values as text (legend, labels or a screen-reader data table); status is never colour-only.
- All text/background pairs checked ≥ 4.5:1 in both themes. (The brand Muted grey `#65766E` was 4.43:1 on the page background, so it was darkened slightly to `#5B6C64`.)
- Breakpoints: ≥1401px full table · ≤1400px Region/Qty hide · ≤1100px 2-column cards · ≤1060px Product/Channel fold under the Order ID · ≤900px icon-rail sidebar · ≤600px bottom tab bar, single column · ≤480px date folds under the Order ID and a "Sort by" select appears.

## Testing

`npm test` runs 22 unit tests (metrics, filters, stable sorting, period/series/delta maths, CSV, formatting). Browser
checks ran against the production build in headless Chromium at 1440, 1024, 768, 390 and 320 px in light and dark
themes; see `ACCEPTANCE_TEST_LOG.csv`. Not tested: Firefox/Safari, real devices, screen readers.

## Troubleshooting (Windows)

- **`file watcher error: EBUSY ... OneDriveTemp`** when running `npm run dev`: the project is inside a OneDrive-synced
  folder, and OneDrive locks files while syncing. Move the project to a non-synced folder (for example
  `C:\dev\grove-glow-dashboard`), delete `node_modules`, and run `npm install` again. If it must stay in OneDrive,
  right-click the folder and choose "Always keep on this device", or pause syncing while developing.
