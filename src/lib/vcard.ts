// Backslash, comma, semicolon and newline must be escaped in vCard text values (RFC 2426).
const esc = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');

// Kept short on purpose: the same text goes into the QR code, and fewer fields scan more easily.
export function vcard(d: any, url: string): string {
  const [first, ...last] = d.name.split(' ');
  const [city, country] = d.personal_data.current_location.split(', ');
  return [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${esc(last.join(' '))};${esc(first)};;;`,
    `FN:${esc(d.name)}`,
    `EMAIL:${d.personal_data.email}`,
    `TEL:${d.personal_data.phone_number.replaceAll('-', '')}`,
    // post box; extended; street; city; region; postal code; country
    `ADR;TYPE=home:;;;${esc(city)};;;${esc(country ?? '')}`,
    `ORG:${esc(d.experience[0].company)}`,
    `TITLE:${esc(d.title)}`,
    `URL:${url}`,
    'END:VCARD',
  ].join('\r\n');
}
