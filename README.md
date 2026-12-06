# resume-v2

Patrick Hermawan's profile site: a contact card you can save to a phone, his products, his engineering work, his résumé and a small chat that answers questions about him.

Built with [Astro](https://astro.build) and hosted on Vercel. Everything on the page is static except the chat, which is one server function.

## Change the content

Edit `patrick.yaml`. The page, the contact file (`/contact.vcf`), the QR code, the PDF and the chat all read it.

After you change the profile, rebuild the PDF and commit it:

```sh
pip install weasyprint pyyaml   # once
npm run pdf                     # writes public/resume.pdf
```

Product pictures live in `src/assets`; a product's `image` in `patrick.yaml` is a file name there.

## Run it

```sh
npm install
npm run dev     # http://localhost:4321
npm test
npm run build
```

The chat needs `GEMINI_API_KEY` in a `.env` file. Without it the chat says it is not available and the rest of the site works.

## Deploy

1. Import this repository in Vercel. It detects Astro; no settings to change.
2. Add the environment variable `GEMINI_API_KEY` (a key from Google AI Studio).
3. In the project's Firewall, add one rate-limit rule for the path `/api/chat`: 20 requests per 10 minutes per IP.

## Chat limits

A visitor can ask 20 questions per 10 minutes, and the site answers 1,000 a day. A question can be 500 characters long. The counts are kept in the function's memory (see the `shortcut:` note in `src/lib/chat.ts`), so the firewall rule above is the hard limit.

The chat only knows the facts listed in `systemPrompt` in `src/lib/chat.ts`. Add a field there to let it talk about something new.

## Privacy

No analytics, no cookies. The profile photo loads from GitHub, and chat questions go to Google's Gemini API.

## Link preview image

`public/og.png` is a screenshot of `gen/og.html`:

```sh
chromium --headless=new --hide-scrollbars --window-size=1200,630 --screenshot=public/og.png gen/og.html
```
