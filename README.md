# Open Recruit

A website and candidate tracker for people who recruit electricians. You run your own copy, on your own Cloudflare account, and your candidates' details stay in it.

- A public website where people apply, in English and Spanish
- Candidates, notes, stages, a map, and matching to contractors' jobs
- Resume upload, with AI that finds keywords and drafts a clean resume
- Optional: email through Resend, and calls and transcripts through Quo
- License checks for Texas electricians, and licensing links for every state

"Open Recruit" is a working name.

## Set up your own

You don't need to know how to code. You need two free accounts and about four decisions.

1. **Make a [GitHub](https://github.com/signup) account.** It keeps your copy of the code.
2. **Make a [Cloudflare](https://dash.cloudflare.com/sign-up) account** and confirm your email. It runs your website. Cloudflare may ask for a card before it lets you store files.
3. **Press the button.**

   [![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/marcomascr/open-recruit)

4. **Answer Cloudflare's questions.** Keep the names it suggests. For `SETUP_CODE`, make up at least 16 characters and save a copy, in a password manager if you have one. Anyone who has this code can sign in as you.
5. **Wait for it to finish, then open the address it gives you.** It ends in `workers.dev`.
6. **Fill in the setup page**: your setup code, business name and email. Your website is live as soon as you finish.
7. **Add a passkey** on the next page, so you can sign in with your face, fingerprint or device PIN.

**Business settings**, in the menu under your email address, has steps for email, calling and your own domain.

### What it costs

Plan on Cloudflare's Workers Paid plan, which starts at $5 a month. The free plan gives each page very little computing time, so pages may fail. A domain, Resend and Quo are separate, and all three are optional.

### Locked out?

Open `/admin/setup` on your site and enter your setup code. If you lost the code, change `SETUP_CODE` in Cloudflare: open your site under Workers, then Settings, then Variables and Secrets.

## Before you use it with real people

You are responsible for the site you run and the details people give you.

- Read `/privacy` and `/terms` on your site. They describe how this software works, not legal advice. Have someone qualified check them for your business.
- Laws about recording calls differ by state. Check yours before you connect Quo.
- AI drafts can be wrong. Read each one before you send it to anyone.
- The Day One Ready orientation is off because no licensed electrician has checked it. See [ELECTRICIAN_REVIEW.md](ELECTRICIAN_REVIEW.md).

## Known limits

- The website's words and photos are about electrical work. Other trades need changes to the code.
- Video interviews are in the code, but the interviewer's side needs a Mac app that isn't included.

## For developers

Needs Node 22 or newer.

```sh
npm install
cp .dev.vars.example .dev.vars   # then fill in SETUP_CODE
npm run db:local
npm run dev                      # http://localhost:3000
npm test && npm run typecheck
```

To deploy without the button, sign in with `npx wrangler login`, make the database, KV namespace and R2 bucket named in `wrangler.jsonc`, put their ids there, and run `npx wrangler secret put SETUP_CODE`. Then run `npm run build && npm run deploy`. The deploy also updates the database.

The other settings are listed in `wrangler.jsonc`. `npm run resumes` watches a folder on a Mac and adds the resumes in it. Run `npm run resumes:setup` first, and set `SITE_URL` to your site's address.

## License

The code is under the [GNU AGPL v3](LICENSE). If you change it and let others use it over a network, you must offer them your version's code. The photographs are CC BY 2.0 and ZIP code data is CC BY 4.0. Both are credited on the `/photo-credits` page, which must stay.
