// jsdom has no `screen.orientation`, which Quasar's platform detection reads when it is installed.
Object.defineProperty(window.screen, "orientation", {
  configurable: true,
  value: {
    type: "landscape-primary",
    angle: 0,
    addEventListener: () => {},
    removeEventListener: () => {}
  }
});
