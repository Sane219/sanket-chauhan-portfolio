# AGENTS.md — Coding Agent Guidelines

## Project Overview

Sanket Chauhan's personal portfolio site. Built with **Vite + React 18 + TypeScript**, styled with **Tailwind CSS** and **shadcn/ui** components.

## Commands

```sh
npm run dev          # Start dev server (http://localhost:8080)
npm run build        # Production build
npm run build:dev    # Development-mode build
npm run lint         # Run ESLint (flat config)
npm run preview      # Preview production build locally
```

**Testing:** No test framework is currently configured. To add one, install Vitest:
```sh
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
# Add "test": "vitest" to package.json scripts
# Run: npx vitest (watch mode) or npx vitest run (single run)
# Run single test: npx vitest run -t "test name" or npx vitest path/to/file.test.tsx
```

## Architecture

```
src/
├── App.tsx              # Root: QueryClient, Router, Toaster providers
├── main.tsx             # Entry point (createRoot)
├── index.css            # Global styles + Tailwind + CSS variables
├── components/          # Feature components (Hero, About, Skills, etc.)
│   └── ui/              # shadcn/ui primitives (Button, Card, Dialog, etc.)
├── pages/               # Route-level components (Index, NotFound)
├── hooks/               # Custom hooks (use-toast, use-mobile)
└── lib/
    └── utils.ts         # cn() utility (clsx + tailwind-merge)
```

**Path alias:** `@/*` → `./src/*` (configured in tsconfig + vite.config)

## Code Style

### Imports
- Use `@/` alias for all internal imports: `import { Button } from "@/components/ui/button"`
- Group imports: external libraries first, then internal `@/` imports, then relative imports
- React hooks imported from `"react"`; named imports preferred

### TypeScript
- **Strict mode is OFF** (`strict: false`, `strictNullChecks: false`, `noUnusedLocals: false`)
- Prefer explicit types for function parameters and return types
- Use `type` for object shapes, `interface` for component props
- Use `as const` for literal unions and config objects
- ESLint rule `@typescript-eslint/no-unused-vars` is disabled — still avoid unused vars

### Naming Conventions
- **Components:** PascalCase (`Hero`, `Navigation`, `NotFound`)
- **Hooks:** camelCase with `use-` prefix (`use-toast.ts`, `use-mobile.tsx`)
- **Utility functions:** camelCase (`cn`, `genId`)
- **CSS classes:** Tailwind utility classes; custom animations kebab-case in `tailwind.config.ts`
- **Files:** PascalCase for components, camelCase for hooks/utils

### Formatting
- 2-space indentation
- Semicolons required
- Double quotes for strings (per existing codebase convention)
- Trailing commas in multi-line objects/arrays
- Arrow functions for components: `const Hero = () => { ... }`

### React Patterns
- Functional components only (no class components)
- Use `useState` and `useEffect` from React; prefer early returns in effects
- Data fetching via **TanStack Query** (`@tanstack/react-query`)
- Routing via **React Router v6** (`BrowserRouter`, `Routes`, `Route`)
- Forms via **React Hook Form** + **Zod** validation
- Toast notifications via `sonner` or shadcn `useToast`

### Styling (Tailwind CSS)
- Use `cn()` from `@/lib/utils` for conditional class merging: `cn("base", condition && "conditional")`
- shadcn CSS variables for theming: `hsl(var(--primary))`, `hsl(var(--background))`, etc.
- Dark mode via class strategy (`darkMode: ["class"]`)
- Custom animations defined in `tailwind.config.ts` keyframes
- Prefer Tailwind utility classes over inline styles; use `style={{}}` only for dynamic values (e.g., `animationDelay`)

### Error Handling
- Use `sonner` toast for user-facing errors
- Route-level error boundary via `NotFound` catch-all route
- TanStack Query handles async error states natively
- No global error boundary currently — add one if new features require it

### shadcn/ui
- Add components via `npx shadcn@latest add <component>`
- All UI primitives live in `src/components/ui/`
- Do not modify shadcn/ui files directly — extend via composition or wrapper components

## Git Workflow
- Commit messages: imperative mood, concise (`"fix: resolve hero section overflow"`)
- Feature branches: `feature/<name>`, `fix/<name>`
- No `.cursorrules`, `.cursor/rules/`, or `.github/copilot-instructions.md` exist — this file is the sole agent instruction source.
