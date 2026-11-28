// Positions for the museum stop, in design px inside its 900-px-high section (x from the section's left edge).
// Shared by the markup (Museum.astro and friends) and the scroll driver (museum.ts).
//
//   train waits ─────── rides with you across the landscape ───────▶ through the doors ─▶ parks in the hall
//                                                       [ facade ]
//                                                            [ hall ......... book rides with you while it opens ....... ]

export const M = {
  H: 900,
  railY: 812, // top of the rails
  train: { home: 240, w: 760, h: 236, screenAt: 0.08 }, // rides with its left edge at 8% of the viewport
  facade: { x: 1900, w: 1000, door: { cx: 500, w: 330, top: 452 } },
  hall: { x: 2720 }, // starts behind the facade's back edge
  park: 2880, // where the train's left edge stops in the hall
  book: { home: 4100, pageW: 600, pageH: 620, top: 104 }, // home = left edge of the open spread
  bookRide: 3000, // horizontal scroll spent with the book held still on screen
} as const;

/** The section and hall widths: the hall runs until the book has ridden and left the screen. */
export const SECTION_W = M.book.home + M.bookRide + M.book.pageW * 2 + 500;
export const HALL_W = SECTION_W - M.hall.x;
export const TRAIN_RIDE = M.park - M.train.home;

/** Phases of the book ride, as fractions of bookRide. */
export const PHASE = {
  dust: [0.02, 0.2],
  cover: [0.2, 0.33],
  turns: [
    [0.45, 0.56],
    [0.64, 0.75],
    [0.83, 0.94],
  ],
} as const;
