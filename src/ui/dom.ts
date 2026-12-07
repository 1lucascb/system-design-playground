let toastTimer = 0;

const ICON_MAP: Record<string, string> = {
  grid: 'layout-dashboard',
  settings: 'settings-2',
  plus: 'plus',
  link: 'workflow',
  spark: 'sparkles',
  trash: 'trash-2',
  note: 'sticky-note',
  arrow: 'arrow-right',
  close: 'x',
  brief: 'notebook-tabs',
  nodes: 'boxes',
  fit: 'maximize-2',
  collapse: 'panel-left-close',
  expand: 'panel-left-open',
};

/** Returns a Lucide icon placeholder element string. */
export function icon(name: string): string {
  return `<i data-lucide="${ICON_MAP[name] ?? name}" aria-hidden="true"></i>`;
}

/** Hydrates Lucide icons in the current DOM if the global script is loaded. */
export function refreshIcons(): void {
  const lucideGlobal = (window as Window & { lucide?: { createIcons: (options?: object) => void } }).lucide;
  lucideGlobal?.createIcons();
}

/** Displays a temporary toast notification at the bottom of the screen. */
export function toast(message: string): void {
  const el = document.querySelector('#toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('show'), 2400);
}

/** Closes the currently open modal, if any. */
export function closeModal(): void {
  const root = document.querySelector('#modal-root');
  if (root) root.innerHTML = '';
}

/** Returns true when a modal dialog is currently mounted. */
export function isModalOpen(): boolean {
  return Boolean(document.querySelector('#modal-root')?.innerHTML);
}

/** Opens a modal dialog with the given HTML content and wires backdrop/close handlers. */
export function modal(content: string, extraClass = ''): void {
  const root = document.querySelector('#modal-root');
  if (!root) return;
  root.innerHTML = `<div class="modal-backdrop"><section class="modal ${extraClass}">${content}</section></div>`;
  root.querySelector('.modal-backdrop')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });
  root.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', closeModal));
  refreshIcons();
}

/** Returns true if the active element is a form input where global shortcuts should be ignored. */
export function isTypingTarget(el: Element | null): boolean {
  return Boolean(el && ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}
