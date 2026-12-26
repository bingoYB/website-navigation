<div align="center">

<img src="public/brand/mountain.svg" alt="" width="96" height="96">

# 仙人指路

An open-source, self-hostable web directory

[![Validate](https://github.com/bingoYB/website-navigation/actions/workflows/validate.yml/badge.svg)](https://github.com/bingoYB/website-navigation/actions/workflows/validate.yml)
[![Stars](https://img.shields.io/github/stars/bingoYB/website-navigation?style=flat)](https://github.com/bingoYB/website-navigation)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org/)
[![Node 22](https://img.shields.io/badge/Node-22-5FA04E?logo=nodedotjs&logoColor=white)](.nvmrc)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue)](LICENSE)

[简体中文](README.md) · **English**

[Live site](https://nav.imbingo.top/) · [Quick start](#quick-start) · [Self-hosting](#self-hosting) · [Documentation](#documentation) · [Contributing](#contributing)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/readme/home-dark.webp">
  <img alt="The 仙人指路 home page: category navigation on the left; a clock, search box and favorite sites over a landscape painting; the full directory by category below" src=".github/readme/home-light.webp">
</picture>

仙人指路 is a Chinese-language web directory. It lists more than 700 useful websites in 7 categories, with search, personal favorites, an admin console and automatic dead-link checks. Pages are exported as static files, data and accounts live in Supabase, and you can deploy your own copy to Cloudflare Workers.

The interface, the directory content and the maintainer docs in `handbook/` are in Chinese.

## Contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Self-hosting](#self-hosting)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Privacy](#privacy)
- [License](#license)
- [Contact](#contact)

## Features

**Finding sites**

- **Two-level directory**: 7 categories (tools, development, design, knowledge, news, life, entertainment), each split into groups. Every group has a fixed anchor you can link to.
- **Search**: searches the whole directory and your own custom favorites, and understands plain requests such as 「把图片背景去掉」 (remove the background of a picture). It also switches to Baidu, Bing, Google, GitHub, Zhihu or Bilibili, or takes the question to Metaso, Kimi or ChatGPT.
- **问仙人**: describe what you want to do, and AI picks a few sites of the directory with a reason for each. It stays within the free allocation of Cloudflare Workers AI and has a daily limit.
- **Let AI choose**: on category and topic pages, take a group of sites and your question to an AI assistant.
- **Use it in AI programs**: a read-only [MCP](https://nav.imbingo.top/ai) address lets Claude, Cursor and others look up the directory.
- **Quick find**: press `⌘K` (`Ctrl K` on Windows) on any page to find sites, categories and common actions. On the home page, category pages and `/me`, press `/` to focus the search box.
- **Recently visited**: remembers the last 12 sites you opened, in this browser only.

**Favorites**

- **Local or synced**: favorites stay in the browser until you sign in with an email address, then sync to your account.
- **Any URL**: you can save http/https addresses that are not in the directory. Only you can see them, and you can recommend them for listing in one click.
- **Personal space**: `/me` lists all your favorites by group, with search, filters and an organize mode.

**Content**

- **Tool guides**: question-and-answer pages that explain what a tool does and how to use it, with links to official sources.
- **Topics and articles**: a topic introduces a set of sites for one scenario; an article covers a single site and cites its sources. Both are written in Markdown.
- **Asking the way**: [/ask](https://nav.imbingo.top/ask) (in Chinese) lets you shake a bamboo holder and draw a stick with a classical verse, a light remark and a site to visit. You can save it as a picture.

**Running the site**

- **Admin console**: manage sites, groups and users at `/admin`. Changes show up on the next page refresh.
- **Dead-link checks**: every URL is checked daily. A site that fails 3 checks without recovering in between is marked as unavailable, and restored once it responds again.
- **Site recommendations**: visitors recommend sites through a form on the site, and each one becomes a GitHub issue.
- **Self-hosted icons**: site icons are fetched automatically and published with the site, so pages load no images from other websites.
- **SEO**: static HTML, JSON-LD, a sitemap and canonical URLs, all checked after each build.

**Appearance**

- **Changing sky**: the landscape shifts between dawn, day, dusk and night with local time, or stays on the one you pick. Night doubles as the dark theme. The home page also shows the moon phase, solar-term poems and seasonal effects, and motion can be reduced.
- **Start page**: [/start](https://nav.imbingo.top/start) (in Chinese) shows how to make the site your browser's start page. It can also be installed as an app.
- **Mobile**: navigation collapses into a slide-out menu on narrow screens.

## Tech stack

| Part | Built with |
| --- | --- |
| Frontend | Next.js 16 (App Router, static export), React 19, Zustand 5, TypeScript |
| Data and accounts | Supabase (Postgres, Auth, row-level security) |
| Hosting and API | Cloudflare Workers (static assets and API), Turnstile |
| Automation | GitHub Actions: catalog sync, link checks, build validation |
| Tests | Jest, Testing Library |

## Quick start

You need Node 22 (see [.nvmrc](.nvmrc)).

~~~sh
git clone https://github.com/bingoYB/website-navigation.git
cd website-navigation
npm ci
npm run dev
~~~

Open http://localhost:3000. No configuration is needed.

> [!NOTE]
> By default the app connects to the live database behind nav.imbingo.top. Signing in locally uses your account on the live site, and changes to favorites are saved there. To use your own database, see [Configuration](#configuration).

`npm run dev` does not include the recommendation endpoint `/api/submit`. To run it locally, see [Database changes](handbook/backend.md#数据库变更) (in Chinese).

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Pull the latest catalog snapshot (updates `data/catalog.json` if it changed), then export the static site to `docs/` |
| `npm start` | Preview `docs/` on port 3009 |
| `npm run verify:export` | Check the exported site offline |
| `npm run worker:dev` | Preview the build and the recommendation endpoint in the local Workers runtime; run `npm run build` first |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript type check |
| `npm test` | Run the Jest unit tests |
| `npm run catalog:pull` | Pull the catalog snapshot from Supabase into `data/catalog.json` |
| `npm run icons:fetch` | Fetch icons for sites that have none; `-- --host <domain>` fetches one, `-- --all` fetches all again |
| `npm run check:links` | List duplicate URLs; `-- --online` checks the links over the network |

## Self-hosting

You need GitHub, [Supabase](https://supabase.com/) and [Cloudflare](https://www.cloudflare.com/) accounts. Fork this repository, clone your fork and run `npm ci`.

### 1. Create the database

Create a Supabase project, then set up the tables and load the starter directory:

~~~sh
npx supabase login
npx supabase link --project-ref your-project-ref
npx supabase db push --remote --include-seed
~~~

The seed data has 7 categories and more than 170 sites, which you can edit later in the admin console. If the connection fails, see [Database changes](handbook/backend.md#数据库变更) (in Chinese).

In the Supabase dashboard, open Authentication → URL Configuration and set Site URL to your domain. Verification and password-reset emails link back to it.

### 2. Replace the site-specific values

Some values are written in the source, so change them in your fork:

| File | What to change | If you don't |
| --- | --- | --- |
| [utils/config.ts](utils/config.ts) | Supabase URL, publishable key and `repoUrl` | Pages, catalog sync and link checks keep using the original site's database |
| [wrangler.jsonc](wrangler.jsonc) | In `vars`: the repository that receives recommendations, the Supabase URL and the publishable key | Recommendations go to the original repository, and duplicate checks look at the original directory |
| [components/Analytics.tsx](components/Analytics.tsx) | The Baidu Analytics ID, or remove `<Analytics />` from [app/layout.tsx](app/layout.tsx) if you don't want analytics | Your visits are counted in the original site's analytics |
| [utils/config.ts](utils/config.ts) | `clarityId`, the Microsoft Clarity project ID, also settable with `NEXT_PUBLIC_CLARITY_ID`; empty means it is never loaded | Heatmaps and recordings go to the original site's project |
| [scripts/setup-secrets.mjs](scripts/setup-secrets.mjs) | The domains in `domains` | Turnstile rejects your domain |
| [data/links.ts](data/links.ts), [components/Layout/index.tsx](components/Layout/index.tsx), [.github/ISSUE_TEMPLATE/config.yml](.github/ISSUE_TEMPLATE/config.yml) | Footer links, author, repository and site links | Links point to the original site |

The site name 仙人指路 appears in `app/`, `components/`, `utils/seo.ts` and a few other places, and the logo and share images are in [public/brand](public/brand). Please replace them with your own, and update the privacy section of the `/about` page to match how you run the site.

### 3. Deploy to Cloudflare Workers

In the Cloudflare dashboard, open Workers & Pages, create a Worker by importing a Git repository, and connect your fork:

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Build command | `npm run build && npm run verify:export` |
| Deploy command | `npx wrangler deploy` |
| Build variable `SITE_URL` | Your site's address, such as `https://nav.example.com` |

The static directory, the 404 page and the `/api/submit` endpoint are configured in [wrangler.jsonc](wrangler.jsonc), so there is nothing to set for them in the dashboard. The first deployment gives you a `workers.dev` address. To use your own domain, add it under Settings → Domains & Routes; its DNS must be hosted on Cloudflare, and an existing DNS record for the same name has to be deleted first.

### 4. Enable site recommendations (optional)

Issues are off by default in forks, so turn them on in the repository settings first. Then run:

~~~sh
npx wrangler login
CLOUDFLARE_ACCOUNT_ID=your-account-id node scripts/setup-secrets.mjs
~~~

The script asks for a GitHub fine-grained token, creates a Turnstile widget and stores the secrets in Cloudflare. If you skip this step, the form on the site is disabled and visitors can still recommend sites through GitHub issues.

### 5. Enable the admin console and scheduled jobs

Sign up for your own account on your site first, then run:

~~~sh
npx supabase login
gh auth login
SUPABASE_PROJECT_REF=your-project-ref \
GITHUB_REPO=you/website-navigation \
node scripts/setup-admin.mjs
~~~

The script makes that account an admin and saves the `SUPABASE_SECRET_KEY` used by link checks to GitHub Actions. You can then manage sites at `/admin`.

Scheduled workflows don't run in forks by default. Enable "Sync catalog snapshot" and "Check site links" on the repository's Actions page.

### Deploying elsewhere

`docs/` contains only static files, so any static host works. Without the Worker the on-site recommendation form, 问仙人 and the MCP endpoint are unavailable; everything else works as usual. To deploy under a subpath, set `NEXT_PUBLIC_BASE_PATH` (for example `/website-navigation`) for both the build and the export check.

## Configuration

Build variables:

| Variable | Description | Default |
| --- | --- | --- |
| `SITE_URL` | Site address used in canonical URLs, the sitemap and share metadata; set it for both the build and the export check | `https://nav.imbingo.top` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | The value in `utils/config.ts` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable key, which is public | The value in `utils/config.ts` |
| `NEXT_PUBLIC_BASE_PATH` | Subpath to deploy under | Empty |
| `NEXT_PUBLIC_API_BASE` | Origin of the recommendation endpoint, when it differs from the site's | Empty (same origin) |

The GitHub Actions workflows only read `utils/config.ts`, so edit that file when you self-host. The environment variables are handy for switching databases locally.

Worker variables. The script in step 4 sets the first three; edit the other three under `vars` in [wrangler.jsonc](wrangler.jsonc). Plain variables changed in the dashboard are overwritten by the next deployment:

| Variable | Description |
| --- | --- |
| `GITHUB_TOKEN` | Secret. Fine-grained token with Issues: Read and write |
| `TURNSTILE_SECRET_KEY` | Secret. Turnstile secret key |
| `TURNSTILE_SITE_KEY` | Turnstile site key |
| `GITHUB_REPO` | Repository that receives recommendations; defaults to `bingoYB/website-navigation` |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` | Used to check whether a site is already listed |

## How it works

Supabase is the source of truth for the directory, and admins edit it in the admin console. Visitors first see the snapshot taken at build time; the browser then loads the latest directory from the public read-only function `nav_tree()`, so edits appear without a rebuild. Every day GitHub Actions commits the database snapshot and any new site icons to `main`, and Cloudflare rebuilds and publishes the site. If the database is unreachable, the build uses the snapshot in the repository.

~~~mermaid
flowchart LR
  admin["Admin console"] -->|edit sites| db[("Supabase<br/>directory data")]
  db -->|"daily sync<br/>catalog-sync.yml"| snap["data/catalog.json<br/>public/icons"]
  snap -->|commit to main| build["Cloudflare build<br/>Next.js static export"]
  build --> site["Static site"]
  site --> browser["Visitor's browser"]
  db -->|"nav_tree(), public read-only<br/>latest directory"| browser
  check["Link checks<br/>site-check.yml, daily"] -->|mark or restore sites| db
~~~

## Project structure

| Directory | Contents |
| --- | --- |
| `app/` | Pages and routes: home, categories, tool guides, topics, articles, `/about`, `/me`, `/admin`, sitemap, robots |
| `components/` | UI components: sidebar layout, search, favorites, recommendation form, admin console, ad slots and shared form controls |
| `content/` | Markdown sources for topics and articles |
| `data/` | Catalog snapshot, category tables, tool guides, ad configuration, footer links, icon list |
| `handbook/` | Maintainer docs |
| `public/` | Static assets, including site icons and the title fonts |
| `scripts/` | Catalog pull, icon fetching, link checks, export verification and setup scripts |
| `service/` | Search suggestion requests |
| `state/` | Zustand stores, including the live catalog in the browser |
| `styles/` | Stylesheets |
| `supabase/` | Database migrations, seed data and local stack configuration |
| `tests/` | Jest unit tests |
| `utils/` | Shared helpers: configuration, search, favorites, analytics events, SEO, ad validation and more |
| `worker/` | Cloudflare Worker: the recommendation endpoint `/api/submit`, 问仙人 at `/api/consult` and the MCP endpoint `/mcp` |

`docs/` is the build output and is not committed; the project docs are in `handbook/`.

## Documentation

These documents are in Chinese.

| Document | Contents |
| --- | --- |
| [Release and build](handbook/deployment.md) | Release branch, Cloudflare settings, local build and verification |
| [Directory](handbook/catalog.md) | Data and snapshots, category structure and conventions, site icons, link checks |
| [Backend](handbook/backend.md) | Supabase and the Cloudflare Worker, favorite limits, recommendations, admin console, database changes |
| [Routes, search engines and content](handbook/seo-and-content.md) | Routes and indexing, answer-engine optimization, fields, writing rules and validation for topics and articles |
| [Ad slots](handbook/ads.md) | Placements, creative configuration, preview, labeling rules, privacy |
| [Analytics and privacy](handbook/privacy.md) | Full description of analytics events and personal data |
| [Category rollout, December 2026](handbook/history/2026-12-taxonomy-rollout.md) | Migrations that were run, rollout order, rollback and local verification commands |

## Contributing

- **Recommend a site**: choose 推荐网站 in the sidebar of the [live site](https://nav.imbingo.top/), or fill in the [issue form](https://github.com/bingoYB/website-navigation/issues/new?template=site-submission.yml). Without the form, title the issue `网站自荐｜<site name>` and fill in [the fields of the form](.github/ISSUE_TEMPLATE/site-submission.yml). Each of these creates a public GitHub issue, so leave out personal information.
- **⭐ Star the project**: few people know it yet. More stars make it easier to find, and the sites listed here get seen more too. Listing never depends on it.
- **Report a problem**: [open an issue](https://github.com/bingoYB/website-navigation/issues/new) for dead links, wrong information or page errors.
- **Contribute code**: branch from `main` and open a pull request against `main`. For larger changes, open an issue to discuss them first. Before you submit, run:

~~~sh
npm run lint
npm run typecheck
npm test -- --runInBand
~~~

The database is the source of truth for listed sites. Please don't edit `data/catalog.json` directly; the daily sync overwrites it.

## Privacy

This is how nav.imbingo.top handles data:

- It uses Baidu Analytics and also keeps anonymous daily totals in Supabase (visitors, type of source, first page opened, clicks, searches and similar), with no record of single visits. Events use fixed labels only and never include search text, target URLs or user identifiers.
- It uses Microsoft Clarity for heatmaps and recordings. Page text and input are masked before they are sent. Visitors who are signed in, or whose favorites or recent visits hold an address outside the directory, are not recorded. See [handbook/privacy.md](handbook/privacy.md).
- To opt out, enable DNT or GPC in the browser. All analytics then stay off.
- Visitors who are not signed in only request public directory data from Supabase. For signed-in users, the account email and favorites are stored in Supabase, and only the owner can read or change their favorites.
- Recently visited sites stay in the browser and are never uploaded.
- Search suggestions send what you type to Bing. Recommended sites are published as GitHub issues.
- 问仙人 sends a question to Cloudflare Workers AI only when the visitor asks it; it is neither stored nor logged. Taking a question to another AI opens its website with the text.

For details, see [Analytics and privacy](handbook/privacy.md) (in Chinese).

## License

The code is released under the [MIT License](LICENSE). The license does not cover the name 仙人指路, the logo or the share images in [public/brand](public/brand); replace them with your own when you self-host.

Third-party assets keep their own terms. The title fonts are subsets of Noto Serif SC under the [SIL OFL 1.1](public/fonts/OFL.txt). Icons and trademarks of listed websites belong to their owners and are used only to identify the links.

## Contact

Email: binhdu@foxmail.com
