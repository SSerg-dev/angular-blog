# Phase 03 — verification and manual acceptance

Verified on 2026-12-19 with Node v26.11.1 and Python 3.14.8:

- `npm test`: 11 passed, 0 failed, 0 skipped.
- `npm run package`: passed ZIP integrity, XML parsing, asset paths and exact
  packaged-source comparisons; local VSIX and SHA256 sidecar created.
- Original Codex manifest and bundle SHA256 values match the discovery baselines
  after implementation; no writes were made to the original extension.
- No install, IDE settings, Hermes or MCP changes were performed.

VSIX SHA256:
`2e3cf162a5cf20b9b849692cbd7b820f74884094c82390f1b63648503d468ed7`.

Automated coverage: default/custom/zero/invalid delay; disabled startup; disable
during wait/lookup; missing command; lookup/execution failures; duplicate activation
and callback; timer cancellation including handle zero; disposal during lookup;
manifest defaults and absent dependencies. These tests mock VS Code and timers.
They do not test actual rendering, IDE restoration, or wall-clock scheduling accuracy.

## Required manual checks (not yet performed)

Install the supplied VSIX yourself. Confirm it loads without activation errors.
With a shorter configured delay, verify it opens accordingly, then restore 30000.
Disable the helper, reload and confirm no timer is scheduled. Disable Codex temporarily
and verify the unavailable-command log; re-enable it afterward. Close/reload the host
before expiry and verify the old host performs no delayed opening.

Compare two full restarts in the same workspace: first leave Codex visible, then
close Codex editor tabs and switch away from/hide Codex. Record whether the visible
view is restored before the helper's execution log. Check effective
`chatgpt.openOnStartup` yourself; false prevents Codex's explicit startup focus, but
does not prevent restoration or background activation. Do not treat a restored view
as proof that this helper executed early.

## Final ten consecutive startups

Set helper enabled=true, delayMs=30000. Use the same workspace/profile and controlled
hidden Codex view state before every exit. Fully exit all Devin windows, then launch
again. Record the activation and execution timestamps in **Codex Delayed Startup**,
elapsed milliseconds from the execution log, exactly one dispatch, visible Codex UI,
and any early restoration. Agree a practical upper timing tolerance for machine load;
the timer cannot guarantee exact rendering at 30000 ms. Reset the consecutive-success
count after any failure. Do not count Reload Window as a full IDE startup.

| Run | Activation time | Dispatch elapsed ms | One dispatch | UI visible after dispatch | Early UI/restoration | Result |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Pending | | | | | |
| 2 | Pending | | | | | |
| 3 | Pending | | | | | |
| 4 | Pending | | | | | |
| 5 | Pending | | | | | |
| 6 | Pending | | | | | |
| 7 | Pending | | | | | |
| 8 | Pending | | | | | |
| 9 | Pending | | | | | |
| 10 | Pending | | | | | |

Strict “no early Codex initialization” is unsupported and cannot be signed off by
this extension. Sign off delayed command dispatch separately from restoration.
