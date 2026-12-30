type GetNoiseParams = { seed: number };

export const getNoise = ({ seed }: GetNoiseParams) => {
  const value = Math.sin(seed * 127.1) * 43758.5;

  return value - Math.floor(value);
};
