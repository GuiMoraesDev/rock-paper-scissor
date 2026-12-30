import type { Move } from "@/@types/game.types";

const PHONE_WORLD_HEIGHT = 422;
const WIDE_WORLD = { centre: 440, ring: 375 };
const WIDE_SEAT_DISTANCE = 165;
const DESK_HEIGHT = 122;

export type StagePoint = { x: number; y: number };

export type StageLayout = {
  isWide: boolean;
  width: number;
  height: number;
  world: { home: StagePoint; match: StagePoint };
  cast: Record<"rock" | "paper" | "scissors" | "tick", StagePoint>;
  mySeat: StagePoint;
  rivalSeat: StagePoint;
  host: StagePoint;
  desk: StagePoint;
  hand: Record<Move, StagePoint>;
  slot: StagePoint;
  tick: StagePoint;
  fight: { origin: StagePoint; mine: StagePoint; rival: StagePoint };
};

type ArrangeHandParams = { desk: StagePoint };

const arrangeHand = ({ desk }: ArrangeHandParams): StageLayout["hand"] => ({
  rock: { x: desk.x + 37, y: desk.y + 70 },
  paper: { x: desk.x + 98, y: desk.y + 70 },
  scissors: { x: desk.x + 158, y: desk.y + 70 },
});

type ArrangeStageParams = Pick<StageLayout, "isWide" | "width" | "height">;

const arrangePhone = ({ height, ...size }: ArrangeStageParams): StageLayout => {
  const homeShift = height - PHONE_WORLD_HEIGHT;
  const matchShift = Math.max(0, homeShift);
  const desk = { x: 0, y: height - DESK_HEIGHT };

  return {
    ...size,
    height,
    world: { home: { x: 0, y: homeShift }, match: { x: 0, y: matchShift } },
    cast: {
      rock: { x: 46, y: 288 + homeShift },
      paper: { x: 97, y: 256 + homeShift },
      scissors: { x: 148, y: 288 + homeShift },
      tick: { x: 98, y: 316 + homeShift },
    },
    mySeat: { x: 60, y: 272 + matchShift },
    rivalSeat: { x: 97, y: 82 + matchShift },
    host: { x: 144, y: Math.min(312 + matchShift, height - 50) },
    desk,
    hand: arrangeHand({ desk }),
    slot: { x: 45, y: 250 + homeShift },
    tick: { x: 152, y: 292 + homeShift },
    fight: {
      origin: { x: 0, y: matchShift },
      mine: { x: 138, y: 244 },
      rival: { x: 58, y: 212 },
    },
  };
};

const arrangeWide = ({
  width,
  height,
  isWide,
}: ArrangeStageParams): StageLayout => {
  const centre = Math.floor(width / 2);
  const homeRing = height - 95;
  const matchRing = Math.round(34 + (height - 152) * 0.78);
  const worldX = centre - WIDE_WORLD.centre;
  const desk = { x: centre - 97, y: height - DESK_HEIGHT };
  const mySeat = { x: centre - WIDE_SEAT_DISTANCE, y: matchRing - 22 };

  return {
    isWide,
    width,
    height,
    world: {
      home: { x: worldX, y: homeRing - WIDE_WORLD.ring },
      match: { x: worldX, y: matchRing - WIDE_WORLD.ring },
    },
    cast: {
      rock: { x: centre - 74, y: homeRing + 6 },
      paper: { x: centre, y: homeRing - 26 },
      scissors: { x: centre + 74, y: homeRing + 6 },
      tick: { x: centre, y: homeRing + 27 },
    },
    mySeat,
    rivalSeat: { x: centre + WIDE_SEAT_DISTANCE, y: matchRing - 22 },
    host: { x: centre, y: matchRing - 6 },
    desk,
    hand: arrangeHand({ desk }),
    slot: mySeat,
    tick: { x: centre + 138, y: height - 8 },
    fight: {
      origin: { x: centre - 98, y: matchRing - 226 },
      mine: { x: 42, y: 232 },
      rival: { x: 154, y: 228 },
    },
  };
};

export const arrangeStage = (params: ArrangeStageParams): StageLayout =>
  params.isWide ? arrangeWide(params) : arrangePhone(params);
