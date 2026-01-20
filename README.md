# Archal
> Part of the [QALint](https://qalint.com) ecosystem.

Runtime coverage agent for Node.js applications. Tracks function, statement, and branch coverage in real-time.

## Installation

```bash
npm install @qalint/archal
```

## Quick Start
Import `@qalint/archal` at the very top of your entry file (e.g., `index.ts` or `server.ts`):

```typescript
import '@qalint/archal';

// Your app code starts here...
import './app';
```

## Dashboard
By default, the dashboard is available at:
`http://localhost:3002/dashboard`

## Configuration
Set environment variables to control behavior:
- `QA_COVERAGE_ENABLED=true` (Required to activate)

## License
MIT