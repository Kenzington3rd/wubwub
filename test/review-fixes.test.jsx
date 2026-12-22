// Regression pins for the 2026-12 full review. Each test was shown to fail on
// the pre-review code (or reproduces a bug the real-browser probe found) and
// passes on the fix. Grouped by the user story it extends.
import { describe, it, expect, vi } from "vitest";
import { useRef, useEffect } from "react";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import Deck from "../src/components/Deck.jsx";
import App from "../src/App.jsx";
import Knob from "../src/components/Knob.jsx";
import Slider from "../src/components/Slider.jsx";
import { MockAudioBuffer } from "./mocks/webAudioMock.js";
import { computeOverview } from "../src/components/WaveformCanvas.jsx";
import { deckFileInput } from "./helpers/deck.js";

function Harness({ id = "A", onMount, deckProps = {} }) {
  const audioCtxRef = useRef(null);
  const masterCompressorRef = useRef(null);
  const deckRef = useRef(null);
  const ensureMasterCtx = async () => {
    if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
    if (!masterCompressorRef.current) {
      masterCompressorRef.current = audioCtxRef.current.createDynamicsCompressor();
      masterCompressorRef.current.connect(audioCtxRef.current.destination);
    }
    return audioCtxRef.current;
  };
  useEffect(() => { onMount?.({ deckRef, audioCtxRef, masterCompressorRef }); }, []);
  return (
    <Deck
      {...deckProps}
      ref={deckRef}
      id={id}
      color="#00f5d4"
      audioCtxRef={audioCtxRef}
      masterCompressorRef={masterCompressorRef}
      ensureMasterCtx={ensureMasterCtx}
      crossfadeGain={1}
      focused={false}
      onFocus={() => {}}
      onSync={() => {}}
    />
  );
}

/** A deck with a 4 s DC buffer loaded (no beat — auto-detect keeps 128). */
async function loadedDeck(deckProps) {
  let api;
  render(<Harness onMount={(a) => { api = a; }} deckProps={deckProps} />);
  const sr = 11025;
  const buf = new MockAudioBuffer(1, sr * 4, sr);
  buf.getChannelData(0).fill(0.5);
  await act(async () => { await api.deckRef.current.loadBuffer(buf, "song.mp3"); });
  return api;
}

/** A 4-bar 120 BPM kick pattern the detector scores with high confidence. */
function kickBuffer(bpm = 120, bars = 8, sr = 44100) {
  const beat = (60 / bpm) * sr;
  const total = Math.round(bars * 4 * beat);
  const buf = new MockAudioBuffer(1, total, sr);
  const L = buf.getChannelData(0);
  const kickLen = Math.round(0.32 * sr);
  for (let b = 0; b < bars * 4; b++) {
    const start = Math.round(b * beat);
    let phase = 0;
    for (let i = 0; i < kickLen && start + i < total; i++) {
      const t = i / sr;
      const f = 50 + 110 * Math.exp(-t / 0.03);
      phase += (2 * Math.PI * f) / sr;
      L[start + i] += Math.sin(phase) * Math.exp(-t / 0.12) * 0.9;
    }
  }
  return buf;
}

// The tempo readout carries a title; the "×2" button sits right before it in
// text order, so a bare regex on the region text would read "2140".
const bpmText = () =>
  screen.getByTitle(/Playing tempo|No track loaded/).textContent.match(/([\d.]+) BPM/)?.[1];

describe("SYNC — US12 / US65 (review fix 2)", () => {
  it("@us US12: SYNC sets speed = source ÷ own tempo and does NOT compound on repeat presses", async () => {
    const api = await loadedDeck();
    // Own tempo is the 128 default; source is running at 140 effective.
    await act(async () => { api.deckRef.current.syncTo(140); });
    const speed = screen.getByRole("slider", { name: "Deck A speed" });
    const first = api.deckRef.current.getSpeed();
    expect(first).toBeCloseTo(140 / 128, 3);
    await act(async () => { api.deckRef.current.syncTo(140); });
    await act(async () => { api.deckRef.current.syncTo(140); });
    expect(api.deckRef.current.getSpeed()).toBeCloseTo(first, 6);
    expect(parseFloat(speed.value)).toBeCloseTo(first, 2);
    // The readout shows the PLAYING tempo (140), with the track tempo beside it.
    expect(bpmText()).toBe("140");
    expect(screen.getByRole("region", { name: /^Deck A/ }).textContent).toMatch(/\(128\)/);
  });

  it("@us US12: SYNC ignores a missing / non-finite source tempo", async () => {
    const api = await loadedDeck();
    await act(async () => { api.deckRef.current.syncTo(undefined); api.deckRef.current.syncTo(NaN); api.deckRef.current.syncTo(0); });
    expect(api.deckRef.current.getSpeed()).toBe(1);
  });

  it("@us US65: App SYNC with no other deck loaded is a no-op (never syncs to a phantom 128)", async () => {
    render(<App />);
    const file = new File([new Uint8Array([1, 2, 3])], "only.mp3", { type: "audio/mpeg" });
    await act(async () => { fireEvent.change(deckFileInput("A"), { target: { files: [file] } }); });
    await screen.findByRole("button", { name: /click to replace \(Deck A\)/i });
    // Make deck A's own tempo distinct so a phantom sync would move the speed.
    const dbl = screen.getByRole("button", { name: /Double BPM for deck A/i });
    await act(async () => { fireEvent.click(dbl); });
    const before = screen.getByRole("slider", { name: "Deck A speed" }).value;
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /Sync deck A/i })); });
    expect(screen.getByRole("slider", { name: "Deck A speed" }).value).toBe(before);
  });
});

