This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Chat assistant

The site-wide assistant is mounted from `app/layout.js`. Conversation copy, prompts,
options, labels, and summary fields are configured in `components/chatFlow.js`.
The WhatsApp and call links use the contact phone number in `siteData.js`.

The chat assistant uses no additional libraries. Admin authentication uses
`bcryptjs` and `jose`. To configure admin access and local JSON lead storage, copy
`.env.example` to `.env.local`:

```powershell
Copy-Item .env.example .env.local
```

The default `CHAT_LEADS_FILE=leads.json` stores submissions in
`data/leads.json`; the API creates the folder/file on the first successful lead.
This filesystem storage is suitable for local development or a self-hosted Node.js
server with persistent writable storage. It is not durable across deployments on
serverless platforms; use a persistent database or storage service there.

Run and test the app:

```powershell
npm run dev
```

Open `http://localhost:3000`, open the chat, complete the prompts, and confirm the
final call and WhatsApp actions. You can also build the production app with
`npm run build` and serve it with `npm start`.

## Admin panel — stage 1

The protected admin dashboard is available at `/admin`; sign in at
`/admin/login`. Configure credentials and seed the site data before starting the
server:

```powershell
Copy-Item .env.example .env.local
npm run set-admin-password -- "<admin username or email>"
npm run seed
npm run dev
```

The password setup script securely prompts for the password without displaying
it or placing it in command history. It stores only a bcrypt hash and generates
the session secret in the ignored `.env.local` file. Restart the dev server after
changing credentials. The seed command fills empty collections
in `data\` with the current site content; it does not overwrite existing records.
The dashboard, Products, and Categories screens are available. Other content
management screens will be added in subsequent stages.

## Admin panel — stage 2

Open `/admin/products` to manage products and `/admin/categories` to manage
product categories. Product images are uploaded to
`public\uploads\products` (JPG, PNG, or WebP; maximum 5 MB per file). Public
product lists and `/products/[slug]` detail pages read from the JSON data in
`data\products.json` and `data\categories.json`; hidden products and products
in hidden categories are not shown publicly.

To check the product and category flows locally, start `npm run dev`, sign in
at `/admin/login`, then add or edit a product, toggle its visibility, and open
its public detail link. Category visibility, ordering, and deletion are managed
at `/admin/categories`. The existing site currently seeds four products with
images in one category.

## Home page content and product marquee

The home page, navigation, contact details, and footer are configured in the JSON
files under `data\` (`hero-slides.json`, `services.json`, `taglines.json`,
`machines.json`, `workflow.json`, `moulds.json`, `certification.json`,
`corporate-video.json`, `about.json`, `footer.json`, and `site.json`). Add a
service object to `services.json`, a machine object to `machines.json`, or a
mould object to `moulds.json`; each API is available at `/api/<file-name>`.
Drop supported product photos (JPG, JPEG, PNG, WebP, or AVIF) into
`public\images\marquee\`. They appear automatically in the scrolling strip,
sorted by file name. If the folder has no supported images, the strip stays
hidden.
