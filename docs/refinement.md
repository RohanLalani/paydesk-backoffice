# Back Office audit and implementation review

What this repo does: PayDesk is a static web and Tauri client for store administration. This review assumed several staff using independent windows, long product lists and overlapping reads over variable network connections.

## Work checklist

- [x] Map pages, shared UI, auth, store selection, API helpers, build and desktop wrapper.
- [x] Establish baseline, remove unused scaffolding, and check formatting parity.
- [x] Redesign shared surfaces, then refine navigation, authentication, store selection, dashboard, inventory and placeholder screens.
- [x] Build, inspect browser captures, exercise keyboard and request behavior, and review changed files.
- [ ] Verify authenticated writes, billing, hardware and native packaging in a dedicated test environment.

## Must fix

1. **Responses could arrive out of order** (DashboardOverview, InventoryOverviewWorkspace, PriceBookWorkspace). These components displayed the last response to finish. A slow earlier filter or range could overwrite the current result. Queries now include the store and effective parameters and forward cancellation to fetch. Without this fix staff could read the wrong period or product list.
2. **Hidden drawer links could receive focus** (BackOfficeShell). Offscreen links remained in the tab sequence. The closed drawer is now inert, and the underlying workspace is inert while it is open. Without this fix Tab could leave the visible interface.
3. **Trend labels moved away from their data** (SalesTrendCard). The chart spread a filtered list of labels evenly, including a short final interval. Labels now use original point indices. Without this fix a peak could appear under the wrong time.

## Should fix

4. **Search repeated requests** (PriceBookWorkspace). The raw filter object changed on every keystroke even while the search text was debounced. The query now uses only effective parameters. Otherwise typing four letters can start four redundant reads before the final search.
5. **Formatters were rebuilt per cell** (currency.ts and inventory workspaces). Repeated construction slowed large lists. Ten consumers now share the same locale-sensitive USD formatter. A local Node comparison of 10,000 identical outputs took 393.3 ms before and 7.6 ms after. This measures formatting only.
6. **The test suite only inspected switch markup** (scripts). Scanner suffixes, length limits, check digits and currency rounding could regress without detection. The new retail script checks these cases. Purchase and subscription integration tests remain outside this client test suite.
7. **Unused scaffolding obscured implemented features** (package.json and src). Searches found no Axios usage and 25 empty tracked modules. Removing them leaves fetch as the existing request path and avoids carrying an unused dependency.

Verdict: The local changes address the reproduced client issues. Run integration checks before a release.

## Change review

What this change does: The shared shell, theme and workspace styles reach the entire route tree. The changes also reduce overlapping reads, improve keyboard behavior and remove duplicate formatting. The API paths, request parameters, permissions, validation and pricing formulas remain in place.

Tests used synthetic responses with all browser network requests intercepted. The sweep checks page errors and document overflow. It does not prove that every nested table, data state or permission combination works. Nine routes were captured at 1440×900 and 1280×720 in light mode and 1920×1080 and 820×1024 in dark mode. Other routes received one size each. The checks covered login tab order, role choice, the create-store dialog, Escape and focus return, the sales period selector and rapid typing against 50 products. Incomplete inventory fixtures exposed missing counts. The initial inventory and purchase captures used invalid fixtures and are unsuitable for comparisons.

Not checked: The sibling backend was inventoried only. No live login, write, checkout, actual scanner, native installer, or separate cashier application was tested. Several routes are redirects, placeholders or subscription gates. The original recovery and footer links and notification control have no working destination. No new services were invented. Some local dialogs and workspace controls still use their own styles. Review live data and role combinations before release.

## Local checks

Use npm ci from a clean checkout and npm run dev for the development server. Configure a nonproduction API for interactive testing. The client defaults to the hosted API if unconfigured. Use npm run desktop:dev for Tauri. Run npm test, node scripts/test-retail.mjs (Node 24), npm run lint, npx tsc --noEmit, npm run build and cargo check --locked --offline --manifest-path src-tauri/Cargo.toml. The static export goes to out.

## Route coverage

These are the route entries reached through page changes, shared styles, the shell or their destination. Aliases do not have separate designs.
- /analytics
- /bank
- /billing
- /customers
- /dashboard
- /departments
- /employees
- /inventory/overview
- /inventory
- /inventory/price-book
- /inventory/purchases/detail
- /inventory/purchases/new
- /inventory/purchases
- /login
- /logs/activity
- /logs/inventory
- /logs/item-logs
- /logs/multi-pack
- /logs
- /logs/transactions
- /lottery
- /loyalty/customer-summary
- /loyalty/item-based-program
- /loyalty
- /loyalty/points-program
- /loyalty/punch-card-program
- /loyalty/spend-based-program
- /loyalty/summary
- /loyalty/tiered-loyalty-program
- /loyalty/visit-based-program
- /
- /permissions
- /product-setup/categories/details
- /product-setup/categories
- /product-setup/departments
- /product-setup/inventory-adjustment-reasons
- /product-setup
- /product-setup/price-groups/details
- /product-setup/price-groups
- /product-setup/refund-reasons
- /product-setup/taxes
- /products/inventory-adjustments
- /products/inventory
- /products/item-logs
- /products/items
- /products/multi-pack-pricing
- /products/new
- /products/orders
- /products
- /products/price-book
- /products/promotions/edit
- /products/promotions/new
- /products/promotions
- /products/purchases
- /products/recipes
- /products/shelf-labels
- /recipe-suite
- /reports
- /send-to-pos/multi-pack-review
- /send-to-pos
- /send-to-pos/promotions-review
- /services
- /settings/account
- /settings/receipt
- /settings/store/billing
- /settings/store/general
- /settings/store
- /settings/store/payees
- /settings/store/permissions
- /settings/store/services
- /store-select
- /stores
