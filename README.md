# Jobvetta packages

Official client libraries for the [Jobvetta API](https://www.jobvetta.com/api),
which searches live India jobs gathered from official employer career pages.

| Registry | Package | Source |
| --- | --- | --- |
| npm | [`jobvetta`](https://www.npmjs.com/package/jobvetta) | [`typescript/`](./typescript/) |
| JSR | [`@jobvetta/sdk`](https://jsr.io/@jobvetta/sdk) | [`typescript/`](./typescript/) |
| PyPI | [`jobvetta`](https://pypi.org/project/jobvetta/) | [`python/`](./python/) |
| Go | [`github.com/jobvetta/jobvetta-go`](https://pkg.go.dev/github.com/jobvetta/jobvetta-go) | [`jobvetta/jobvetta-go`](https://github.com/jobvetta/jobvetta-go) |

All packages use the same public REST API contract:

- Base URL: `https://api.jobvetta.com/v1`
- Authentication: `Authorization: Bearer YOUR_KEY`
- Free allowance: 50 requests per UTC day, shared with the hosted MCP server
- Coverage: India only

Get a free key from the [Jobvetta dashboard](https://www.jobvetta.com/dashboard#/mcp).

## Development

TypeScript:

```sh
cd typescript
npm install
npm test
npm pack --dry-run
```

Python:

```sh
cd python
python3 -m unittest discover -s tests -v
python3 -m build
twine check dist/*
```
