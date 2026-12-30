import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderSound } from "./render-sound";

vi.mock("./render-sound", () => ({ renderSound: vi.fn() }));

class FakeAudioContext {
  state = "running";
  currentTime = 0;
  createGain = () => ({ gain: {}, connect: vi.fn(), context: this });
}

beforeEach(() => {
  vi.resetModules();
  vi.unstubAllGlobals();
  vi.mocked(renderSound).mockClear();
});

describe("playSound", () => {
  it("is silent before the first tap and while muted", async () => {
    vi.stubGlobal("AudioContext", FakeAudioContext);
    const { playSound, setSoundMuted, wakeAudio } = await import(
      "./play-sound"
    );

    playSound({ name: "tap" });
    expect(renderSound).not.toHaveBeenCalled();

    wakeAudio();
    playSound({ name: "tap" });
    expect(renderSound).toHaveBeenCalledOnce();

    setSoundMuted({ muted: true });
    playSound({ name: "tap" });
    expect(renderSound).toHaveBeenCalledOnce();
  });

  it("does nothing without AudioContext", async () => {
    const { playSound, wakeAudio } = await import("./play-sound");

    wakeAudio();
    playSound({ name: "tap" });
    expect(renderSound).not.toHaveBeenCalled();
  });
});
