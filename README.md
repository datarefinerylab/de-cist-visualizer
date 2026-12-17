# DE-CIST Visualizer

[![CI](https://github.com/datarefinerylab/de-cist-visualizer/actions/workflows/ci.yml/badge.svg)](https://github.com/datarefinerylab/de-cist-visualizer/actions/workflows/ci.yml)

A [Quasar](https://quasar.dev/) project.

## Quick Start

1. Install [Node.js](https://nodejs.org/en)
2. Install `yarn` using `npm install --global yarn@1`
3. Run `yarn` from the repository root
4. Install Quasar's CLI globally using: `npm i -g @quasar/cli@latest`
5. Run `quasar dev` from the repository root to start the application in development mode.
6. You can access the app at: http://localhost:9000/

The application will hot-reload on changes. In order for it to be fully functional, you also need to have the backend running, have a look at the `DE-CIST backend` repository for that. The backend is expected to be hosted at `localhost:8000`.

## Project Structure and Data

The project is a standard Quasar/Vue3 project, which follows the directory structure [here](https://quasar.dev/quasar-cli-vite/directory-structure/). The interface/type definitions are located in `models/...`.

The social data and the neighbourhood boundaries are located in the `public` folder, the rest (e.g. building features) is provided via the backend. Note that all GeoJSON data needs to be in the proper CRS for maplibre to correctly display it. The json files that are suffixed with `wgs84` are converted. The backend contains a small conversion utility for this.

## Customization

Configuring the app is done through the code, in `pages/IndexPage.vue`.

There is a `CONFIGURATION` heading there, which has all the configurable properties, such as the social features to visualize. The available retrofit presets and their costs are in `models/retrofitOptions.ts` and `utils/cost.ts`.

In addition, the interfaces and types in `models/retrofit.ts` can be extended to accommodate more output types or retrofit types for instance.

## Tests

```bash
yarn lint:check   # formatting (oxfmt) and linting (oxlint)
yarn typecheck    # vue-tsc
yarn test         # unit and component tests (Vitest), no backend needed
yarn test:e2e     # end-to-end smoke test (Playwright), no backend needed
```

The unit tests live next to the code they test (`*.test.ts`). The end-to-end test is in `e2e/`: it builds the app, serves it on port 9111 and mocks the backend and the map tiles with Playwright request routing, so it does not need the backend, EnergyPlus or an internet connection. The first time, install the browser with `yarn playwright install chromium`.

All of the above (plus `yarn build`) run in GitHub Actions on every pull request and on every push to `master`, see `.github/workflows/ci.yml`. To block merging on failures, make the `Lint, typecheck, test and build` and `End-to-end smoke test` checks required in the branch protection of `master`.

## Deployment

To build the SPA, run the following command from the root folder:

```bash
quasar build
```

The SPA will be located in `./dist/spa`.

You can serve it using Quasar's built-in webserver by running the following commands:

```bash
cd dist/spa
quasar serve -p 80
```

Upon which it becomes accessible on `localhost`, or you can use any other webserver of your choice to serve it, e.g. nginx.
