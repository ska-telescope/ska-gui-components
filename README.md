# SKA GUI Components

This library follows [Semantic Versioning](https://semver.org/).

This library contains standard GUI components, written in TypeScript.
Their usage is able to be viewed by use of Storybook.
They have been tested using Cypress.
SKAO Theme has been implemented.

## Adding library to your application

See /docs/src/usage.rst

### Controlled components

The React Hook Form controlled components are available from a separate entry point, so React Hook Form is only required when using them:

```tsx
import {
  ControlledSelect,
  ControlledTextField,
} from '@ska-telescope/ska-gui-components/controlled';
```

Install `react-hook-form` in applications that use this entry point and render the components inside a `FormProvider`. The standard package entry point does not export or require the controlled components.

## Updating the CI/CD processor

See /docs/src/usage.rst

```
```

## Adding a component to the library

Add the component in the normal way; using storybook should help with this.

## Regenerating the PDM types

The `oso/` components use TypeScript types generated from the ska-db-oda (PDM) pinned in
`scripts/pdm/pdm-requirement.txt`, in `src/oso/generated/pdm`, and test fixtures made from it.
After a ska-db-oda release, on a new branch:

```
make pdm-update PDM_RELEASE=31.0.0
```

This pins `ska-db-oda==31.0.0`, regenerates the types (`make models`) and the fixtures
(`make pdm-fixtures`), and fails if the generated `PDM_VERSION` isn't the release. It needs uv,
jq and docker (or podman, with `OCI_BUILDER=podman`). Then build and test as usual: a PDM change
can break the summary components, or need a major version bump.

Or let CI do it: in a `main` pipeline, play the manual job `pdm-update` and enter the
variable `PDM_RELEASE`. It runs `make pdm-update`, pushes the result to a `pdm-update-<release>`
branch, and opens an MR into `main`, which is never merged automatically. It needs the masked CI variable
`PDM_UPDATE_TOKEN`, a project access token with the `write_repository` scope.

## Releasing

1. `make bump-patch-release`, `make bump-minor-release` or `make bump-major-release`
2. Update `CHANGELOG.md`, commit, and merge to `main`
3. On `main`: `make git-create-tag`, then `make git-push-tag`

## Components available within this library

See /docs/src/functionality.rst