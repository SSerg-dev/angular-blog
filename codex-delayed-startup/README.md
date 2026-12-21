# Codex Delayed Startup 0.1.0

Standalone local JavaScript extension for Devin IDE on Windows. Schedules
`chatgpt.openSidebar` once, 30000 ms after activation by `onStartupFinished`.
Uses stable VS Code APIs, no runtime dependencies, and no network operations.
The host supplies `vscode`. No installation or configuration changes are performed
by the project or packaging script.

## Install and remove

1. In Devin, open the Command Palette and select **Extensions: Install from VSIX...**.
2. Choose `dist/codex-delayed-startup-0.1.0.vsix` in this project.
3. Reload if prompted, then fully exit and start Devin for startup validation.
4. In **View > Output**, select **Codex Delayed Startup** for timestamped diagnostics.

To uninstall, find **Codex Delayed Startup** (`local-tools.codex-delayed-startup`)
in Extensions, select **Uninstall**, and reload. Disabling it and reloading also
stops future scheduled openings. Optional settings you entered yourself can be
removed manually. This extension writes no settings or persistent state.

## Configuration

Set these through Devin's Settings UI or the desired settings scope yourself:

```json
{
  "codexDelayedStartup.enabled": true,
  "codexDelayedStartup.delayMs": 30000
}
```

Delay accepts integer milliseconds from 0 to 2147483647. Invalid values fall back
to 30000. Zero still schedules asynchronously. Configuration is read on activation;
reload to reschedule. Disabling before command dispatch suppresses the pending
opening. Changing delay or re-enabling does not schedule another opening in the
same host session. Missing commands and errors are logged, without retries or popups.

## Timing and restoration limitation

The interval starts when this extension's `activate()` is invoked for
`onStartupFinished`, not when the process is launched. Event-loop load and command
activation may delay execution beyond the requested interval. This is not a
real-time visibility guarantee. A new window/extension host has its own timer;
reloading creates a new session.

Codex itself also declares `onStartupFinished` and `onUri`. Its contributed views
and custom editor may activate/initialize it independently. In the installed
version, `chatgpt.openOnStartup` defaults to false; setting it true calls the same
sidebar-opening handler immediately during Codex activation. Restoring a visible
Codex view can resolve its webview before our timer fires, even with that setting
false. `retainContextWhenHidden` preserves webview context while hidden in a session;
it is not itself a cross-restart restoration setting.

There is no supported API used here to block another extension's activation or
intercept IDE view restoration. Consequently this extension cannot prevent early
Codex initialization or enforce a blank Codex UI for the first 30 seconds. It only
delays its own opening command. Before controlled timing tests, manually ensure
`chatgpt.openOnStartup` is false, close Codex editor tabs, and switch away from/hide
Codex views before exiting. These steps reduce restoration triggers but do not
disable Codex's own startup activation. No global settings are changed automatically.

The verified Codex handler catches its own focus errors. Our log's “Command
completed” means the command resolved; it does not prove visible UI. Inspect Codex
diagnostics and perform visual validation if the sidebar does not appear.

## Build and automated verification

From this directory, with Node.js 18+ and Python 3.9+ available:

```powershell
npm test
npm run package
```

No `npm install` is needed. Tests use Node's built-in test runner and fake timers/API.
Packaging uses Python's standard library and checks ZIP integrity, manifest XML,
asset paths, and exact packaged file contents. A SHA256 file accompanies the VSIX.
This validates the archive without installing it; actual Devin installation remains
a manual check. `docs/DISCOVERY.md` records local evidence and `docs/VALIDATION.md`
contains the required ten-startup acceptance checklist.
