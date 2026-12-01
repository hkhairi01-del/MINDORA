# MINDORA BOOKS

## Run locally
1. `npm install`
2. `npm run dev`, then open http://localhost:3000
3. With no keys set, checkout runs in Demo Mode (no real charge) so you can test the full flow.

## Add real Stripe payments
1. Create a free account at stripe.com and copy your **test** keys (Developers → API keys).
2. Copy `.env.example` to `.env.local` and paste in both keys.
3. Restart `npm run dev`. Pay with test card `4242 4242 4242 4242`, any future date, any CVC.

## Add or edit books
Edit the `BOOKS` array in `src/data/books.ts`. Put real covers in `public/covers/` and PDFs in `public/pdfs/`.

## Deploy on Vercel
1. Push this folder to a GitHub repo.
2. On vercel.com choose **Add New → Project** and import the repo.
3. Add `STRIPE_SECRET_KEY` and `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` under **Environment Variables**, then click **Deploy**.
4. Before going live, swap in live keys and host paid PDFs behind signed URLs (see the note in `books.ts`).

## Email delivery (Resend)
1. Create an account at resend.com and verify your sending domain.
2. Set `RESEND_API_KEY` and `EMAIL_FROM` (an address on that domain) in `.env.local` / Vercel.
3. Customers get a branded email with their PDF links right after payment. Without a key, email is skipped.

## Promo codes and PDF links
- Promo codes live in `src/server/promos.ts` (`MINDORA20` = 20% off, applied after the bundle discount).
- PDF links live in `src/server/book-downloads.ts` and are only returned by `/api/verify-payment` after Stripe confirms payment.
