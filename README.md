# OutbreakSafe website

OutbreakSafe's public marketing website, hosted on Vercel and maintained in GitHub.

## Architecture

- **Next.js 15** serves the six original HTML pages using `pages/[[...slug]].js`.
- **`legacy-pages/*.html` is the single source of truth** for each page's copy and markup. Edit those files directly.
- `public/site.css` provides shared styles; `public/site.js` handles navigation and scrolling.
- `public/hero.html` renders the animated hero and footer.
- `public/enable-carousel.css`, `public/enable-carousel.js`, `public/applications-carousel.js` and `public/partners-strip.css` implement the homepage's bespoke components.
- `public/` holds the production images, logos, scripts and styles.

**There is no CMS, admin editor or client-side content override.** The HTML is authoritative.

## Local development

Requires a supported Node.js release.

```bash
npm ci
npm run dev
```

Open http://localhost:3000.

Before committing:

```bash
npm run check
npm run build
```

## Publishing

Push to `main`. Vercel builds the Next.js site using `npm run build` and publishes when checks pass. Wait for a successful deployment status before assuming the change is live.

## Editing safely

1. Change only the specific page or component requested.
2. Preserve existing classes, wrappers, accessibility labels, and the desktop/mobile behaviour unless the request requires a change.
3. Never add a second source of page copy that rewrites HTML on load.
4. Keep images used by live pages. Do not delete an asset without checking its references.
5. Prefer small, reversible changes over broad edits to the exported `site.css` file.

The legacy export is large; it has intentionally not been rewritten because doing so without visual regression tests could change the current design. The unused CMS and experiments have been removed without replacing the live design.

## Website enquiry form

The homepage footer contains a responsive enquiry form in `legacy-pages/index.html`, with client behaviour in `public/footer-enquiry-form.js`.

- The recipient is **enquiries@outbreaksafe.com**. This address must exist and accept mail.
- Delivery uses the hosted FormSubmit service (`formsubmit.co`). No API key is included in the repository.
- **Before the form can deliver mail:** submit a test enquiry from the live website, open the one-time FormSubmit activation email sent to `enquiries@outbreaksafe.com`, and select the activation link. FormSubmit says it holds initial submissions until activation.
- Send another test enquiry **after activation** and check the inbox, including spam. We cannot call delivery verified until that test arrives.
- JavaScript uses the AJAX endpoint with required-field checks and success/failure messages. The native HTML `POST` is retained as a fallback when JavaScript is disabled.
- The service processes enquiry details externally. Review the company's privacy notice and whether this provider is appropriate before accepting customer submissions.

To change recipients, update both the form's `action` and `data-ajax-endpoint` in `legacy-pages/index.html`. Changing the address requires reactivation.
