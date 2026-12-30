type MixNumbersParams = { from: number; to: number; progress: number };

export const mixNumbers = ({ from, to, progress }: MixNumbersParams) =>
  from + (to - from) * progress;
