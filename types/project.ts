export type AnyRow = Record<string, any>;

export type BoardItem = AnyRow & {
  instanceId: number;
  x: number;
  y: number;
  rotation: number;
};

export type SignalConnection = {
  id: string;
  from: number;
  to: number;
  fromJack?: string;
  toJack?: string;
  breakoutChannel?: "L" | "R";
};

export type Project = {
  id: number;
  name: string;
  zoom: number;
  stageX?: number;
  stageY?: number;
  boardPedals: BoardItem[];
  selectedBoards: BoardItem[];
  // Undefined follows the pedal order. An empty list is a manual path without cables.
  signalPath?: SignalConnection[];
};
