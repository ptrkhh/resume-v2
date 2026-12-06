import { load } from 'js-yaml';
import raw from '../patrick.yaml?raw';
import { vcard as buildVcard } from './lib/vcard.ts';

// patrick.yaml is the one source for the page, the contact file, the QR code, the PDF and the chat.
export const data = load(raw) as any;
export const vcard = buildVcard(data, import.meta.env.SITE);
