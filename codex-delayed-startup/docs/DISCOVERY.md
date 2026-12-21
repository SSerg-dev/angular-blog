# Phase 01 — verified local discovery (2026-12-19)

All inspection was read-only and offline. No guessed command identifiers are used.

| Evidence | Finding |
| --- | --- |
| `C:/Users/Shaba/.devin/extensions/extensions.json` | Registered `openai.chatgpt` version `26.1021.22027`, win32-x64 |
| `C:/Users/Shaba/.devin/extensions/openai.chatgpt-26.1021.22027-win32-x64/package.json` | Command `chatgpt.openSidebar`, title `Open Codex Sidebar`; engine `^1.96.2`; activation `onStartupFinished`, `onUri` |
| Same manifest | `chatgpt.openOnStartup` boolean default false; primary and secondary sidebar webviews; `chatgpt.conversationEditor` custom editor |
| Same extension's `out/extension.js`, character offset 2560083 | Registers `chatgpt.openSidebar` with handler `ru` |
| Same bundle, offset 2209115 | `ru` opens the version-selected view container and focuses its view; catches and logs focus failures |
| Same bundle, offset 2561198 | `openOnStartup` true invokes `ru()` independently of this helper |
| Same bundle, offsets 2559664, 2559788, 2354060 | Registers sidebar providers with `retainContextWhenHidden`; `resolveWebviewView` initializes the webview |
| `C:/Users/Shaba/AppData/Local/Programs/Devin/resources/app/package.json` | Devin version `1.141.2`, compatible with helper engine range |
| Devin `out/vscode-dts/vscode.d.ts` | Stable command, configuration, OutputChannel and subscription/disposal APIs present |
| Devin `out/vs/workbench/api/node/extensionHostProcess.js` | `onStartupFinished` event support and command/output implementation present |

Other Codex copies exist under `.vscode` and `.windsurf`; they are not the target.
The helper uses no proposed API and does not declare an extension dependency that
would force Codex activation. Static compatibility is verified; runtime installation
and UI behavior remain manual validation, not claimed as tested.

Restoration conclusion: the host can resolve a contributed Codex view independently
of our delayed command. Codex initializes its webview in that resolver. Therefore
restoration can bypass this helper's delay. Actual early restoration on this user's
next startup has not been observed; compare visible and hidden prior view states
using the manual protocol. Early initialization cannot be prevented by this helper
through supported APIs. Codex independently requests startup activation regardless.

Baseline SHA256 values for the inspected originals:

```text
package.json      D6E4EE06A19A7F82462E85FFF1B82F112ADF3DA05EC0D32C8B10F59941D84D93
out/extension.js  A9CC6736CD2C2D22F6CF43FC5763D5F8A873E4F741F522B44A600B1926F4E627
```

No original extension, global IDE setting, Hermes configuration or MCP configuration
was modified. The project lives in the authorized workspace as a self-contained
`codex-delayed-startup` directory; it does not depend on the Angular application.
