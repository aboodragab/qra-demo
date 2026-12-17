# QRAFront static portfolio demo

Open **index.html** directly in a current browser. No installation, build, API, database, .NET runtime, or local server is required. Login is prefilled with `demo.admin` / `Portfolio2026!`; any nonempty fictional credentials work. This is simulated demo access, not real authentication.

The site uses HTML, CSS, and vanilla JavaScript. All assets are local and all paths are relative. There are no frameworks, CDNs, analytics, external fonts, fetch requests, or browser-storage dependencies.

## Screens and interactions

- **Dashboard:** live totals, recent records, search, result/date/type filters, sortable columns, and attendance details with an edit action. Select a row and use View Details on touch screens; double-click or Enter also opens it.
- **Students:** search by name, ID, phone, or RFID; filter active/inactive; sort; add and edit students; activate/block; delete with confirmation; refresh the current in-memory records.
- **Attendance Logs:** search and combine status/date/type filters, select rows, and edit log type, success, and failure reason. Dashboard statistics update immediately.
- **Settings:** replace RFID cards, update a student's face image by embedding ID, enroll more images up to five, and create fictional operator accounts. Student IDs offer roster suggestions. Missing students, duplicate cards/users, invalid embeddings, and excessive images produce clear feedback.
- **Dialogs:** native focus containment, keyboard access, Escape/cancel, and confirmation for delete/reset.
- **Mobile:** collapsible navigation, stacked cards and forms, and horizontally scrollable tables. Select rows and use their action buttons without requiring a double-click.

Changes exist only in memory in the current tab. Reloading or **Reset demo** restores the original sample data. Logout returns to the login screen. No files or credentials are uploaded or saved. User-selected images are kept as temporary browser object URLs. Face enrollment is simulated; no biometric processing occurs.

## Design and data source

The interface reproduces QRAFront's XAML: Segoe UI typography, the `#0F172A` sidebar, `#F1F5F9` workspace, blue navigation and branding, white rounded cards, table columns and 42 px rows, colored rectangular controls, light dialogs, and gradient login screen. Search/filter controls, an explicit details action, a portfolio banner, and responsive behavior adapt the desktop interface for the web.

The **24 fictional students and 45 attendance records** come from the existing WPF portfolio demo. The initial roster has 21 active and three inactive students; today's attendance contains 21 successes and three rejected inactive cards. The remaining records are from the previous day. Dates follow the browser's local day so the Today cards remain useful. Historic logs retain their recorded card/student information when a student is removed or a card is replaced.

The PNG avatar fixtures are copied directly from the existing WPF demo. The Q branding recreates its original text/vector mark as HTML and a small local SVG favicon. No original WPF source files were changed.

## GitHub Pages

Publish the **contents of this directory** as a static site. Keep `index.html`, `app.js`, `styles.css`, `.nojekyll`, and `assets/` together. No build command is needed. The app also works beneath a project subpath such as `/qra-demo/`.

Navigation uses fragments (`index.html#dashboard`, `#students`, `#attendance`, `#settings`, `#login`), so deep links and reloads do not need server rewrite rules. GitHub Pages deployment was not performed.

## Browser verification

Development-only Playwright tools, screenshots, and the JSON report are in **../web-demo-tests/**, outside the deployable site. Run from the repository root:

```powershell
npm.cmd ci --prefix artifacts/web-demo-tests
node artifacts/web-demo-tests/smoke.cjs
```

The tests use the installed Microsoft Edge Chromium browser. Node and Playwright are needed only for these tests. They exercise direct `file://` entry, desktop/mobile interaction flows, validation and record updates, relative assets under a project subpath, and the absence of JavaScript errors or external/API requests. The temporary static server used for the subpath test is part of the test runner only and closes afterward.
