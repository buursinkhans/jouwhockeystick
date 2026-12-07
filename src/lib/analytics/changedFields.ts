/**
 * Which fields of a filter form the visitor actually changed (opdracht 04). The form opens with values
 * already filled in (the preselected length and budget, or the filters of the address), and a submit sends
 * all of them. Without this, a visitor who just pressed "Toon sticks" counts as having chosen a length
 * and a budget. Only field names leave the browser, never a value and never a free text.
 *
 * Structural types, so it runs on a real form and in a test without a DOM.
 */
type OptionLike = { value: string; defaultSelected: boolean };
type ControlLike = {
  name: string;
  type: string;
  value: string;
  checked?: boolean;
  defaultChecked?: boolean;
  defaultValue?: string;
  options?: ArrayLike<OptionLike>;
};

export function changedFields(elements: ArrayLike<ControlLike>, only: readonly string[]): string[] {
  const changed = new Set<string>();
  for (const control of Array.from(elements)) {
    if (!control.name || !only.includes(control.name)) continue;
    if (control.options) {
      const options = Array.from(control.options);
      // A select without a preset option starts on its first option, like the browser does.
      const initial = (options.find((o) => o.defaultSelected) ?? options[0])?.value ?? '';
      if (control.value !== initial) changed.add(control.name);
    } else if (control.type === 'checkbox' || control.type === 'radio') {
      if (control.checked !== control.defaultChecked) changed.add(control.name);
    } else if (control.value !== (control.defaultValue ?? '')) {
      changed.add(control.name);
    }
  }
  return [...changed];
}
