import type { SoundNote } from "./sound-effects";

const ATTACK_SECONDS = 0.004;
const RELEASE_SECONDS = 0.01;
const SILENCE = 0.001;

let noiseBuffer: AudioBuffer | null = null;

type AudioContextParams = { context: BaseAudioContext };

const createNoiseBuffer = ({ context }: AudioContextParams) => {
  const buffer = context.createBuffer(1, 44100, 44100);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    samples[index] = Math.random() * 2 - 1;
  }
  return buffer;
};

type CreateSourceParams = AudioContextParams & {
  wave: SoundNote[0];
  output: AudioNode;
};

const createSource = ({ context, wave, output }: CreateSourceParams) => {
  if (wave !== "noise") {
    const source = context.createOscillator();
    source.type = wave;
    source.connect(output);
    return { source, pitch: source.frequency };
  }

  noiseBuffer ??= createNoiseBuffer({ context });
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = 0.8;
  source.connect(band).connect(output);
  return { source, pitch: band.frequency };
};

type RenderSoundParams = AudioContextParams & {
  notes: SoundNote[];
  output: AudioNode;
  startsAt: number;
};

export const renderSound = ({
  context,
  notes,
  output,
  startsAt,
}: RenderSoundParams) => {
  for (const [wave, startPitch, endPitch, delay, length, volume] of notes) {
    const begin = startsAt + delay;
    const end = begin + length;
    const gain = context.createGain();
    const { source, pitch } = createSource({ context, wave, output: gain });

    pitch.setValueAtTime(startPitch, begin);
    pitch.exponentialRampToValueAtTime(endPitch, end);
    gain.gain.setValueAtTime(0, begin);
    gain.gain.linearRampToValueAtTime(volume, begin + ATTACK_SECONDS);
    gain.gain.setValueAtTime(volume, begin + length * 0.4);
    gain.gain.exponentialRampToValueAtTime(SILENCE, end);
    gain.connect(output);
    source.start(begin);
    source.stop(end + RELEASE_SECONDS);
  }
};
