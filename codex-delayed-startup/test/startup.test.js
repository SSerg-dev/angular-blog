'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createStartup, COMMAND } = require('../startup');

function fixture(settings = {}, overrides = {}) {
  const jobs = new Map();
  const logs = [];
  const calls = [];
  let nextId = 0;
  let channels = 0;
  let outputDisposed = 0;
  const context = { subscriptions: [] };
  const vscode = {
    workspace: { getConfiguration: () => ({ get: (key, fallback) => settings[key] ?? fallback }) },
    window: { createOutputChannel: name => {
      assert.equal(name, 'Codex Delayed Startup');
      channels++;
      return { appendLine: line => logs.push(line), dispose: () => outputDisposed++ };
    } },
    commands: {
      getCommands: async () => [COMMAND],
      executeCommand: async command => calls.push(command),
      ...overrides
    }
  };
  const startup = createStartup(vscode, {
    setTimeout(fn, delay) { const id = nextId++; jobs.set(id, { fn, delay }); return id; },
    clearTimeout(id) { jobs.delete(id); }
  });
  return { startup, settings, context, jobs, logs, calls,
    channels: () => channels, disposed: () => outputDisposed,
    async fire() { const [id, job] = jobs.entries().next().value; jobs.delete(id); await job.fn(); }
  };
}

test('default startup schedules asynchronously at 30000 ms and opens verified command', async () => {
  const f = fixture(); f.startup.activate(f.context);
  assert.equal(f.jobs.size, 1); assert.deepEqual(f.calls, []);
  const delay = [...f.jobs.values()][0].delay;
  assert.ok(delay > 29900 && delay <= 30000);
  await f.fire(); assert.deepEqual(f.calls, [COMMAND]);
});

test('configured delay and zero delay', async () => {
  for (const delayMs of [0, 1234, 2147483647]) {
    const f = fixture({ delayMs }); f.startup.activate(f.context);
    const actual = [...f.jobs.values()][0].delay;
    assert.ok(actual <= delayMs && actual >= Math.max(0, delayMs - 100));
    assert.deepEqual(f.calls, []); await f.fire(); assert.deepEqual(f.calls, [COMMAND]);
  }
});

test('invalid delays safely fall back instead of timer overflow', () => {
  for (const delayMs of [-1, 1.5, '30', NaN, Infinity, 2147483648]) {
    const f = fixture({ delayMs }); f.startup.activate(f.context);
    assert.match(f.logs.join('\n'), /Invalid delayMs/);
    assert.ok([...f.jobs.values()][0].delay > 29900);
  }
});

test('disabled startup schedules nothing', () => {
  const f = fixture({ enabled: false }); f.startup.activate(f.context);
  assert.equal(f.jobs.size, 0); assert.deepEqual(f.calls, []);
});

test('disabling while waiting prevents opening', async () => {
  const f = fixture(); f.startup.activate(f.context); f.settings.enabled = false;
  await f.fire(); assert.deepEqual(f.calls, []);
});

test('missing Codex command is logged without executing or retrying', async () => {
  const f = fixture({}, { getCommands: async () => [] }); f.startup.activate(f.context);
  await f.fire(); assert.deepEqual(f.calls, []); assert.equal(f.jobs.size, 0);
  assert.match(f.logs.join('\n'), /Command unavailable/);
});

test('command lookup and execution failures are handled', async () => {
  for (const method of ['getCommands', 'executeCommand']) {
    const f = fixture({}, { [method]: async () => { throw new Error('test failure'); } });
    f.startup.activate(f.context); await f.fire();
    assert.match(f.logs.join('\n'), /Startup opening failed: test failure/);
  }
});

test('duplicate activation and repeated callback cannot schedule or execute twice', async () => {
  const f = fixture(); f.startup.activate(f.context); f.startup.activate(f.context);
  assert.equal(f.channels(), 1); assert.equal(f.jobs.size, 1);
  const callback = [...f.jobs.values()][0].fn;
  await f.fire(); await callback(); f.startup.activate(f.context);
  assert.deepEqual(f.calls, [COMMAND]); assert.equal(f.jobs.size, 0);
});

test('dispose clears timer including handle zero and prevents reactivation', async () => {
  const f = fixture(); f.startup.activate(f.context);
  const callback = [...f.jobs.values()][0].fn;
  f.startup.dispose(); f.context.subscriptions[0].dispose(); f.startup.activate(f.context);
  await callback(); assert.equal(f.jobs.size, 0); assert.equal(f.disposed(), 1);
  assert.deepEqual(f.calls, []); assert.equal(f.channels(), 1);
});

test('disposal or disable during asynchronous lookup prevents command dispatch', async () => {
  for (const action of ['dispose', 'disable']) {
    let resolve;
    const f = fixture({}, { getCommands: () => new Promise(r => { resolve = r; }) });
    f.startup.activate(f.context); const pending = f.fire();
    if (action === 'dispose') f.startup.dispose(); else f.settings.enabled = false;
    resolve([COMMAND]); await pending; assert.deepEqual(f.calls, []);
  }
});

test('manifest has startup activation, configuration and no dependencies', () => {
  const manifest = require('../package.json');
  assert.deepEqual(manifest.activationEvents, ['onStartupFinished']);
  assert.equal(manifest.version, '0.1.0');
  assert.equal(manifest.dependencies, undefined);
  assert.equal(manifest.extensionDependencies, undefined);
  const config = manifest.contributes.configuration.properties;
  assert.equal(config['codexDelayedStartup.enabled'].default, true);
  assert.equal(config['codexDelayedStartup.delayMs'].default, 30000);
  assert.equal(config['codexDelayedStartup.delayMs'].type, 'integer');
});