describe("Tempo on load — US40 (review fixes 5 / 6)", () => {
  it("@us US40: a track analyses itself on load and the readout shows the detected tempo", async () => {
    let api;
    render(<Harness onMount={(a) => { api = a; }} />);
    await act(async () => { await api.deckRef.current.loadBuffer(kickBuffer(120), "kick.wav"); });
    await waitFor(() => expect(bpmText()).toBe("120"));
  });

  it("@us US40: silence / DC keeps the default tempo and says so instead of stamping a random BPM", async () => {
    await loadedDeck();
    await waitFor(() =>
      expect(screen.getByRole("region", { name: /^Deck A/ }).textContent).toMatch(/No clear beat found/)
    );
    expect(bpmText()).toBe("128");
  });

  it("@us US40: the previous track's tempo does not survive onto the next track", async () => {
    let api;
    render(<Harness onMount={(a) => { api = a; }} />);
    await act(async () => { await api.deckRef.current.loadBuffer(kickBuffer(120), "a.wav"); });
    await waitFor(() => expect(bpmText()).toBe("120"));
    const sr = 11025;
    const dc = new MockAudioBuffer(1, sr * 4, sr);
    dc.getChannelData(0).fill(0.5);
    await act(async () => { await api.deckRef.current.loadBuffer(dc, "b.wav"); });
    await waitFor(() => expect(bpmText()).toBe("128"));
  });

  it("@us US9: TAP starts a fresh sequence after a 2 s pause instead of averaging the gap in", async () => {
    render(<Harness />);
    const now = Date.now();
    const spy = vi.spyOn(Date, "now");
    // Three taps at 120 BPM, a 10 s pause, then three taps at 120 BPM again.
    [0, 500, 1000, 11000, 11500, 12000].forEach((o) => spy.mockReturnValueOnce(now + o));
    const tap = screen.getByRole("button", { name: /Tap BPM/i });
    for (let i = 0; i < 6; i++) await act(async () => fireEvent.click(tap));
    spy.mockRestore();
    expect(bpmText()).toBe("120");
  });
});

describe("Loop toggle after a wrap — US5 (review fix 4)", () => {
  it("@us US5: turning Loop off after the track has wrapped re-anchors the timeline instead of pinning at the end", async () => {
    const api = await loadedDeck();
    const ctx = api.audioCtxRef.current;
    await act(async () => { await api.deckRef.current.play(); });
    // Loop is on by default. Run 1.5 passes of the 4 s track.
    act(() => { ctx.advance(6); });
    const loopBtn = screen.getByRole("button", { name: "Loop deck A" });
    expect(loopBtn.getAttribute("aria-pressed")).toBe("true");
    await act(async () => { fireEvent.click(loopBtn); });
    // Pause stores the offset: the readout must sit ~2 s into the pass, not
    // at 0:04 (the end).
    await act(async () => { api.deckRef.current.pause(); });
    const seek = screen.getByRole("slider", { name: /Seek position in deck A/i });
    expect(Number(seek.getAttribute("aria-valuenow"))).toBe(2);
  });
});

