type UnscrambleParams = { text: string };

export const unscramble = ({ text }: UnscrambleParams) => {
  const bytes = Uint8Array.from(atob(text), (letter) => letter.charCodeAt(0));

  return Array.from(new TextDecoder().decode(bytes)).reverse().join("");
};
