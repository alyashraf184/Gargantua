/**
 * "Press any key": letters, numbers, arrows, Space and Enter. Keys like F5, F11
 * or the volume keys still belong to the browser and the computer.
 */
export function onAnyKey(action: () => void): (code: string) => boolean {
  return (code) => {
    if (!/^(Key|Digit|Numpad|Arrow|Space|Enter)/.test(code)) return false;
    action();
    return true;
  };
}
