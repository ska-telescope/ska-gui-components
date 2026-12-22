#!/bin/bash
# Commits the regenerated PDM pin, types and fixtures to a new branch pdm-update-<PDM_RELEASE>
# and pushes it with push options that open an MR into the branch the pipeline ran on.
# The MR is never merged here: its own pipeline is the gate.
#
# Run by the pdm-update CI job, after `make pdm-update`. Environment:
#   PDM_RELEASE       the ska-db-oda release (checked by `make pdm-check-version` first)
#   PDM_UPDATE_TOKEN  masked CI variable: a project access token with write_repository
#   CI_*, GITLAB_USER_*  set by GitLab

set -euo pipefail

: "${PDM_RELEASE:?set PDM_RELEASE to the ska-db-oda release}"
: "${PDM_UPDATE_TOKEN:?set the masked CI variable PDM_UPDATE_TOKEN: a project access token with write_repository}"
: "${CI_COMMIT_BRANCH:?run from a branch pipeline (Build > Pipelines > Run pipeline)}"

# pdm-update-: the project push rule wants 4+ characters before the version
BRANCH="pdm-update-${PDM_RELEASE}"
TARGET="$CI_COMMIT_BRANCH"
MESSAGE="Update PDM types to ska-db-oda ${PDM_RELEASE}"
# Only what `make pdm-update` writes; anything else in the job's checkout stays out
PATHS=(scripts/pdm/pdm-requirement.txt src/oso/generated/pdm src/oso/sbd/fixtures src/oso/eb/fixtures src/oso/sbi/fixtures)

if [[ "$TARGET" == "$BRANCH" ]]; then
  echo "ERROR: already on $BRANCH; run the pipeline on the branch the MR should target" >&2
  exit 1
fi

git config user.name "$GITLAB_USER_NAME"
git config user.email "$GITLAB_USER_EMAIL"
git checkout -B "$BRANCH"
git add -A -- "${PATHS[@]}"

if git diff --cached --quiet; then
  echo "Nothing to update: $TARGET already has the ska-db-oda $PDM_RELEASE types and fixtures"
  exit 0
fi
git diff --cached --stat
git commit --quiet -m "$MESSAGE"

# No --force: if pdm-update-<release> already exists the push is rejected, rather than replacing it.
# The token is a masked variable, so it's hidden if git prints the URL.
git push "https://pdm-update:${PDM_UPDATE_TOKEN}@${CI_SERVER_HOST}/${CI_PROJECT_PATH}.git" \
  "HEAD:refs/heads/${BRANCH}" \
  -o merge_request.create \
  -o "merge_request.target=${TARGET}" \
  -o "merge_request.title=${MESSAGE}" \
  -o merge_request.remove_source_branch

echo "Pushed $BRANCH; its MR into $TARGET is at ${CI_PROJECT_URL}/-/merge_requests?scope=all&state=opened&source_branch=${BRANCH}"
