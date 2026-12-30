import { renderSound } from "./render-sound";
import { SOUND_EFFECTS, type SoundName } from "./sound-effects";

const MASTER_VOLUME = 0.3;
const LEAD_SECONDS = 0.01;

let master: GainNode | null = null;
let isMuted = false;

type SetSoundMutedParams = { muted: boolean };

export const setSoundMuted = ({ muted }: SetSoundMutedParams) => {
  isMuted = muted;
};

export const wakeAudio = () => {
  if (typeof AudioContext === "undefined") return;

  if (!master) {
    const context = new AudioContext();
    master = context.createGain();
    master.gain.value = MASTER_VOLUME;
    master.connect(context.destination);
  }
  const context = master.context as AudioContext;
  if (context.state !== "running") context.resume().catch(() => {});
};

type PlaySoundParams = { name: SoundName };

export const playSound = ({ name }: PlaySoundParams) => {
  if (isMuted || !master || document.hidden) return;

  renderSound({
    context: master.context,
    notes: SOUND_EFFECTS[name],
    output: master,
    startsAt: master.context.currentTime + LEAD_SECONDS,
  });
};
