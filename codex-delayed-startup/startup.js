'use strict';

// Verified in installed openai.chatgpt 26.1021.22027 manifest and handler.
const COMMAND = 'chatgpt.openSidebar';
const DEFAULT_DELAY = 30000;
const MAX_DELAY = 2147483647;

function createStartup(vscode, timers = { setTimeout, clearTimeout }) {
  let activated = false;
  let disposed = false;
  let attempted = false;
  let timer;
  let output;
  let started;
  const config = () => vscode.workspace.getConfiguration('codexDelayedStartup');
  const log = message => {
    if (!disposed) output?.appendLine(`${new Date().toISOString()} ${message}`);
  };

  async function run() {
    if (disposed || attempted) return;
    attempted = true;
    timer = undefined;
    try {
      if (!config().get('enabled', true)) {
        log('Skipped: disabled before execution.');
        return;
      }
      const commands = await vscode.commands.getCommands(true);
      if (disposed) return;
      if (!config().get('enabled', true)) {
        log('Skipped: disabled during command lookup.');
        return;
      }
      if (!commands.includes(COMMAND)) {
        log(`Command unavailable: ${COMMAND}. Check that openai.chatgpt is installed and enabled. No retry this session.`);
        return;
      }
      log(`Executing ${COMMAND}; elapsed ${Math.round(performance.now() - started)} ms since activation.`);
      await vscode.commands.executeCommand(COMMAND);
      log('Command completed. Visual visibility must be checked manually.');
    } catch (error) {
      log(`Startup opening failed: ${error instanceof Error ? error.message : String(error)}. No retry this session.`);
    }
  }

  function dispose() {
    if (disposed) return;
    if (timer !== undefined) {
      timers.clearTimeout(timer);
      timer = undefined;
      log('Pending startup timer disposed.');
    }
    disposed = true;
    output?.dispose();
  }

  function activate(context) {
    if (activated || disposed) return;
    activated = true;
    started = performance.now();
    output = vscode.window.createOutputChannel('Codex Delayed Startup');
    context.subscriptions.push({ dispose });
    log('Activated by onStartupFinished.');
    try {
      const settings = config();
      if (!settings.get('enabled', true)) {
        log('Disabled: no timer scheduled.');
        return;
      }
      const requested = settings.get('delayMs', DEFAULT_DELAY);
      const valid = Number.isInteger(requested) && requested >= 0 && requested <= MAX_DELAY;
      const delay = valid ? requested : DEFAULT_DELAY;
      if (!valid) log(`Invalid delayMs; using ${DEFAULT_DELAY} ms.`);
      // Subtract setup time so the deadline is relative to activate(), not logging.
      const remaining = Math.max(0, Math.ceil(delay - (performance.now() - started)));
      timer = timers.setTimeout(run, remaining);
      log(`Scheduled ${COMMAND}: delay ${delay} ms from activation.`);
    } catch (error) {
      log(`Scheduling failed: ${error instanceof Error ? error.message : String(error)}.`);
    }
  }

  return { activate, dispose };
}

module.exports = { createStartup, COMMAND, DEFAULT_DELAY };
