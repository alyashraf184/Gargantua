/**
 * The menu of the browser ("Back", "Save as", "Print") only gets in the way of a game,
 * so a right click does nothing here. Links keep it, and so do marked texts in the
 * logbook, because there it is useful: it can copy them or open them in a new tab.
 */
export function quietRightClick(): void {
  window.addEventListener('contextmenu', (event) => {
    if (!isUseful(event.target)) event.preventDefault();
  });
}

function isUseful(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('a[href]')) return true;
  const hasMarkedText = document.getSelection()?.isCollapsed === false;
  return hasMarkedText && target.closest('.logbook') !== null;
}
