# ModelBench

**Live demo:** [Open ModelBench](https://modelbench-mocha.vercel.app/)

**An ML model evaluation and experiment tracking dashboard.**

ModelBench gives ML engineers one workspace to organize datasets, register model versions, record experiment runs, inspect evaluation metrics, and compare results.

> [!IMPORTANT]
> **Demo / prototype status:** This repository is a frontend-first prototype. The included experiment metrics are seeded sample data or values entered manually by a user. ModelBench does **not** train models or run an evaluation pipeline. Confusion matrices are illustrative values reconstructed from entered metrics, not raw predictions. Do not use the sample results to make production or research claims.

## Features

- **Overview dashboard** — experiment, model and dataset totals; best F1; metric trends; recent activity; model leaderboard.
- **Experiment tracking** — searchable, filterable and sortable runs with status, model, dataset, accuracy, precision, recall, F1 and inference latency.
- **Run details** — metric summaries, parameter values, notes, run metadata and an illustrative confusion matrix.
- **Run comparison** — compare 2–5 experiments side by side, inspect metric charts and identify per-metric winners.
- **Hugging Face model discovery** — search live public Hub models, inspect downloads, likes, task, library and license metadata, then import metadata into the local model registry.
- **Model registry** — register and edit models, frameworks, tasks, versions and lifecycle status.
- **Hugging Face dataset discovery** — search live public Hub datasets, inspect popularity, task and license metadata, then import metadata into the local dataset registry.
- **Dataset registry** — organize datasets, versions, row/feature counts, task types, split ratios and notes.
- **Manual experiment records** — add a run by selecting a model and dataset and entering hyperparameters and metrics. F1 is calculated from precision and recall.
- **Settings** — workspace profile, theme, density and demo-data reset.
- **Usability** — global search (`Ctrl+K` / `⌘K`), responsive navigation, validation, toast feedback and browser-local persistence.

## Tech stack

| Area | Technology |
| --- | --- |
| Language | TypeScript |
| UI | React 19 |
| Full-stack framework / routing | TanStack Start, TanStack Router |
| Styling | Tailwind CSS v4 |
| Components | shadcn/ui, Radix UI |
| Charts | Recharts |
| Forms / validation | React Hook Form, Zod |
| Notifications | Sonner |
| Build tooling | Vite |
| Tests | Vitest, Testing Library |
| Package manager | Bun |

## Getting started

### Requirements

- [Bun](https://bun.sh/) (recommended; the repository includes `bun.lock`)
- Node.js version supported by the installed Vite/TanStack toolchain

### Install and run

```bash
git clone https://github.com/daxlerboi/modelbench-.git
cd modelbench-
bun install
bun run dev
```

Open the local URL printed by Vite (the project is configured for port `8080`).

### Available scripts

| Command | Description |
| --- | --- |
| `bun run dev` | Start the development server |
| `bun run build` | Create a production build |
| `bun run preview` | Preview the production build locally |
| `bun run test` | Run the Vitest suite once |
| `bun run test:watch` | Run tests in watch mode |
| `bun run lint` | Run ESLint |
| `bun run format` | Format files with Prettier |

## Project structure

```text
.
├── public/                  # Static assets
├── src/
│   ├── components/
│   │   ├── app/             # App shell, dialogs, badges and shared UI
│   │   └── ui/              # Reusable shadcn/Radix components
│   ├── hooks/               # React hooks
│   ├── lib/
│   │   ├── metrics.ts       # F1, metric formatting, winners, illustrative matrix
│   │   ├── seed.ts          # Seeded demo models, datasets and runs
│   │   ├── store.ts         # Client-side application store and persistence
│   │   └── types.ts         # Shared domain types
│   ├── routes/               # Overview, experiments, compare, models, datasets, settings
│   ├── test/                 # Unit and route tests
│   ├── router.tsx
│   ├── server.ts
│   ├── start.ts
│   └── styles.css
├── .env.example
├── .gitignore
├── AGENTS.md
├── package.json
└── vite.config.ts
```

## Hugging Face Hub integration

ModelBench queries the public Hugging Face Hub read API directly from the browser for model and dataset discovery. This requires no Hugging Face token, paid inference provider, model download, remote compute job, or external AI builder subscription. Search results are live Hub metadata; importing a repository stores metadata in this browser only. It does not download model weights or dataset files, create an inference endpoint, or run evaluation. Imported datasets intentionally show zero/unknown row, feature, and split counts until their files are inspected.

Hub downloads and likes are popularity metadata, not model-quality benchmark scores. The existing comparison and experiment views continue to display seeded or manually entered metrics, clearly distinguished from real evaluation results.

## Data and persistence

The prototype uses a small client-side store and saves changes to the browser's `localStorage` under the key `modelbench:v1`. The initial workspace is populated with sample models, datasets and experiment runs. Changes made in one browser are local to that browser; there is no shared account or remote database in this version.

The application calculates F1 as the harmonic mean of precision and recall. Its confusion-matrix visualization is explicitly illustrative because it is derived from aggregate metrics rather than actual prediction-level labels.

## Environment variables

No application secrets or external API keys are required for the current prototype. See [`.env.example`](.env.example) for the intentionally empty configuration template. Keep real credentials in your local `.env` file and never commit them.

## Current limitations

- No model training, inference or automated evaluation execution yet; Hugging Face discovery is metadata-only.
- No backend database, authentication or multi-user synchronization.
- Metrics are sample/demo values or manually entered records.
- Confusion matrices are estimates for visualization only.
- Browser data is stored locally and can be cleared by resetting demo data or clearing site storage.

## Roadmap

- Add a backend API and persistent database.
- Connect evaluation jobs and ingest real metric artifacts.
- Store prediction-level outputs for genuine confusion matrices and richer diagnostics.
- Add authentication, workspace permissions and shared experiment history.
- Add reproducible artifact/version tracking and exportable experiment reports.

## Contributing

Issues and pull requests are welcome. Before submitting changes, run:

```bash
bun run test
bun run lint
bun run build
```

Please keep the demo-data disclaimer visible unless a real evaluation backend has been implemented and verified.

## License

No license has been added yet. Unless a license is added to this repository, standard copyright restrictions apply.
