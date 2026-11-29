/** Splits on every line terminator XML allows (`\r\n`, `\r`, `\n`), so numbers match the parser. */
export function splitLines(text: string): string[] {
  return text.split(/\r\n?|\n/);
}

/** `text` cut to `max` characters, followed by how long it really is. */
export function truncate(text: string, max: number): string {
  return text.length <= max
    ? text
    : `${text.slice(0, max)}… (${text.length.toLocaleString('en')} characters)`;
}
