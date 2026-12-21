# Contributing

Contributions, bug reports, and improvements are welcome.

## Local Setup

```bash
npm install
npm run typecheck
npm run build
npm run smoke
```

## Guidelines

- Keep TypeScript strict and idiomatic, reusing exported types from the Siebly SDKs rather than casting through `unknown`.
- Do not hardcode exchange REST or WebSocket URLs or bypass the SDK transport with raw `fetch` calls.
- Keep public CLI flags backward-compatible and document any new options in `README.md`.
