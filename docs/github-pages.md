# Publish NPI at newpublishinginitiative.org

The prepared site uses GitHub Pages static hosting. The complete export includes
the interactive figures, Public video, feature pages, About and Papers. Original
PDF links open ScienceDirect; the paper PDF is not bundled in the export. Only
the two already-public demonstration discussion records are bundled, in their
original paragraph context. Comments and replies cannot be submitted. No SQLite
file or application server is deployed.

## Configure GitHub Pages

1. Use the locked website on the repository's default branch, **main**:
   https://github.com/kubacpreis-lang/academic_publishing.
   The publishing workflow is already committed there. Future website updates
   must be reviewed, tested and pushed to `main` before publishing.
2. GitHub Free supports Pages from a public repository. Pages from a private
   repository requires an appropriate paid GitHub plan. Choose visibility
   deliberately; publication setup does not require changing visibility here.
3. In the repository, open Settings → Pages. Under Build and deployment, choose
   **GitHub Actions** as the source.
4. Open Settings → Environments. Open **github-pages**, or create an environment
   with that exact name. Under Deployment branches and tags, choose **Selected
   branches and tags**. Add a deployment rule with Ref type **Branch** and name
   pattern **main**. Keep only that rule.

The comment-enabled application is preserved separately on
`archive/comments-enabled`; do not merge that branch into `main` for publication.
Both workflow jobs also require `refs/heads/main`. Committing or pushing this
manual-only workflow does not publish the site by itself. Keep local databases,
`.artifacts`, `.tools`, `.next`, `out` and credentials out of Git.

The workflow intentionally does not regenerate discussions from a database. It
uses the reviewed snapshot committed with the code. To update that snapshot
locally, run `npm run snapshot:discussions`, review the public fields, and publish
the reviewed result. This does not enable commenting.

## Register the custom domain in GitHub first

1. Optionally verify ownership in GitHub account Settings → Pages, using the TXT
   verification name and token GitHub supplies. Keep that verification record.
2. In the repository's Settings → Pages, enter **newpublishinginitiative.org** under
   Custom domain and save it **before pointing DNS at GitHub**.
3. `public/CNAME` records the intended domain in the export. For an Actions-based
   deployment, the GitHub Pages Custom domain setting is authoritative; a CNAME
   file alone does not configure it.

The export is configured for the custom domain root. Its assets are not intended
to be previewed at `kubacpreis-lang.github.io/academic_publishing/` before the
custom domain is connected. Use the local preview to inspect the complete site.

## Squarespace DNS

Open the Squarespace domains dashboard → newpublishinginitiative.org → DNS → DNS
settings → Custom Records. Replace conflicting **website/parking** records for
`@` and `www` with:

| Type | Host / Name | Value |
| --- | --- | --- |
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | kubacpreis-lang.github.io |

Do not include `https://`, the repository name, or a path in the CNAME value.
Preserve email MX records and unrelated TXT records. No nameserver change or
domain transfer is needed. Avoid wildcard records. Keep the domain registered
with Squarespace and renew it normally.

## Publish the site

After configuring the domain and DNS, open Actions → **Publish NPI to GitHub
Pages** → Run workflow. Choose **main**, then click **Run workflow**. Wait for the
build and deploy jobs to succeed. The workflow installs the lockfile, exports
the site, runs TypeScript and unit checks, and uploads only `out/`.

Return to GitHub Settings → Pages and wait for the DNS check/certificate to become
ready, then enable **Enforce HTTPS**. Test both:

- https://newpublishinginitiative.org
- https://www.newpublishinginitiative.org

With the root domain selected, GitHub redirects the correctly configured `www`
variant to the root. Allow up to 24–48 hours for DNS and certificate provisioning.
Future updates require pushing the tested changes to `main` and manually running
this same workflow again.

## Local verification

```powershell
npm run build:pages
npm run typecheck
npm test
npx playwright test --config=playwright.pages.config.ts
npm run preview:pages
```

The preview serves only the generated artifact, supports video byte-range
requests, rejects writes, and cannot access the local database. Inspect the site
at http://localhost:3000. Ordinary `npm run dev` and server builds also keep
commenting closed. Reopening comments requires a deliberate new backend/storage
implementation and deployment; removing a disabled style cannot unlock them.

## Official references

- [GitHub Pages overview and repository availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)
- [GitHub custom-domain and DNS setup](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)
- [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
- [GitHub deployment environment setup](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/manage-environments)
- [Squarespace: point your domain to another site](https://support.squarespace.com/hc/en-us/articles/215744668-Point-a-Squarespace-domain-to-another-site)
