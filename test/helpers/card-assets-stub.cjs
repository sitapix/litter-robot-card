/**
 * Swaps `src/cards/robot/assets.ts` for stand-in tables before ts-node can
 * compile it, so `import.meta.url` never runs under tsconfig.test.json
 * (module: commonjs). Only the URLs are stood in for: which picture a robot
 * gets is `artwork.ts`, which the tests run for real against these tables.
 */
const Module = require('node:module');

const COLORS = ['white', 'black'];
const table = (keys, name) =>
  Object.fromEntries(
    keys.flatMap((key) =>
      COLORS.map((color) => [`${key}-${color}`, name(key, color)]),
    ),
  );
const ramp = (family, viewBox) => ({
  white: `ramp:${family}|white`,
  black: `ramp:${family}|black`,
  viewBox,
});

const ASSETS = {
  ROBOT_IMAGES: table(
    ['lr3', 'lr4', 'lr5', 'lr5-pro', 'lre'],
    (model, color) => `img:${model}|${color}`,
  ),
  // the models whose LitterHopper has been drawn
  FITTED_IMAGES: table(
    ['lr4', 'lr5', 'lr5-pro'],
    (model, color) => `img:${model}|${color}|hopper`,
  ),
  RAMP_ART: {
    lr4: ramp('lr4', [-8, -108, 832, 1040]),
    lr5: ramp('lr5', [-4, -45, 720, 900]),
  },
  GLOBE_CLIPS: { 'lr5-white': 'clip:white', 'lr5-black': 'clip:black' },
  GLOBE_OPENING: 'mask',
};

const _load = Module._load.bind(Module);
Module._load = function (request, parent, isMain) {
  if (parent?.filename?.includes('cards/robot') && request === './assets') {
    return ASSETS;
  }
  return _load(request, parent, isMain);
};
