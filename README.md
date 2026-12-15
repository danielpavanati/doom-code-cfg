# VS Code configuration

Doom Emacs–style VS Code setup built on [Doom Code](https://marketplace.visualstudio.com/items?itemName=bearylabs.doom), VSCodeVim and VSpaceCode which-key, with bindings ported from my Doom Emacs config.

## Layout

| Path | What |
|---|---|
| `User/settings.json` | User settings (`%APPDATA%\Code\User\settings.json`) |
| `User/keybindings.json` | User keybindings (`%APPDATA%\Code\User\keybindings.json`) |
| `extensions.txt` | Installed extensions (`code --list-extensions`) |
| `extensions/jk-escape/` | Local extension: `jk` escape for the terminal and chat input |

## Bindings ported from Doom Emacs

| Key | Action |
|---|---|
| `jk` (insert) | Escape to normal mode |
| `K` (normal) | Documentation hover |
| `SPC e` | Toggle project sidebar |
| `SPC E` | Reveal current file in sidebar |
| `SPC c X` | Project diagnostics (Problems) |
| `SPC o f` | New frame (new window on the same project) |
| `C-h/j/k/l` (normal, sidebar) | Move between windows |
| `C-M-x` | Command palette (M-x) |

Line numbers are relative. The title bar is hidden entirely (like an undecorated Emacs frame): move/resize with `Win+arrows`, close with `Alt+F4`.

## jk-escape

- **Terminal:** `jk` erases the `j` and enters a *terminal normal state* (status bar shows `<N>`):
  `j`/`k`, `C-e`/`C-y` scroll lines · `C-d`/`C-u`, `C-f`/`C-b` scroll pages · `gg`/`G` top/bottom ·
  `{`/`}` previous/next command · `/` find · `SPC` which-key · `C-h/j/k/l` windows ·
  `i`/`a`/`I`/`A`/`Enter` back to typing. Other keys are swallowed.
  Disabled while a full-screen program (vim, htop, less) is running.
- **Chat input, debug console, source-control commit box:** `jk` erases the `j` and returns focus to the editor.
- **Visual mode:** `jk` exits to normal mode (the `j` motion is undone).
- Timeout between `j` and `k`: `jkEscape.timeout` (default 200 ms).

## Install

```powershell
# settings
Copy-Item User\*.json "$env:APPDATA\Code\User\"

# extensions
Get-Content extensions.txt | ForEach-Object { code --install-extension $_ }

# jk-escape
cd extensions\jk-escape
node build-manifest.js
npx @vscode/vsce package --allow-missing-repository --skip-license
code --install-extension jk-escape-0.2.0.vsix
```
