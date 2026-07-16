# PowerRanger deploy targets.
# Run `make help` for a list. Both packages pin Node 24; every recipe
# activates it via nvm when available (otherwise the current shell's node
# is assumed to be 24, e.g. via Volta).

SHELL := /bin/bash
NODE24 := if [ -s "$$HOME/.nvm/nvm.sh" ]; then source "$$HOME/.nvm/nvm.sh" && nvm use 24 >/dev/null; fi

.DEFAULT_GOAL := help

.PHONY: help deploy deploy-worker deploy-app verify setup login db-create db-init-remote secret

help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

deploy: deploy-worker deploy-app ## Deploy backend worker + frontend app

deploy-worker: ## Test, typecheck, then deploy worker/ to Cloudflare Workers
	@$(NODE24); cd worker && npm test && npm run typecheck && npm run deploy

deploy-app: ## Test, build, then deploy app/ to Cloudflare Pages
	@$(NODE24); cd app && npm test && npm run deploy

verify: ## Run both packages' tests + typechecks without deploying
	@$(NODE24); cd worker && npm test && npm run typecheck
	@$(NODE24); cd app && npm test && npx tsc --noEmit

# ---- One-time setup (interactive, owner-run) --------------------------------

setup: login db-create db-init-remote secret ## Full one-time Cloudflare setup (login → D1 → schema → secret)

login: ## Log in to Cloudflare (interactive, one-time)
	@$(NODE24); cd worker && npx wrangler login

db-create: ## Create the remote D1 database (paste database_id into worker/wrangler.toml)
	@$(NODE24); cd worker && npx wrangler d1 create power-ranger

db-init-remote: ## Apply schema.sql to the remote D1 database
	@$(NODE24); cd worker && npm run db:init:remote

secret: ## Set the production ADMIN_TOKEN secret (interactive)
	@$(NODE24); cd worker && npx wrangler secret put ADMIN_TOKEN
