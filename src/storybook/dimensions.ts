export const storySizes = {
  human: 420,
  birdGround: 63,
  birdFlight: 76.5,
  birdHand: 60,
  cat: 92,
  loaf: 70,
  dog: 130,
  hen: 90,
  rooster: 105,
  background: 63,
  hedgehog: 50,
};
export const affectionAnchors = {
  hand: {
    x: (0.83 - 0.43) * ((storySizes.human * 2) / 3),
    y: -(0.975 - 0.32) * storySizes.human,
  },
  kiss: {
    x: 0.19 * (storySizes.birdHand * 1.5),
    y: -(0.975 - 0.105) * storySizes.human + 0.68 * storySizes.birdHand,
  },
};