describe("Bass drop keeps the user's filter — US24 (review fix 7)", () => {
  it("@us US24: a standard drop sweeps from and recovers to the FLT slider's cutoff, not 20 kHz", async () => {
    const api = await loadedDeck();
    const ctx = api.audioCtxRef.current;
    const flt = screen.getByRole("slider", { name: "Deck A filter frequency" });
    // Log slider: internal 0.5 ≈ 1095 Hz.
    await act(async () => { fireEvent.change(flt, { target: { value: "0.5" } }); });
    const cutoff = Number(flt.getAttribute("aria-valuenow"));
    expect(cutoff).toBeGreaterThan(1000);
    expect(cutoff).toBeLessThan(1200);
    const filter = ctx._nodes.find((n) => n.nodeType === "BiquadFilterNode" && n.type === "lowpass");
    const before = filter.frequency.scheduledValues.length;
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: /Trigger bass drop on deck A/i })); });
    const added = filter.frequency.scheduledValues.slice(before);
    const anchors = added.filter((e) => e.type === "setValue").map((e) => e.value);
    const rampEnds = added.filter((e) => e.type === "expRamp").map((e) => e.value);
    // Starts from the user's cutoff…
    expect(anchors[0]).toBeCloseTo(cutoff, 0);
    // …and the recovery ramp lands back on it, never on 20000.
    expect(rampEnds[rampEnds.length - 1]).toBeCloseTo(cutoff, 0);
    expect(rampEnds).not.toContain(20000);
  });

  it("@us US24: BASS DROP stays enabled (aria-disabled) while active so focus never drops to <body>", async () => {
    await loadedDeck();
    const btn = screen.getByRole("button", { name: /Trigger bass drop on deck A/i });
    btn.focus();
    await act(async () => { fireEvent.click(btn); });
    expect(btn).not.toBeDisabled();
    expect(btn.getAttribute("aria-disabled")).toBe("true");
    expect(document.activeElement).toBe(btn);
  });
});

