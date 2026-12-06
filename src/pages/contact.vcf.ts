import { vcard } from '../data.ts';

export const GET = () => new Response(vcard, { headers: { 'content-type': 'text/vcard; charset=utf-8' } });
