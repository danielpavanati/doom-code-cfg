// jk-escape: evil-escape style "jk" for the integrated terminal and the chat input,
// plus a "terminal normal state" (like vterm-copy-mode while in evil normal state).
const vscode = require('vscode');

let armTimer;
let statusItem;

const setCtx = (key, value) => vscode.commands.executeCommand('setContext', key, value);

async function setTerminalNormal(on) {
  await setCtx('jkEscape.terminalNormal', on);
  if (on) statusItem.show(); else statusItem.hide();
}

function activate(context) {
  statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 1000);
  statusItem.text = '$(terminal) <N>';
  statusItem.tooltip = 'Terminal normal state: i / a / Enter to type again';
  context.subscriptions.push(statusItem);

  const reg = (id, fn) => context.subscriptions.push(vscode.commands.registerCommand(id, fn));

  // Called right after a "j" has been typed: open a short window for "k".
  reg('jkEscape.arm', () => {
    clearTimeout(armTimer);
    setCtx('jkEscape.armed', true);
    const ms = vscode.workspace.getConfiguration('jkEscape').get('timeout', 200);
    armTimer = setTimeout(() => setCtx('jkEscape.armed', false), ms);
  });

  reg('jkEscape.disarm', () => {
    clearTimeout(armTimer);
    return setCtx('jkEscape.armed', false);
  });

  reg('jkEscape.enterTerminalNormal', () => setTerminalNormal(true));

  reg('jkEscape.exitTerminalNormal', async () => {
    await setTerminalNormal(false);
    await vscode.commands.executeCommand('workbench.action.terminal.scrollToBottom');
  });

  // Generic wrapper so every normal-state key only needs one entry in commandsToSkipShell.
  reg('jkEscape.run', (args) => vscode.commands.executeCommand(args.command, args.args));

  // Swallows keys in terminal normal state so they never reach the shell.
  reg('jkEscape.noop', () => {});

  // Switching or closing terminals drops back to insert.
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTerminal(() => setTerminalNormal(false)),
    vscode.window.onDidCloseTerminal(() => setTerminalNormal(false)),
  );

  setCtx('jkEscape.armed', false);
  setTerminalNormal(false);
}

function deactivate() {
  clearTimeout(armTimer);
}

module.exports = { activate, deactivate };
