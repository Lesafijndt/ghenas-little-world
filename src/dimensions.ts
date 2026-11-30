// One world unit is one metre. These are editable art estimates, not measurements
// of the photographed people, animals, or property.
export const dimensions = {
  bird: {
    modelScale: 0.16,
    footClearance: 0.0752,
    length: 0.32,
    standingHeight: 0.24,
    wingspan: 0.48,
  },
  human: { height: 1.67, neckline: 1.355, chinLevel: 1.44 },
  cat: { modelScale: 0.4, shoulder: 0.25, bodyLength: 0.45, tailLength: 0.28 },
  dog: { modelScale: 0.62, shoulder: 0.43 },
  hen: { modelScale: 0.36 },
  furniture: { benchSeat: 0.45, tableTop: 0.74, bowlDiameter: 0.24 },
  architecture: {
    doorHeight: 2.05,
    cottageYScale: 2.05 / 2.64,
    gateYScale: 0.78,
  },
} as const;
export const birdClearance = dimensions.bird.footClearance;
export const benchScale = dimensions.furniture.benchSeat / 0.99;
export const tableScale = dimensions.furniture.tableTop / 1.185;
export const bowlScale = dimensions.furniture.bowlDiameter / 3.26;
