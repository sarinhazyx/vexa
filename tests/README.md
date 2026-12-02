# VEXA visual audit

Run from the project root with Node.js 22 or newer and Chrome or Edge installed:

```powershell
node tests/visual-audit.mjs
```

Set `CHROME_PATH` when the browser is installed in a nonstandard location. The script starts a temporary HTTP server, launches a temporary isolated browser profile, and writes screenshots plus computed button styles to `artifacts/visual-audit/`. It does not read or clear the normal browser profile or the user's stored site data. No npm or production dependency is required.

The responsive screenshots cover the home, login, signup, recovery, Freelancer, and Company screens at 320, 375, 430, 768, 1024, 1366, and 1920 CSS pixels. Additional captures exercise key navigation, candidate portfolio, project responsibility, proposal cancellation confirmation, and both review form layouts. Review form previews exist only in the temporary page DOM and are never submitted or persisted. The JSON report lists computed button styles and checks hover, keyboard focus, and active states for visible controls.

The same run checks the seeded TechNova records, repeat-load idempotence, acceptance of one Freelancer on multiple projects, active partnership listing, cancellation confirmation and history preservation, reapplication, replacement by another Freelancer, ongoing-project interruption, completed-project locking, and persistence after reload. It also captures the active partnership list at mobile and desktop widths and the Freelancer's approved candidature list. Set the PowerShell environment variable VEXA_FLOW_ONLY to 1 before running the script to skip screenshot capture and run only the functional lifecycle checks.
