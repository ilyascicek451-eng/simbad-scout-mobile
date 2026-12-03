export function capitalise(text: string, locale: string): string {
  return text.replace(/\p{L}/u, letter => letter.toLocaleUpperCase(locale));
}
