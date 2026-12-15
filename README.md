# VS Code configuration

Doom Emacs–style VS Code setup built on [Doom Code](https://marketplace.visualstudio.com/items?itemName=bearylabs.doom), VSCodeVim and VSpaceCode which-key, with bindings ported from my Doom Emacs config.

## Layout

| Path | What |
|---|---|
| `User/settings.json` | User settings (`%APPDATA%\Code\User\settings.json`) |
| `User/keybindings.json` | User keybindings (`%APPDATA%\Code\User\keybindings.json`) |
| `extensions.txt` | Installed extensions (`code --list-extensions`) |
| `extensions/jk-escape/` | Local extension: `jk` escape for the terminal and chat input |
| `custom-ui/` | Files loaded by [Custom UI Style](https://marketplace.visualstudio.com/items?itemName=subframe7536.custom-ui-style) (copied to `%APPDATA%\Code\User\custom-ui`) |
| `install.ps1` | Installs or updates everything above |

## Bindings ported from Doom Emacs

| Key | Action |
|---|---|
| `jk` (insert) | Escape to normal mode |
| `K` (normal) | Documentation hover |
| `SPC e` | Toggle project sidebar |
| `SPC E` | Reveal current file in sidebar |
| `SPC c X` | Project diagnostics (Problems) |
| `SPC o f` | New frame (new window on the same project) |
| `SPC q f` | Delete frame (close this window) |
| `C-h/j/k/l` (normal, sidebar) | Move between windows |
| `C-M-x` | Command palette (M-x) |
| `Ctrl+=` / `Ctrl+-` / `Ctrl+0` | Zoom the whole window in / out / reset (per window, not saved) |

Line numbers are relative. Font: JetBrains Mono at 14px with 18px lines, measured to match Doom Emacs's text height and line spacing (DejaVu Sans Mono 15px); falls back to Consolas.

## Minimal UI

- **No title bar**, like an undecorated Emacs frame. VS Code always reserves a title bar in a normal window, so `custom-ui/hide-titlebar.js` (loaded by Custom UI Style) lays the window out one title bar taller and shifts it out of view. Window buttons and the menu are off too: move/resize with `Win+arrows`, close with `SPC q f` or `Alt+F4`.
- **No status bar.** Vim's mode shows in the cursor shape; notifications via *Notifications: Show Notifications*, problems via `SPC c X`.
- **No scrollbars** anywhere (CSS via Custom UI Style); scrolling still works.
- **Classic flat layout** (`workbench.experimental.modernUI: false`): no floating panels with margins and rounded corners.

## Python

basedpyright (instead of Pylance, at `standard` strictness), Ruff formatting/fixing/import sorting on save, pytest in the Testing panel. In WSL/SSH windows these extensions are installed automatically.

## jk-escape

- **Terminal:** `jk` erases the `j` and enters a *terminal normal state*:
  `j`/`k`, `C-e`/`C-y` scroll lines · `C-d`/`C-u`, `C-f`/`C-b` scroll pages · `gg`/`G` top/bottom ·
  `{`/`}` previous/next command · `/` find · `SPC` which-key · `C-h/j/k/l` windows ·
  `i`/`a`/`I`/`A`/`Enter` back to typing. Other keys are swallowed.
  Disabled while a full-screen program (vim, htop, less) is running.
- **Chat input, debug console, source-control commit box:** `jk` erases the `j` and returns focus to the editor.
- **Visual mode:** `jk` exits to normal mode (the `j` motion is undone).
- Timeout between `j` and `k`: `jkEscape.timeout` (default 200 ms).

## Install

Requires VS Code (`code` on PATH) and Node.js (to build jk-escape).

```powershell
git clone https://github.com/danielpavanati/doom-code-cfg.git
cd doom-code-cfg
powershell -ExecutionPolicy Bypass -File .\install.ps1
```

Run the same command after `git pull` to update. It is safe to re-run:

- `settings.json` / `keybindings.json` that already match are left alone; changed ones are backed up (`*.bak-<timestamp>`) before being replaced.
- Extensions already installed are skipped.
- jk-escape is rebuilt only when its version changes (`-Force` rebuilds anyway). Bump `version` in `build-manifest.js` when changing it.
- A failing step prints a warning and the rest still runs.

`-SkipExtensions` installs only settings, keybindings and `custom-ui/` files.

`install.ps1` also installs JetBrains Mono for the current user (no admin) if it is missing; `-SkipFont` skips that. Restart VS Code after the first install so it picks the font up.

**Custom UI Style needs one manual step:** after the first install, whenever `custom-ui/` changes, and after every VS Code update, run *Custom UI Style: Reload* (`C-M-x`). It patches VS Code's own files and restarts VS Code (VS Code may then say the installation is corrupt; that's expected). *Custom UI Style: Rollback* undoes it.
