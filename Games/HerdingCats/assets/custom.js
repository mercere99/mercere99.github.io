// Artist's settings. Paths start in the game folder. Reload index.html after saving.
// Keep the originals here if you want to return to them later.
const artwork = {
  cat: "assets/Cat Pixel Art.png",
  sheet: "assets/Sprite Sheet.png",
  music: "assets/Background Music.mp3",
  sounds: {
    meow: "assets/sfx-meow.mp3",
    victory: "assets/sfx-victory.mp3",
    box: "assets/sounds/box.mp3",
    click: "assets/sounds/click.mp3",
    purr: "assets/sounds/purr.mp3",
  },

  // Optional. One image or a list of frames per pose. These take priority over
  // the original cat, recoloring, and generated movement. See README.md.
  cats: {
    mochi: {
      // idle: "assets/mochi-resting.png",
      // run: ["assets/mochi-run-1.png", "assets/mochi-run-2.png"],
    },
    pepper: {},
    marmalade: {},
    pip: {},
    biscuit: {},
    socks: {},
    maple: {},
  },

  // Optional. Override individual tiles without editing the sprite sheet.
  tiles: {
    // floor: "assets/new-floor.png",
    // box: "assets/new-box.png",
    // mouse: "assets/new-mouse.png",
  },
};
