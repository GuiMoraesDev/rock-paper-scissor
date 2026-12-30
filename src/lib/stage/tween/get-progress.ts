type GetProgressParams = { time: number; from: number; to: number };

export const getProgress = ({ time, from, to }: GetProgressParams) =>
  Math.max(0, Math.min(1, (time - from) / (to - from)));
