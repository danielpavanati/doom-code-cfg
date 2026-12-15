// Generates package.json (the keybinding list is long, so it's built here).
// Run: node build-manifest.js
const fs = require('fs');
const path = require('path');

const T = 'terminalFocus';
const INSERT = `${T} && !jkEscape.terminalNormal && !terminalAltBufferActive`;
const NORMAL = `${T} && jkEscape.terminalNormal`;
// Text inputs that are real code editors (so default:type / deleteLeft work):
// chat input, debug console, source-control commit box.
const CHAT = "(inChatInput || inDebugRepl || (editorTextFocus && resourceScheme == 'vscode-scm'))";
const VISUAL = 'editorTextFocus && vim.active && vim.mode =~ /^Visual/';

const kb = [];
const run = (command, args) => ({ command: 'jkEscape.run', args: { command, args } });

// ── Insert side: "jk" escapes ────────────────────────────────────────
kb.push({
  key: 'j', when: INSERT, command: 'runCommands',
  args: { commands: [{ command: 'workbench.action.terminal.sendSequence', args: { text: 'j' } }, 'jkEscape.arm'] },
});
kb.push({
  key: 'k', when: `${INSERT} && jkEscape.armed`, command: 'runCommands',
  args: { commands: [{ command: 'workbench.action.terminal.sendSequence', args: { text: '\u007f' } }, 'jkEscape.disarm', 'jkEscape.enterTerminalNormal'] },
});
kb.push({
  key: 'j', when: CHAT, command: 'runCommands',
  args: { commands: [{ command: 'default:type', args: { text: 'j' } }, 'jkEscape.arm'] },
});
kb.push({
  key: 'k', when: `${CHAT} && jkEscape.armed`, command: 'runCommands',
  args: { commands: ['deleteLeft', 'jkEscape.disarm', 'workbench.action.focusActiveEditorGroup'] },
});
// Visual mode: "j" moves at once (no lag); "k" moves back, then escapes.
kb.push({
  key: 'j', when: VISUAL, command: 'runCommands',
  args: { commands: [{ command: 'type', args: { text: 'j' } }, 'jkEscape.arm'] },
});
kb.push({
  key: 'k', when: `${VISUAL} && jkEscape.armed`, command: 'runCommands',
  args: { commands: [{ command: 'type', args: { text: 'k' } }, 'jkEscape.disarm', 'extension.vim_escape'] },
});

// ── Terminal normal state ────────────────────────────────────────────
const bound = new Set();
const normal = (key, cmd) => { bound.add(key); kb.push({ key, when: NORMAL, ...cmd }); };

normal('j', run('workbench.action.terminal.scrollDown'));
normal('k', run('workbench.action.terminal.scrollUp'));
normal('ctrl+e', run('workbench.action.terminal.scrollDown'));
normal('ctrl+y', run('workbench.action.terminal.scrollUp'));
normal('ctrl+d', run('workbench.action.terminal.scrollDownPage'));
normal('ctrl+u', run('workbench.action.terminal.scrollUpPage'));
normal('ctrl+f', run('workbench.action.terminal.scrollDownPage'));
normal('ctrl+b', run('workbench.action.terminal.scrollUpPage'));
normal('g g', run('workbench.action.terminal.scrollToTop'));
bound.add('g');
normal('shift+g', run('workbench.action.terminal.scrollToBottom'));
normal('shift+[', run('workbench.action.terminal.scrollToPreviousCommand'));
normal('shift+]', run('workbench.action.terminal.scrollToNextCommand'));
normal('/', run('workbench.action.terminal.focusFind'));

for (const key of ['i', 'a', 'shift+i', 'shift+a', 'enter']) {
  normal(key, { command: 'jkEscape.exitTerminalNormal' });
}

// :n C-h/j/k/l → evil-window-*
normal('ctrl+h', run('workbench.action.navigateLeft'));
normal('ctrl+j', run('workbench.action.navigateDown'));
normal('ctrl+k', run('workbench.action.navigateUp'));
normal('ctrl+l', run('workbench.action.navigateRight'));

// SPC → Doom Code which-key (same args Doom Code uses for Alt+Space in a terminal)
bound.add('space');
for (const editor of [true, false]) {
  for (const explorer of [true, false]) {
    kb.push({
      key: 'space',
      command: 'doom.whichKeyShow',
      args: { terminalFocus: true, terminalPanelOpen: !editor, explorerVisible: explorer },
      when: `${NORMAL} && ${editor ? '' : '!'}terminalEditorFocus && ${explorer ? '' : '!'}explorerViewletVisible && !whichkeyVisible`,
    });
  }
}

// Swallow everything else that would type into the shell.
const letters = 'abcdefghijklmnopqrstuvwxyz'.split('');
const others = '0123456789'.split('').concat(['-', '=', '[', ']', '\\', ';', "'", ',', '.', '`', 'backspace', 'delete', 'tab']);
const swallow = [...letters, ...letters.map((l) => `shift+${l}`), ...others, ...others.filter((k) => k.length === 1).map((k) => `shift+${k}`)];
for (const key of swallow) {
  if (!bound.has(key)) kb.push({ key, when: NORMAL, command: 'jkEscape.noop' });
}

const pkg = {
  name: 'jk-escape',
  displayName: 'jk escape (local)',
  description: 'evil-escape style "jk" for the terminal and chat input, plus a terminal normal state.',
  version: '0.2.0',
  publisher: 'local',
  license: 'UNLICENSED',
  engines: { vscode: '^1.85.0' },
  extensionKind: ['ui'],
  main: './extension.js',
  activationEvents: ['onStartupFinished'],
  contributes: {
    configuration: {
      title: 'jk escape',
      properties: {
        'jkEscape.timeout': {
          type: 'number', default: 200,
          description: 'Milliseconds after "j" during which "k" escapes.',
        },
      },
    },
    commands: [
      { command: 'jkEscape.enterTerminalNormal', title: 'jk escape: Terminal normal state' },
      { command: 'jkEscape.exitTerminalNormal', title: 'jk escape: Terminal insert state' },
    ],
    keybindings: kb,
  },
};

fs.writeFileSync(path.join(__dirname, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
console.log(`package.json written with ${kb.length} keybindings`);
