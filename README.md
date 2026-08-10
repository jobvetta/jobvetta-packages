# Jobvetta packages

Official client libraries for the [Jobvetta API](https://www.jobvetta.com/api),
which searches live India jobs gathered from official employer career pages.

| Registry | Package | Source |
| --- | --- | --- |
| npm | [`jobvetta`](https://www.npmjs.com/package/jobvetta) | [`typescript/`](./typescript/) |
| JSR | [`@jobvetta/sdk`](https://jsr.io/@jobvetta/sdk) | [`typescript/`](./typescript/) |
| PyPI | [`jobvetta`](https://pypi.org/project/jobvetta/) | [`python/`](./python/) |
| Go | [`github.com/jobvetta/jobvetta-go`](https://pkg.go.dev/github.com/jobvetta/jobvetta-go) | [`jobvetta/jobvetta-go`](https://github.com/jobvetta/jobvetta-go) |
| Swift Package Manager | [`jobvetta-swift`](https://github.com/jobvetta/jobvetta-swift) | [`jobvetta/jobvetta-swift`](https://github.com/jobvetta/jobvetta-swift) |
| JitPack | [`com.github.jobvetta:jobvetta-java`](https://jitpack.io/#jobvetta/jobvetta-java) | [`jobvetta/jobvetta-java`](https://github.com/jobvetta/jobvetta-java) |

## Prepared package

The [`jobvetta` Rust crate](./rust/) is implemented, tested, and release-checked. Its crates.io publication is waiting for verification that the stored registry token belongs to the Jobvetta publisher identity.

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

Rust:

```sh
cd rust
cargo fmt --check
cargo clippy --all-targets --all-features -- -D warnings
cargo test --all-features
cargo package
```
