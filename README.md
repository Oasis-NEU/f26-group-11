This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Frontend

The `frontend` branch adds the KhouryConnect course and discussion workspace.
See [frontend setup, feature map, and demo](docs/frontend.md). Run `npm run dev`
and open `http://localhost:3000/?demo=1` for a clearly labeled interactive demo;
the real workspace uses FastAPI and Supabase Auth.

## Database

KhouryConnect's PostgreSQL schema, local setup, and verification commands are in
[docs/database.md](docs/database.md). The migration preserves the 11 Airtable tables,
including comments, course offerings, enrollments, and student profiles.
The hosted project, verified endpoints, and deployment commands are documented in
[docs/supabase.md](docs/supabase.md). FastAPI setup and response contracts are in
[api/README.md](api/README.md).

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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
