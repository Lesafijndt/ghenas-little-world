// Browser and operating-system shortcuts are never game commands. Shift remains available.
export function hasReservedModifier(e: Pick<KeyboardEvent, "ctrlKey" | "metaKey" | "altKey" | "key">) {
  return e.ctrlKey || e.metaKey || e.altKey || ["Control", "Meta", "Alt", "AltGraph"].includes(e.key);
}
