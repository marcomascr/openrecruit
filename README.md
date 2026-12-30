# OpenRecruit

A website and candidate tracker for people who recruit electricians. You run your own copy, on your own Cloudflare account, and your candidates' details stay in it.

- A public website where people apply, in English and Spanish
- Candidates, notes, stages, a map, and matching to contractors' jobs
- Resume upload, with AI that finds keywords and drafts a clean resume
- Scheduled calls and reminders, with calendar files
- Optional: email through Resend, for sign-in codes, confirmations and alerts. It stays off until you turn it on
- License checks for Texas electricians, and licensing links for every state

## Set up your own

You don't need to know how to code. You need a Mac or Linux computer, about 15 minutes, and a free [Cloudflare](https://dash.cloudflare.com/sign-up) account with its email confirmed. Cloudflare runs your website, and may ask for a card before it lets you store files.

1. **Open Terminal.** On a Mac, press Command and Space, type `Terminal`, and press Return.
2. **Paste this line and press Return.** It's the only command you need.

   ```sh
   curl -fsSL https://raw.githubusercontent.com/marcomascr/openrecruit/main/install.sh | bash
   ```

3. **Answer its questions.** It opens Cloudflare's sign-in page, makes your database and file storage, and puts your website online.
4. **Save your setup code.** The script makes one and shows it at the end. Keep a copy in a password manager if you have one. Anyone who has this code can sign in as you.
5. **Fill in the setup page** it opens: your setup code, business name and email. Your website is live as soon as you finish.
6. **Add a passkey** on the next page, so you can sign in with your face, fingerprint or device PIN.

**Business settings**, in the menu under your email address, has steps for turning on email and using your own domain.

If it stops partway, run the same line again. It carries on from what's already done.

### Update to the newest version

Run the same line again and choose the same Cloudflare account. Your candidates, files and settings stay as they are. Changes you made to the code yourself are replaced.

### What the script does

It gets this code, and its own copy of [Node](https://nodejs.org) if your computer doesn't have a recent one. It builds the website on your computer and sends it to your Cloudflare account. It never needs your computer's password. It keeps an `OpenRecruit` folder in your home folder with your setup code in it, and leaves you signed in to Cloudflare's command-line tool. You can read it first: [install.sh](install.sh) and [scripts/setup.mjs](scripts/setup.mjs).

### On Windows

Use this button instead. It also needs a free [GitHub](https://github.com/signup) account, which keeps your copy of the code. For `SETUP_CODE`, make up at least 16 characters and save a copy. When it finishes, open the address it gives you, which ends in `workers.dev`. A site made this way is updated through GitHub, not with the script.

[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/marcomascr/openrecruit)

### What it costs

Plan on Cloudflare's Workers Paid plan, which starts at $5 a month. The free plan gives each page very little computing time, so pages may fail. A domain and Resend are separate, and both are optional.

### Locked out?

Open `/admin/setup` on your site and enter your setup code. If you used the script, the code is also in `Setup code.txt`, in the `OpenRecruit` folder in your home folder. If you lost it, change `SETUP_CODE` in Cloudflare: open your site under Workers, then Settings, then Variables and Secrets.

## Before you use it with real people

You are responsible for the site you run and the details people give you.

- Read `/privacy` and `/terms` on your site. They describe how this software works, not legal advice. Have someone qualified check them for your business.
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

To put your own changes online, run `node scripts/setup.mjs` in your copy of the code. It does the same as the install script without downloading anything, and fills in the ids in `wrangler.jsonc`, so don't commit those.

The other settings are listed in `wrangler.jsonc`. `npm run resumes` watches a folder on a Mac and adds the resumes in it. Run `npm run resumes:setup` first, and set `SITE_URL` to your site's address.

## License

The code is under the [GNU AGPL v3](LICENSE). If you change it and let others use it over a network, you must offer them your version's code. The photographs are CC BY 2.0 and ZIP code data is CC BY 4.0. Both are credited on the `/photo-credits` page, which must stay.
