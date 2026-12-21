'use strict';

const { createStartup } = require('./startup');

// This module lives for the extension host session. Never reset its guard.
let startup;

function activate(context) {
  if (!startup) startup = createStartup(require('vscode'));
  startup.activate(context);
}

function deactivate() {
  startup?.dispose();
}

module.exports = { activate, deactivate };
