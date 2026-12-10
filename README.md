# DE-CIST Visualizer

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

There is a `CONFIGURATION` heading there, which has all the configurable properties, such as the available retrofit presets, social features to visualize.

In addition, the interfaces and types in `models/retrofit.ts` can be extended to accommodate more output types or retrofit types for instance.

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
