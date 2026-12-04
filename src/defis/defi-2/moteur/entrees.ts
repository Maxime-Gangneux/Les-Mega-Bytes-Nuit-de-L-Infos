/** Entrées abstraites : le moteur ne connaît ni clavier ni souris. */
export interface Entrees {
  dx: number;
  dy: number;
  /** Angle visé à la souris ; null = viser dans la direction du déplacement. */
  visee: number | null;
  tirer: boolean;
  accessoire: boolean;
  konami: boolean;
}

export function entreesVides(): Entrees {
  return { dx: 0, dy: 0, visee: null, tirer: false, accessoire: false, konami: false };
}

export const CODE_KONAMI = [
  "arrowup", "arrowup", "arrowdown", "arrowdown",
  "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a",
];
