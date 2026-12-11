# Takeoff — Oscar Beckett Portfolio & Ground Control CMS

Personal portfolio for **Oscar Beckett**, first-year Mechanical & Aerospace Engineering student at Queensland University of Technology (QUT), paired with **Ground Control** — a secure mission-control admin panel backed by Vercel Serverless Functions and GitHub content sync.

## Architecture
- **Public Portfolio (`/`):** Scroll vertically from an uncanny sunlit grassy launchpad (`0.00 km`) through the troposphere cloud deck (`12.4 km`), stratosphere (`48.0 km`), Kármán line Aurora Australis (`100.0 km`), and into Low Earth Orbit (`408.0 km`). Hydrates dynamically from `data/content.json` via `/api/content`.
- **Ground Control (`/admin`):** Server-side `scrypt` password verification + HMAC-SHA256 signed `HttpOnly` session cookie. Add, edit, reorder, or remove items in any altitude section and commit `data/content.json` directly back to `main` on GitHub so Vercel redeploys automatically.

## Deploying to Vercel & Enabling Ground Control

1. Import `Wulfrm/my-portfolio` into Vercel (zero build command needed; static files + `/api/*` Node.js Serverless Functions are auto-detected).
2. Generate your password hash and session secret locally:
   ```bash
   npm run hash-password -- "your-strong-password"
   ```
3. Create a GitHub **Fine-Grained Personal Access Token** scoped only to `Wulfrm/my-portfolio` with **Contents: Read and write** permission.
4. Add these **Secret** environment variables in Vercel (`Settings → Environment Variables`):
   - `ADMIN_USERNAME` (e.g. `oscar`)
   - `ADMIN_PASSWORD_HASH` (`scrypt:...` output from step 2)
   - `SESSION_SECRET` (64-char hex output from step 2)
   - `GITHUB_TOKEN` (your fine-grained GitHub PAT)
   - `GITHUB_OWNER` (`Wulfrm`)
   - `GITHUB_REPO` (`my-portfolio`)
   - `GITHUB_BRANCH` (`main`)
5. Redeploy and visit `/admin` (or click **Ground Control** in the orbital footer).
