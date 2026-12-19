# Christmas Globe

Created by James Yeang · An Any Inkling project

## Say the thank-you you’ve been carrying.

Someone may still remember a kindness you’ve forgotten. Christmas Globe gives us a little nudge to tell each other what stayed with us.

Each ornament holds one thank-you. A prompt helps you remember a kindness. The words are yours.

[Why we made Christmas Globe · Sharing guide and privacy table](https://friedbeef1.github.io/christmas-globe/)

On the live website you can send a tree now or save it for Christmas Day. The published source below is a separate edition. Check its release label before comparing behaviour.

[Try the sample](https://christmas.anyinkling.com/#demo) · [How privacy works](https://christmas.anyinkling.com/#privacy) · [MIT licence](LICENSE)

**Make it your own.** You can use, change, host and sell this edition under the [MIT licence](LICENSE). Include the copyright and permission notice with all copies or substantial portions of the software. We welcome a link to [the original project](https://github.com/friedbeef1/christmas-globe), but MIT does not require a visible credit or a backlink.

Versions published through [Web v13](https://github.com/friedbeef1/christmas-globe/blob/162a216/LICENSE) keep their original 0BSD terms. Third-party licences remain unchanged. See [Notices](NOTICE.md).

## Check the public website

**Christmas Globe · Web · Source · 191226 v1** includes the browser sources for **Christmas Globe · Web · 191226 v18**. The [independent verification instructions](https://github.com/friedbeef1/christmas-globe-privacy) include checksums, a local file checker and a dependency-free command. Never give a verifier your private link.

To reproduce the whole public HTML page from this checkout, use LF line endings and Node.js 22.13 or newer. Run these commands in a clean copy.

```sh
npm ci --ignore-scripts
curl -fsS https://christmas.anyinkling.com/ -o public-response.html
node build.cjs --verify public-response.html
```

The audit build checks the entire downloaded response against the pinned SHA-256 before using only the music inside its score template. This audio is outside the source licence. No JavaScript, CSS or markup is copied from the response. The build bundles the files under `web/` with the pinned release bundler, embeds fonts and illustrations, includes the licence notices and compares every resulting byte. A changed release or an appended browser script fails the check. Keep the downloaded response out of Git.

The ordinary build uses locally generated piano music, a self-hosting label, a reserved analytics origin and operator-specific wording. The self-hosted Worker has its own configuration, storage names and analytics settings. A successful page comparison cannot attest to server operations or guarantee what another visitor received. A changed client could capture words and keys.

## What's included

Choose a personal tree or a group tree. On a personal tree, the organiser can read and remove private wishes before claim. On a group tree, the organiser can review wishes and everyone with the group link can read included wishes when the tree opens. Group trees can open immediately or on Christmas Day. Approval is optional.

The browser holds the secret after `#`. The server stores a lookup hash and encrypted key material. Names, group titles, ornaments, times and posted thank-yous remain readable. Keep full links private and avoid shorteners that store the destination. Older trees can contain unencrypted text. Back up your database before upgrading.

## Run it locally

Use Node.js 22.13 or newer and npm. No account, API keys or access to the original service are needed.

```sh
git clone https://github.com/friedbeef1/christmas-globe.git
cd christmas-globe
npm ci
npm run dev
```

Open [the local site](http://127.0.0.1:7897/). Use **Try a sample** to unwrap a complete tree. For a group tree, add the first wish and open the invitation in a different browser profile. For a personal tree, the recipient link stays locked until Christmas in the selected time zone. Local links only work on your machine. Use invented wishes while testing.

The build creates a single HTML page. The Worker handles sharing, storage and the Christmas lock, so serve it with the included local server. Restart the dev command after changing browser code.

## Make a different tree

- Change the ornaments in `web/ornaments.mjs`, the prompts in `web/ideas.js` and the sample wishes in `web/tree.js`.
- Edit the paper, ribbon and forest in `assets/design/`. The 3D scene lives in `web/world.js`.
- Change the three original piano loops in `music.cjs`. They render locally during the build. The hosted edition uses a different soundtrack, which is outside this licence and repository.
- Review the service rules in `service.mjs`, the Worker in `worker.mjs` and the browser encryption in `web/wish-lock.js`.

## Tests

Run `npm run test:unit` for the service and encryption tests. To run the full suite, leave the local server running, then use another terminal in this directory.

```sh
npx playwright-core install chromium
npm test
```

If a suitable Chromium is already installed, set the CHROME_BIN environment variable to its executable instead. The browser tests use synthetic examples, local storage and a local Worker. Run them against a disposable local database. Tests that exercise the globe need WebGL. Emulated motion and sharing do not establish physical phone behaviour.

## Hosting your own copy

This is a portable edition of the web app. Its configuration is deliberately separate from the original service. To run it on Cloudflare, use your own account and Worker name. Set SITE_ORIGIN in `wrangler.json` to your exact HTTPS origin without a trailing slash. Choose an unused rate-limit namespace ID in your account. Keep the GIFTS binding, SQLite migration and WRITES limit. The sample configuration disables workers.dev and preview URLs. Configure a dedicated hostname in your own account, review your costs and retention policy, build the page, then deploy the Worker. Keep production and test storage separate.

Before inviting people, check the privacy and reporting copy for your installation, restrict administrator access, and test the calendar, report inbox and first claim with invented data. The original site's [verification repository](https://github.com/friedbeef1/christmas-globe-privacy) checks the original deployment only.

### Optional analytics

Analytics is disabled in a fresh installation. The only enabled browser origin in the ordinary self-hosted build is the reserved test address `https://counts.example`. Tests use invented values and intercept requests.

To use your own Google Analytics property, set the origin in `web/counts.mjs` to match your HTTPS site, rebuild, and set the Worker secret `GLOBE_GA4` to your measurement ID and API secret separated by a colon. Keep the secret out of Git, browser code and configuration files. Review the notice and consent settings for your audience before enabling collection. The example counts actions by default on the configured origin, respects browser privacy signals and offers an opt-out in Help and Privacy. Only daily totals are forwarded, grouped by Malaysia time.

## Privacy and limits

Treat complete organiser, recipient, invitation, edit and recovery links as private. The recipient link goes to the first person who claims it after the server unlocks the tree. Anyone holding that link could be first. The organiser can review and remove wishes until claim. Private wishes stay hidden from other contributors. A wish shared with everyone can be read by holders of the invitation once available. Approval is optional. Edits to approved words need fresh approval while review is on.

The browser encrypts new wishes before submission. Names, other metadata, posted thank-yous and problem reports remain readable to the operator. The software also supports older, unencrypted trees. The server enforces the opening date. Someone with both the complete recipient link and the encrypted data could read wishes early. Modified browser code could capture keys or words.

The feedback form stores explicitly submitted text in the operator's separate `globe-reports-v1` object, in `christmas_inbox`. Its daily cleanup expires reports older than 30 days. It sends no Slack alerts or email. Never upload personal data, private URLs, local storage, local databases or production configuration to this repository.