describe("Knob and slider ergonomics — US4 / US8 (review fixes 8 / 13)", () => {
  it("@us US8: arrow keys on a knob are consumed (stopPropagation) so the global crossfader shortcut cannot fire", () => {
    const onChange = vi.fn();
    const windowSpy = vi.fn();
    window.addEventListener("keydown", windowSpy);
    render(<Knob value={0} onChange={onChange} min={-12} max={12} label="LOW" ariaLabel="LOW EQ on deck A" />);
    const knob = screen.getByRole("slider");
    fireEvent.keyDown(knob, { key: "ArrowRight" });
    fireEvent.keyDown(knob, { key: "ArrowUp" });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(windowSpy).not.toHaveBeenCalled();
    // Unhandled keys still bubble.
    fireEvent.keyDown(knob, { key: "s" });
    expect(windowSpy).toHaveBeenCalledTimes(1);
    window.removeEventListener("keydown", windowSpy);
  });

  it("@us US8: double-click resets a knob to its resetValue", () => {
    const onChange = vi.fn();
    render(<Knob value={7.5} onChange={onChange} min={-12} max={12} label="LOW" ariaLabel="LOW EQ on deck A" resetValue={0} />);
    fireEvent.doubleClick(screen.getByRole("slider"));
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it("@us US4: a log slider maps its 0–1 travel exponentially and announces the real value", () => {
    const onChange = vi.fn();
    render(<Slider value={1095} onChange={onChange} min={60} max={20000} log ariaLabel="FLT" valueText="1.1k" resetValue={20000} />);
    const input = screen.getByRole("slider");
    expect(input.min).toBe("0");
    expect(input.max).toBe("1");
    expect(input.getAttribute("aria-valuemin")).toBe("60");
    expect(input.getAttribute("aria-valuemax")).toBe("20000");
    expect(input.getAttribute("aria-valuenow")).toBe("1095");
    expect(input.getAttribute("aria-valuetext")).toBe("1.1k");
    // Internal value sits at the log position of 1095 Hz ≈ 0.5.
    expect(parseFloat(input.value)).toBeCloseTo(0.5, 2);
    fireEvent.change(input, { target: { value: "0.25" } });
    expect(onChange.mock.calls[0][0]).toBeCloseTo(60 * Math.pow(20000 / 60, 0.25), 3);
    fireEvent.doubleClick(input);
    expect(onChange).toHaveBeenLastCalledWith(20000);
  });

  it("@us US7: the vertical crossfader runs min-at-top (direction ltr) so A really is at the A label", () => {
    render(<Slider value={0} onChange={() => {}} vertical ariaLabel="Crossfade A to B" />);
    const input = screen.getByRole("slider");
    expect(input.style.writingMode).toBe("vertical-lr");
    expect(input.style.direction).toBe("ltr");
    // The deprecated slider-vertical appearance (console warning) is gone.
    expect(input.style.WebkitAppearance || input.style.webkitAppearance || "").not.toBe("slider-vertical");
  });

  it("@us US4: the EQ knobs read in dB and reset to flat on double-click", async () => {
    const api = await loadedDeck();
    const low = screen.getByRole("slider", { name: "LOW EQ on deck A" });
    fireEvent.keyDown(low, { key: "ArrowUp" });
    await waitFor(() => expect(low.getAttribute("aria-valuetext")).toMatch(/^\+[\d.]+ dB$/));
    fireEvent.doubleClick(low);
    await waitFor(() => expect(low.getAttribute("aria-valuetext")).toBe("0.0 dB"));
    void api;
  });
});

describe("Waveform overview — US6 (review product gap)", () => {
  it("@us US6: computeOverview returns a min/max envelope that reflects the track's shape and is cached per buffer", () => {
    const sr = 4096;
    const buf = new MockAudioBuffer(2, sr * 2, sr); // 8 samples per column
    const L = buf.getChannelData(0);
    // Loud first half, silent second half.
    for (let i = 0; i < sr; i++) L[i] = i % 2 ? 0.8 : -0.8;
    const ov = computeOverview(buf);
    expect(ov.mins.length).toBe(ov.maxs.length);
    const half = ov.maxs.length / 2;
    expect(ov.maxs[Math.floor(half / 2)]).toBeCloseTo(0.8, 5);
    expect(ov.mins[Math.floor(half / 2)]).toBeCloseTo(-0.8, 5);
    expect(ov.maxs[Math.floor(half + half / 2)]).toBe(0);
    expect(computeOverview(buf)).toBe(ov); // cached
    expect(computeOverview(null)).toBeNull();
  });
});

describe("Keyboard shortcuts after touching a control — US26 / US43 (review fixes 9 / 10)", () => {
  it("@us US43: Space still toggles play after the mouse has focused a range slider", async () => {
    render(<App />);
    const file = new File([new Uint8Array([1, 2, 3])], "t.mp3", { type: "audio/mpeg" });
    await act(async () => { fireEvent.change(deckFileInput("A"), { target: { files: [file] } }); });
    await screen.findByRole("button", { name: /click to replace \(Deck A\)/i });
    const deckA = screen.getByRole("region", { name: /^Deck A/ });
    await act(async () => { fireEvent.pointerDown(deckA); }); // focus the deck
    const vol = screen.getByRole("slider", { name: "Deck A volume" });
    await act(async () => { fireEvent.pointerDown(vol); vol.focus(); });
    await act(async () => { fireEvent.keyDown(vol, { key: " " }); });
    expect(screen.getByRole("button", { name: "Play deck A" }).getAttribute("aria-pressed")).toBe("true");
    // Arrow keys on the pointer-focused slider stay with the slider (no crossfade move).
    const xf = screen.getByRole("slider", { name: "Crossfade A to B" });
    const before = xf.value;
    await act(async () => { fireEvent.keyDown(vol, { key: "ArrowRight" }); });
    expect(xf.value).toBe(before);
  });

  it("@us US43: Space on a Tab-focused button activates that button, not play", async () => {
    render(<App />);
    const file = new File([new Uint8Array([1, 2, 3])], "t.mp3", { type: "audio/mpeg" });
    await act(async () => { fireEvent.change(deckFileInput("A"), { target: { files: [file] } }); });
    await screen.findByRole("button", { name: /click to replace \(Deck A\)/i });
    const kill = screen.getByRole("button", { name: "Kill low EQ on deck A" });
    // Tab announces keyboard modality; focusing kill via focusCapture also focuses the deck.
    await act(async () => { fireEvent.keyDown(window, { key: "Tab" }); kill.focus(); });
    await act(async () => { fireEvent.keyDown(kill, { key: " " }); });
    // The global handler left the key alone (no play toggle)…
    expect(screen.getByRole("button", { name: "Play deck A" }).getAttribute("aria-pressed")).toBe("false");
  });

  it("@us US26: browser chords (Ctrl/Cmd+C) are never treated as the cue shortcut", async () => {
    render(<App />);
    const file = new File([new Uint8Array([1, 2, 3])], "t.mp3", { type: "audio/mpeg" });
    await act(async () => { fireEvent.change(deckFileInput("A"), { target: { files: [file] } }); });
    await screen.findByRole("button", { name: /click to replace \(Deck A\)/i });
    const deckA = screen.getByRole("region", { name: /^Deck A/ });
    await act(async () => { fireEvent.pointerDown(deckA); });
    await act(async () => { fireEvent.keyDown(window, { key: "c", ctrlKey: true }); });
    await act(async () => { fireEvent.keyDown(window, { key: "c", metaKey: true }); });
    expect(screen.queryByRole("button", { name: /Jump to cue 1/i })).toBeNull();
    await act(async () => { fireEvent.keyDown(window, { key: "c" }); });
    expect(screen.getByRole("button", { name: /Jump to cue 1/i })).toBeInTheDocument();
  });

  it("@us US27: Tab-focusing a control inside a deck focuses that deck for the shortcuts", async () => {
    render(<App />);
    const file = new File([new Uint8Array([1, 2, 3])], "t.mp3", { type: "audio/mpeg" });
    await act(async () => { fireEvent.change(deckFileInput("B"), { target: { files: [file] } }); });
    await screen.findByRole("button", { name: /click to replace \(Deck B\)/i });
    const btn = screen.getByRole("button", { name: "Kill mid EQ on deck B" });
    await act(async () => { btn.focus(); });
    expect(screen.getByRole("region", { name: /^Deck B \(focused\)/ })).toBeInTheDocument();
  });
});
