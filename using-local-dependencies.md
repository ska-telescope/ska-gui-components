# Testing local changes in a consuming app

Use this guide to try unreleased changes to `@ska-telescope/ska-gui-components` in an app that depends on it, such as the ODT (`ska-oso-odt-ui`), before you publish a release.

The examples assume both repos are checked out side by side:

```
src/
├── ska-gui-components/   <- this repo
└── ska-oso-odt-ui/       <- the consuming app
```

Both repos use Yarn 4.

## 1) Build this library

From the root of this repo:

```bash
yarn install
yarn build
```

The consuming app uses the built files in `dist/`, not `src/`. Rebuild after every change.

## 2) Point the consuming app at your local copy

In the consuming app's `package.json`, replace the version of `@ska-telescope/ska-gui-components` with a `file:` path to this repo's root:

```diff
- "@ska-telescope/ska-gui-components": "^3.0.0",
+ "@ska-telescope/ska-gui-components": "file:../ska-gui-components",
```

Check that:

- the package name exactly matches the `name` in this repo's `package.json`. If it doesn't, Yarn adds a separate package and the app keeps using the published version.
- the path goes to this repo's root, which holds `package.json`. There is no `typescript/` subfolder.

## 3) Install and run the consuming app

From the consuming app's root:

```bash
yarn install
yarn dev
```

To confirm that the app is using your local copy, check the version in `node_modules/@ska-telescope/ska-gui-components/package.json`. It should match this repo.

## 4) Repeat for each change

```bash
# in ska-gui-components
yarn build

# in the consuming app
yarn install
```

Yarn copies `file:` folders again on each install, so `yarn install` picks up the new `dist/`. If the app still serves old code, remove the copy and reinstall:

```bash
rm -rf node_modules/@ska-telescope/ska-gui-components
yarn install
```

Restart `yarn dev` if Vite doesn't pick up the change.

## 5) Before you commit in the consuming app

The `file:` reference only works on your machine. Before you commit or push:

1. Put the dependency back to a published version, for example `"^3.0.0"` or the new version once it is released.
2. Run `yarn install` so `yarn.lock` no longer refers to the local path.
3. Check that neither `package.json` nor `yarn.lock` contains a `file:../ska-gui-components` reference.

---

## FAQ

### Will this give me two copies of React or MUI?

No. Yarn doesn't copy this repo's `node_modules` into the consuming app. React, MUI and the other peer dependencies come from the consuming app, so you won't see "invalid hook call" errors or a split MUI theme.

### Can I use `portal:` or `link:` so I don't have to reinstall?

You can, but these create a symlink. Node then finds this repo's own `node_modules`, which can load a second copy of React. `file:` takes an extra `yarn install` after each build but avoids that problem.
