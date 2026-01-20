# Runtime Coverage Agent - Demo

Interactive demo showcasing the runtime coverage agent. Execute functions manually and watch coverage data update in real-time.

## Quick Start

```bash
cd demo
npm install
npm run build
npm run start:web-with-coverage
```

Open **http://localhost:3000** in your browser.

## Features

- **Interactive Web UI**: Execute User/Auth service functions
- **Real-time Coverage**: Live statistics and execution history
- **Independent Operation**: Works without dashboard running
- **Coverage Dashboard**: Full reports at http://localhost:3002/dashboard

## Architecture

- **Demo App** (Port 3000): Express server with web interface
- **Coverage Agent** (Port 3002): Collects and serves coverage data
- **Services**: User and Auth services with instrumented functions

## Usage

1. **Execute Functions**: Use the web UI to call service methods
2. **Monitor Coverage**: Watch statistics update in real-time
3. **View Reports**: Access detailed dashboard at /dashboard
4. **Reset Data**: Clear coverage data anytime

## Environment

Set `QA_COVERAGE_ENABLED=true` for coverage collection.

## Development vs Production

- **Development**: Uses local agent (`../dist/index.js`)
- **Production**: Use published npm package `@qa/runtime-agent`

## Troubleshooting

- **Coverage not updating**: Check `QA_COVERAGE_ENABLED=true`
- **UI not loading**: Verify port 3000 availability
- **Dashboard unavailable**: Check port 3002 and agent logs
- **Functions missing**: Ensure files in src/demo directories