// Layout of the glasses display (576×288).
//  ┌ top: stop name ................ ● live 14:32 ┐
//  │ picture: LEAVE IN 4 min │ list of departures │
//  │ leave: line, walk       │                    │
//  └ bottom: keys / alert ................ 1/3    ┘

export const TOP = { id: 1, name: 'barra', x: 0, y: 0, width: 576, height: 36, padding: 4 };
export const LIST = { id: 2, name: 'partenze', x: 176, y: 38, width: 400, height: 212, padding: 4 };
export const LEAVE = { id: 3, name: 'esci', x: 0, y: 178, width: 176, height: 72, padding: 4 };
export const BOTTOM = { id: 4, name: 'comandi', x: 0, y: 252, width: 576, height: 36, padding: 4 };
/** Image container (max 288×144, 4-bit grey). */
export const PICTURE = { id: 5, name: 'disegno', x: 4, y: 40, width: 168, height: 136 };

const inner = (b: { width: number; padding: number }) => b.width - 2 * b.padding - 4;
export const TOP_PX = inner(TOP);
export const LIST_PX = inner(LIST);
export const LEAVE_PX = inner(LEAVE);
export const BOTTOM_PX = inner(BOTTOM);
export const LIST_ROWS = 6;
export const LEAVE_ROWS = 2;

export interface View {
  top: string;
  list: string;
  leave: string;
  bottom: string;
  picture: string;
}
