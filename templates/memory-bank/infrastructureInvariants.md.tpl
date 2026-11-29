# {{PROJECT_NAME}} — Infrastructure Invariants

## 1. Host & Port Allocations
- **Port**: {{PORT}}
- **Ingress**: Reverse proxy via Caddy / Nginx.
- **Health Check Endpoint**: `{{HEALTH_URL}}`

## 2. Resource Boundaries
- Strict isolation of process PIDs, file storage, and network ports.
- Never share database credentials or storage buckets across distinct services.
- **Immutable Project Repository Non-Intrusiveness Invariant**: Memory Bank updates, bug-fix deployments, `upgrade`, `fleet upgrade`, and background hooks (`sync-memory-context.mjs`, `sync-living-docs.mjs`, `backlog.mjs`) MUST NEVER move, archive (`docs/archive/`), delete, overwrite, scaffold uninvited `docs/*`, or mutate the Git staging index of any project repository.
