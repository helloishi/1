// The camera's fixed numbers in one place, shared by the map factory and the pure camera modules without either
// importing the other (createMap.ts has side effects). Spec §6.1, §6.5; t:264, t:353, t:1539, t:1770, O-16.

export const MIN_ZOOM = 9; // t:1539
export const MAX_ZOOM = 18; // t:1539

/** Padding around London when the whole city is framed (t:1770). */
export const FRAME_PADDING_PX = 24;

/** The start view and Back/Forward open a landmark at this zoom (spec §6.5). */
export const LANDMARK_ZOOM = 15;

/** A selection keeps the current zoom within this range (O-16; t:353 gives z15–17). */
export const SELECTION_ZOOM = { min: 15, max: 17 } as const;

/** Room around a neighbourhood's landmarks, plus the drawer on the right (t:264; spec §6.5). */
export const DISTRICT_PADDING_PX = 48;

/**
 * Extra room at the end side of a neighbourhood's framing, ours: a landmark label is placed to the right of its
 * plaque first (style/landmarks.ts), and MapLibre does not keep labels inside the view, so a label at the edge would
 * be cut. About twelve characters of a 12 px label.
 */
export const DISTRICT_LABEL_ROOM_PX = 120;

/** A neighbourhood with a single landmark is framed no closer than this (spec §6.5). */
export const DISTRICT_MAX_ZOOM = 15;
