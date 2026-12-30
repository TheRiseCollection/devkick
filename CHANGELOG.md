# Changelog

One heading per published version, newest first. The gate refuses a version with no entry here.

## 1.1.2 (12-29-2026)
- Added: `devkick --version`.
- Added: the LICENSE file.

## 1.1.1 (12-28-2026)
- Fixed: `.env` is no longer loaded into the commands devkick starts. A `NODE_ENV=production` in it left the dev packages out of the install, and its values beat your dev server's own files.

## 1.1.0 (12-28-2026)
- Fixed: when a step fails, devkick names it at the end and exits with code 1, instead of saying it is complete.
- Added: `compose.yaml`, `compose.yml` and `docker-compose.yaml` are found, not only `docker-compose.yml`.
- Changed: runs `docker compose`, or `docker-compose` where the plugin is missing.

## 1.0.10
- `repository` in package.json points to the public source, github.com/TheRiseCollection/devkick, so npm links to it.

## 1.0.9
- README in the same format as the other RISE packages: banner (loaded from jsDelivr, so `assets/social-preview.png` now ships in the package), one install block, no badge row. Shorter package description. `files` lists what is published.

## 1.0.8
- npm page: homepage is the package's therisecollection.co page (or its npm page), issues go to contact@therisecollection.co, and the repository link is gone: the source now lives in a private repo.
- `files` in package.json: the tarball holds the code and README only, no repo tooling such as .rise-gate.

## 1.0.7
- Current npm release (badges, docs and metadata).
- Earlier versions: see the git history.
