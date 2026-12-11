# Architect+

Design, inspect, animate and export AWS, Azure, Google Cloud and hybrid architecture diagrams.
Next.js (App Router) + TypeScript + Tailwind, Supabase (Auth + Postgres + RLS), Gemini behind a swappable provider layer, React Flow canvas.

## Project structure

```
supabase/migrations/001_init.sql     tables, triggers, RLS policies
supabase/migrations/002_gcp_cloud_focus.sql  enables Google Cloud as a project focus
src/middleware.ts                    session refresh + route protection
src/app/
  login/                             sign in / sign up
  dashboard/                         project list (search, filter, create, rename, delete)
  catalog/                            searchable AWS, Azure and Google Cloud service catalog
  templates/                          create diagrams from reference architectures
  projects/[id]/                     project view + "Create a new architecture" modal
  diagrams/[id]/                     canvas editor (manual and AI modes)
  api/ai/generate/route.ts           authenticated multipart endpoint: files + chat -> diagram JSON
src/components/editor/               canvas, nodes, animated edge (Live Motion), palette, inspector, chat, PNG/PDF export
src/components/shell/                app shell, modal, projects table, project view
src/lib/ai/                          provider.ts (interface), gemini.ts, bedrock.ts, prompt.ts, index.ts (factory)
src/lib/files/                       constraints.ts (shared limits), parse.ts (CSV, DOCX, XLSX/XLS, images)
src/lib/diagram/                     zod schema, normalize, auto-layout, React Flow conversion, templates
src/lib/catalog.ts                   AWS / Azure / Google Cloud / on-prem service definitions used by palette and AI prompt
src/lib/thesvg.ts                    live theSVG registry lookup for provider and service artwork
```

## 1. Run locally (VS Code)

```bash
# Node 20+ required
npm install
cp .env.example .env.local     # then fill in the values (steps 2 and 3)
npm run dev                    # http://localhost:3000
```

Useful: `npm run typecheck`.

## 2. Supabase

1. Create a project at supabase.com.
2. **SQL Editor** -> paste `supabase/migrations/001_init.sql` -> Run. This creates `projects`, `diagrams`, `diagram_files` with RLS keyed on `auth.uid()`.
3. If the original schema is already installed, run `supabase/migrations/002_gcp_cloud_focus.sql` to enable Google Cloud project focus.
4. **Project Settings -> API**: copy the Project URL and the `anon` public key into `.env.local` as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. **Authentication -> URL Configuration**: set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to Redirect URLs. (Add your Vercel URLs here later.)
6. For quick testing you can turn off **Confirm email** under Authentication -> Providers -> Email.

Sign-up stores first and last name in Supabase Auth user metadata (`first_name` and `last_name`); no profile table migration is needed.

The anon key is safe in the browser only because RLS is on. Never use the `service_role` key in this app.

## 3. Gemini

1. Create a key in Google AI Studio.
2. Put it in `.env.local` as `GEMINI_API_KEY`. Optionally set `GEMINI_MODEL` (default `gemini-3.5-flash-lite`).
3. The key is read only in server code (`src/lib/ai/gemini.ts`, reached from the API route). It never has a `NEXT_PUBLIC_` prefix.

## 4. Push to GitHub

```bash
git init && git add . && git commit -m "Architect+ initial commit"
git branch -M main
git remote add origin https://github.com/<you>/architect-plus.git
git push -u origin main
```

`.env.local` is git-ignored. Do not commit secrets.

## 5. Deploy to Vercel

1. vercel.com -> **Add New -> Project** -> import the GitHub repo (framework auto-detected as Next.js).
2. **Environment Variables** (Production and Preview): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite` (optional), `AI_PROVIDER=gemini`.
3. Deploy, then add `https://<your-app>.vercel.app` and `https://<your-app>.vercel.app/auth/callback` to Supabase Redirect URLs, and set Site URL to the production URL.
4. Vercel caps request bodies at 4.5 MB, so uploads are limited to 4 MB per file and about 4 MB in total. The AI route has `maxDuration = 60` (check your Vercel plan's limit).

## 6. Moving to EC2 + AWS Bedrock later

All AI access goes through `AiDiagramProvider` (`src/lib/ai/provider.ts`). The UI, canvas and diagram schema only ever see `{ reply, diagram }`.

- `BedrockDiagramProvider` (`src/lib/ai/bedrock.ts`) is already implemented as an HTTP client.
- Build a small service on EC2 (behind HTTPS and a security group that allows only Vercel egress or your auth layer) exposing `POST /v1/diagram`. Request body is the `GenerateInput` JSON; response is `{ reply, diagram }`. The service can import `buildSystemPrompt`, `buildUserText` and `parseModelJson` from `src/lib/ai/prompt.ts`, call Bedrock (Converse API with a Claude or Nova model; images go in as image content blocks), and return the validated result.
- Switch with env vars only: `AI_PROVIDER=bedrock`, `BEDROCK_SERVICE_URL=https://ai.example.com`, `BEDROCK_SERVICE_TOKEN=<shared secret>`.

## How the main features work

- **Create a new architecture**: project page -> modal -> Manual (blank or starter template) or AI assistant.
- **Canvas**: drag components from the palette, drop inside a VPC/VNet/subnet/security boundary to group them (dragging a node into or out of a boundary re-parents it). Drag between the dots on two components to connect. Provider/service artwork is resolved from the live theSVG registry; built-in category icons remain as a fallback. The Inspector edits names, service type, properties, edge label/protocol/direction/speed. Backspace deletes. Edits autosave.
- **AI chat**: describe requirements, attach files, iterate. Gemini streams its response so complete groups, services and connections preview on the canvas as they are generated. If the AI only changes existing items, your layout is kept; if it adds items, the diagram is re-laid out automatically. "Auto-layout" re-runs it on demand.
- **File ingestion**: CSV, DOCX, XLSX/XLS are parsed server-side to text; PNG/JPG go to Gemini as images. Output is validated with zod and repaired (duplicate ids, dangling edges, parent cycles) before it reaches the canvas.
- **Live Motion**: toolbar switch. Animated dashes and pulses travel along each connector in its flow direction (both ways for bidirectional edges); global speed in the toolbar, per-edge speed and direction in the Inspector.
- **Export**: Export menu -> PNG (whole diagram, up to 3x resolution, editing handles hidden) or PDF (title, project name, date and PDF metadata, page sized to the diagram). Live Motion PNG/PDF exports include static flow markers in the captured frame. With Live Motion on, GIF downloads a looping animation at the selected speed (longest side up to 1600 px).

## Security notes

- Every page is guarded by middleware; the AI route calls `supabase.auth.getUser()` and returns 401 otherwise.
- RLS on `projects`, `diagrams` and `diagram_files`; a diagram can only be inserted into a project the user owns.
- Uploads: allow-listed extensions and MIME types, size/count limits on client and server, and magic-byte checks (a renamed `.exe` is rejected). Files are parsed in memory and never stored; only metadata is saved.
- Prompt injection: extracted text is sanitised, wrapped in `<untrusted_document>` tags (any attempt to close the tag is stripped), the system prompt marks it as data only, and the model's output is schema-validated so it can only produce diagram JSON.
- Not included yet: per-user rate limiting on `/api/ai/generate` (recommended before public launch, e.g. Upstash Ratelimit). theSVG provides icons only; local service definitions continue to drive architecture semantics, palette categories, and AI output.
