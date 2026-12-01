/**
 * English digits whatever the keyboard typed (owner): Arabic-Indic ٠-٩ and
 * Persian ۰-۹ become 0-9. Also for dates the phone's engine formats with
 * Arabic digits.
 */
export function latinDigits(text: string): string;
export function latinDigits(text: string | null | undefined): string | null | undefined;
export function latinDigits(text: string | null | undefined) {
  if (text == null) return text;
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0));
}
