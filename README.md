# AIthon2026-2

## Setup

Needs Node.js 22.20+, `jq`, `curl` and OpenSpec (`npm install -g @fission-ai/openspec@latest`).

```sh
cp .env.example .env   # fill in the Jira settings
scripts/doctor.sh      # check tools, Jira login and workspace files
```

## Commands

```sh
scripts/start.sh   # install, build and start the app on port 8080
scripts/test.sh    # install and run all checks
```
