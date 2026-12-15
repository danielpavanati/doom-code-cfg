// Hide VS Code's title bar, like an undecorated Emacs frame.
// Loaded by the Custom UI Style extension (custom-ui-style.external.imports).
//
// VS Code always reserves space for its title bar in a normal (non-full-screen)
// window, so CSS alone leaves a gap. Instead, the layout is told the window is
// taller by the title bar's height, and the workbench is shifted up by the same
// amount, so the title bar sits just above the visible area.

const STYLE_ID = 'hide-titlebar-style';

function apply() {
  const titlebar = document.querySelector('.monaco-workbench .part.titlebar');
  const height = titlebar ? titlebar.offsetHeight : 0;
  if (!height) {
    setTimeout(apply, 100); // workbench not laid out yet
    return;
  }

  const own = Object.getOwnPropertyDescriptor(window, 'innerHeight');
  const desc = own || Object.getOwnPropertyDescriptor(Window.prototype, 'innerHeight');
  if (!desc || !desc.get) return;
  const realInnerHeight = desc.get;

  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    enumerable: true,
    get() {
      return realInnerHeight.call(window) + height;
    },
  });

  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `.monaco-workbench { top: -${height}px !important; }`;
    document.head.appendChild(style);
  }

  window.dispatchEvent(new Event('resize'));
}

apply();
