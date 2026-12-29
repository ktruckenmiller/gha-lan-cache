# GHA LAN cache

CDK stack for FalconDev OSS GitHub Actions Cache Server 10.1.0 on ECS Anywhere. The stack targets account 601394826940, us-west-2, cluster `test-btc`, and pins the service to `computer == bee-1`.

## Endpoint
- Base URL: `http://192.168.1.216:3100`
- Health: `curl -i http://192.168.1.216:3100/health`
- The server was reachable from this Mac and from the `runner` user on `gha-arm64` Lima.
- Transport is HTTP, not TLS. Keep it on the trusted CI network. The vendor says runner tokens are verified and caches are scoped; `/metrics` is unauthenticated and only mutually trusted workflows should write caches.

## Runner integration
No runner was changed and no cache save/restore has been tested. Stock GitHub runners overwrite the results URL. FalconDev documents a forked runner or a binary patch; its fork skips self-updates. See https://gha-cache-server.falcondev.io/getting-started and https://gha-cache-server.falcondev.io/faq#is-it-secure before changing a runner.

## Storage and operation
`bee-1:/var/lib/gha-lan-cache` is mounted at `/app/.data` as UID/GID 65532. The filesystem and SQLite backend is single-instance. Deployment stops the old task before starting the new one. `CACHE_MAX_SIZE_BYTES` is 50 GiB and the filesystem usage eviction threshold is 70%. Monitor disk usage; this is not a filesystem quota. Container logs use Docker on bee-1, not CloudWatch.

For an optional UniFi DNS A record, point a name to `192.168.1.216` and retain port 3100. The current `API_BASE_URL` advertises the IP. If a canonical DNS URL is desired, change that URL separately from the bind address and redeploy after verifying resolution.

## CDK
The package manifest declares the dependencies. After installing them in this directory: `npm run cdk -- synth`, `npm run cdk -- diff`, then `npm run cdk -- deploy GhaLanCacheStack`. Review the diff and target account before deploying. The initial deploy reused the existing `ecs-anywhere-mesh/infra/node_modules` via `NODE_PATH`; this repo does not include installed dependencies or a remote.
