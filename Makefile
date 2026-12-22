JS_COMMAND_RUNNER ?= yarn
JS_ESLINT_CONFIG ?= eslint.config.js
JS_SWITCHES_FOR_ESLINT_LINT = --report-unused-disable-directives --max-warnings 0
JS_SWITCHES_FOR_INSTALL = --immutable
JS_TEST_COMMAND ?= vitest
JS_TEST_DEFAULT_SWITCHES = run --typecheck --coverage.enabled=true --coverage.reporter=text --coverage.reporter=cobertura --reporter=junit --reporter=default --coverage.reportsDirectory=$(JS_BUILD_REPORTS_DIRECTORY) --outputFile=$(JS_BUILD_REPORTS_DIRECTORY)/unit-tests.xml

## The following should be standard includes
# include core makefile targets for release management
-include .make/base.mk

-include .make/docs.mk
-include .make/js.mk
-include .make/release.mk

DOCS_SPHINXOPTS = -W --keep-going

# include your own private variables for custom deployment configuration
-include PrivateRules.mak

# Regenerate the PDM TypeScript types in src/oso/generated/pdm, and the test fixtures,
# from the ska-db-oda in scripts/pdm/pdm-requirement.txt. Require uv (models also jq and docker).
PDM_REQUIREMENT = scripts/pdm/pdm-requirement.txt

models:
	scripts/pdm/generate_pdm_types.sh

pdm-fixtures:
	uv run --with-requirements $(PDM_REQUIREMENT) --script scripts/pdm/make_fixtures.py src/oso

PDM_VERSION_FILE = src/oso/generated/pdm/version.ts

# Pin the ska-db-oda release PDM_RELEASE, then regenerate the types and fixtures from it:
#   make pdm-update PDM_RELEASE=31.0.0
# The manual CI job pdm-update runs this too, then opens an MR (see .gitlab-ci.yml).
pdm-update: pdm-pin
	$(MAKE) models pdm-fixtures
	$(MAKE) pdm-check-version
	@echo "Updated the PDM types and fixtures to ska-db-oda $(PDM_RELEASE)"

# Check PDM_RELEASE: set, and a plain lowercase version without + (it ends up in sed, a commit
# message and a branch name, which the project's push rule limits to [-/a-z0-9.])
pdm-check-release:
	@if ! echo "$(PDM_RELEASE)" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+([.-][0-9a-z.]+)?$$'; then \
		echo "ERROR: set PDM_RELEASE to a ska-db-oda release, e.g. make pdm-update PDM_RELEASE=31.0.0" >&2; \
		exit 1; \
	fi

# Replace only the requirement (the non-comment line), keeping the comment header
pdm-pin: pdm-check-release
	sed -i -e '/^[^#[:space:]]/c\ska-db-oda==$(PDM_RELEASE)' $(PDM_REQUIREMENT)

# The schema's version must be exactly the release: anything else (e.g. a
# 31.0.0+<sha> build) means the pin didn't take or the schema is stale
pdm-check-version: pdm-check-release
	@grep -qF "PDM_VERSION = '$(PDM_RELEASE)';" $(PDM_VERSION_FILE) || { \
		echo "ERROR: $(PDM_VERSION_FILE) is not PDM $(PDM_RELEASE):" >&2; \
		grep PDM_VERSION $(PDM_VERSION_FILE) >&2; \
		exit 1; \
	}

.PHONY: models pdm-fixtures pdm-update pdm-check-release pdm-pin pdm-check-version

js-post-lint:
	$(JS_COMMAND_RUNNER) tsc -p tsconfig.json

js-do-audit:
	yarn npm audit --recursive
