# PayDesk interface

Use the Operate mode for all Back Office routes. Keep store identity visible above the working area. Reserve the dark blue-green rail for primary navigation and the quiet secondary column for related tasks. Below 64rem use the drawer and a single row of shortcuts. Never hide actions available by keyboard.

## Visual system

- Use the Tailwind tokens in src/app/globals.css. Background is the workspace, surface is a panel, line separates regions, and tint pairs with accent for selections. Action and action-hover take white text. Use the current theme for contextual text. Reserve red for errors and destructive actions.
- Use Segoe UI Variable Text with local system fallbacks. Tabular numerals align amounts. Use 14px body text, 12px table labels, 17px section titles and 25px page titles. Prefer medium text in rows and semibold for totals.
- Work in 4px increments. Use 8px between controls, 16–24px within sections, 6–8px control radii and up to 12px for groups. Use borders for separation. Reserve elevation for menus and overlays.
- Use Lucide icons with text or an accessible name. Keep focus visible. Use FormSelect for labeled choices and PayDeskSwitch for boolean settings. Associate help and errors with their controls. Return focus on dismissal.
- Within large tables, keep horizontal scrolling local. Price Book keeps product names visible and adds pinned identifiers on wide screens. Align chart ticks with their original data positions. Use a dash for missing counts. Never infer a zero from unavailable data.
- Preserve loading, retry, empty, locked and unavailable states. Show stale data explicitly if a refresh fails. Respect reduced motion in CSS and MotionConfig.
