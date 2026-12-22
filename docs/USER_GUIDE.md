# WAVECRAFT — User Guide

How to use the app. WAVECRAFT runs in your browser; nothing you load or record
ever leaves your device.

## Getting started

1. Open the app (`npm run dev`, then the printed URL — usually
   http://localhost:5173 — or your hosted build).
2. On **Deck A**, click "Drop audio here or click to load" and pick a track, or
   drag an audio file straight onto the deck. Supported: MP3, WAV, OGG, FLAC,
   M4A, AAC.
   To switch tracks, either click the loaded filename to replace it, or press
   **EJECT** next to it to clear the deck back to empty. After EJECT, keyboard
   focus moves to that deck's load button so you can Tab on from where you
   were. Dropping a file anywhere other than a deck, the crate or a pad does
   nothing (the cursor shows no-drop).
3. Press **Play**. Do the same on **Deck B** with a second track.
4. Drag the **crossfader** between the decks to blend them.

## The deck

| Control | What it does |
|---|---|
| Play / Pause / Stop | Transport. Stop resets to the start. |
| Loop | When lit, the track repeats. The waveform border goes dashed. |
| Waveform | The track's overview (bright behind the playhead, dim ahead) with the live scope on top. **Click anywhere on it to jump** to that point. Or focus it with `Tab` and seek with the keyboard (see Keyboard shortcuts). |
| VOL / SPD / FLT | Volume, playback speed (0.5×–2.0×), low-pass filter sweep. FLT is logarithmic — the first half of the slider covers 20 Hz–630 Hz, so the musical range is easy to hit. **Double-click any slider to reset it** (SPD → 1.0×, FLT → open). |
| LOW / MID / HIGH | 3-band EQ knobs — drag up/down, or focus and use ↑/↓ (PageUp/PageDown for big steps). ±12 dB, read out in dB. **Double-click a knob to reset** it to 0. |
| KILL (under each EQ knob) | One-tap band kill — silences that band without moving the knob; tap again to restore the exact knob value. The bass-swap button. |
| Tempo readout | Shows the **effective** tempo (detected BPM × speed), with the track's own BPM in brackets while the speed is off 1.0×. Dim until a tempo has been measured. |
| TAP | Tap in time with the music 4+ times to set BPM by ear. Pause for 2 seconds and the next tap starts a fresh count. |
| AUTO | Re-runs BPM **and** key detection. Both already run automatically when a track loads; if the detector can't find a clear beat (ambient, spoken word, a pad), the deck keeps the default 128 and says so — TAP to set it by ear. |
| ÷2 / ×2 | Halve or double the BPM — fixes half-time / double-time detection. |
| SYNC | One-tap tempo match — sets this deck's speed so its effective BPM lands on the other playing deck's. Pressing it again changes nothing (it does not keep compounding); it does nothing if no other deck has a track. |
| NUDGE − / NUDGE + | **Hold** to momentarily bend the pitch ±4% — slide a track into phase by ear. Releasing returns to your set speed; the speed slider is untouched. |
| Camelot badge | After AUTO, shows the detected key as a Camelot code (e.g. 8B). |
| mix → … | Next to the badge: the three harmonically compatible keys to mix into (relative key, +1, −1). |

## Cue points

- Click **+ CUE** to drop a cue at the current position (up to 8). Cues appear as
  numbered, colored markers on the waveform.
- Click a cue chip — or press number keys `1`–`8` — to jump to it.
- Click the **×** on a chip to delete it.
- Cues are session-only: they reset when you load a new file or reload the page.

## Isolate — filter a track down to a component

The **ISOLATE** row on each deck solos one part of the loaded track:

- **BASS** — just the low end (steep filter at 180 Hz).
- **VOCAL** — the centre channel, band-passed to the vocal range. Works
  because vocals are almost always mixed dead-centre.
- **INSTR** — the opposite: cancels the centre channel (the classic karaoke
  trick), leaving the instrumental sides.
- **PERC** — best-effort percussive solo (sides plus a treble tilt).

One mode at a time; tap the active one again to switch it off. **Honest
limits:** this is EQ and phase math, not AI stem separation — some bleed is
normal, and results depend on how the original track was mixed. It's built
for *scraping*: isolate the part you want, listen through, and grab the
moments worth keeping.

## Bites — keep the good parts

The **BITE** row under each deck's cue panel pulls a slice out of the loaded
track:

1. Play or seek to the start of the moment you want and hit **SET IN**; seek
   to the end and hit **SET OUT**. The region lights up on the waveform.
2. **▶ LOOP** previews the region on repeat — through the deck's EQ, effects,
   and any active ISOLATE mode, so what you hear is what you'll get.
3. Keep it: **→ PAD** puts it on a sample pad (pick the pad number), **→
   CRATE** shelves it for quick-loading to a deck, **WAV** downloads it to
   your disk as a clean 16-bit WAV file.

Combine with ISOLATE for component scraping: isolate VOCAL, mark the phrase,
and the extracted bite is the isolated vocal — not the full mix. Edges get a
tiny fade so bites never click. The region clears when you load a new track.

## Effects rack

Each deck has Reverb, Delay, and Distortion. Click an effect's title to toggle it
on. Knobs:
- **Reverb** — MIX, SIZE (room length).
- **Delay** — MIX, TIME, FB (feedback; capped at 90% so it can't run away).
- **Distortion** — MIX, DRIVE. DRIVE keeps the level roughly constant on loud material (quiet passages get a little louder as DRIVE rises), so raising MIX or DRIVE adds colour rather than turning the deck down.

## Bass drop

Pick a preset (Standard / Heavy / Wobble) from the dropdown, then hit **BASS
DROP**. It runs an automated filter sweep + EQ kick. Wobble adds an LFO wobble
on the filter after the drop, then glides the filter back to wherever your FLT
knob is.

## Three decks

WAVECRAFT has three full decks — A (cyan), B (purple), and C (green by
default). All three have the identical feature set: transport, EQ, effects,
cues, bass drop, NUDGE, BPM/key detection. On wide screens they sit in one
row (C wraps below at mid widths; on mobile everything stacks).

With three decks, **SYNC** targets the *dominant playing* deck — the other
deck that's currently audible loudest through the crossfader. If nothing else
is playing, it falls back to any deck with a track loaded. The **Looper**
measures its bar lengths from that same deck's effective tempo.

## Keylock (experimental)

The **MODE** row on each deck picks how the speed slider works:

- **VARI** (default) — classic varispeed: pitch rises and falls with speed.
  This is the polished, battle-tested mode.
- **KEYLOCK** — the speed slider changes *tempo only*; the track keeps its
  original pitch. Perfect for running a vocal at 128 BPM without the
  chipmunk effect. It's waveform-aligned time-stretching done live in your
  browser — marked *experimental* because texture quality depends on the
  material: if it smears, flip back to VARI any time (switching is seamless,
  even mid-play). NUDGE in keylock bends tempo, not pitch — which is what
  you want for beatmatching. LOOP and ROLL work in keylock too, and keep the
  track's pitch. Quality is best near 1.0x and depends on the material.
  Content below about 40 Hz (some 808 tails) still shifts with tempo; everything
  above holds pitch.

## Roll

The **ROLL** row (¼ ½ 1 2) is a hold-to-play stutter: while held, the last
N beats repeat; the moment you let go, the track resumes exactly where it
would have been if you'd never rolled — the timeline keeps running
underneath. Classic EDM build tool: ¼-beat rolls tighten into a snare rush,
release on the drop. Rolls need the deck to be playing, and the loop starts
from wherever you press (it doesn't snap to the bar grid). In KEYLOCK the roll
keeps the track's original pitch, whatever the speed slider says.

Pause, stop, seeks, cue jumps and rolls all take a ~4 ms fade at the edge, so
they land without a click but still feel instant.

## Pump

Next to BASS DROP, the **PUMP** button ducks the deck's level on every beat —
the classic sidechain "breathing" EDM feel — with the **DEPTH** knob setting
how hard it ducks (each duck starts with a few-ms slope, so it pumps without
clicking). The rate follows the deck's effective BPM (detected BPM ×
speed), so it keeps time after SYNC or a speed change. The pulse is
free-running (it doesn't lock to the track's bar grid — same as the beat
indicator), so engage it on a downbeat for the tightest feel.

## Crossfader & assign

The crossfader is still a two-ended control — **A at the top, B at the bottom**
on desktop; A left, B right on a phone, where it stays pinned to the bottom of
the screen while you scroll the decks. Double-click it to snap back to centre.
Each deck header carries a small 3-position **assign** switch — `A · — · B` — that decides how that deck
relates to it:

- **A** — the deck follows the crossfader's A side (fades out as you push right).
- **B** — the deck follows the B side (fades in as you push right).
- **—** (THRU) — the deck ignores the crossfader completely and plays at its
  volume fader. Perfect for an acapella or texture riding on Deck C while you
  blend beats between A and B.

Defaults are A→A, B→B, C→THRU, which behaves exactly like the classic
two-deck setup until you touch the switches. Assigns are saved by Settings
Export.

The dropdown under the fader picks the curve:
- **Equal Power** (default) — constant loudness through the blend.
- **Linear** — even amplitude; good for stems of the same track.
- **Constant 3 dB** — brighter, present.

## Looper

Four slots. Pick a bar count (4 / 8 / 16); **Capture** grabs a fixed-length
window of whatever is playing, sized from bars × the playing deck's effective
BPM (the loudest deck through the crossfader) at the moment you press it. Because it's a BPM snapshot, the captured loop won't be exactly N bars if
the tempo drifts afterward. Click **Capture**, then **Play** to loop it. While
a capture is running that slot's button shows "…" and ignores further presses;
the rest of the looper stays usable. The volume slider sets the loop's level.
Loops are captured before the master limiter, so they are not limited twice.
Starting and stopping a slot fades in and out over a few milliseconds, so there
is no click. Stop and play leave the volume slider's setting unchanged.

## Sample pad

Eight pads. Drag an audio file onto a pad (it lights up as you hover) or click
**+ Load**. Trigger pads by clicking, or with the keys `Q W E R` (top row) and
`A S D F` (bottom row). A pad glows while it is sounding; reloading or clearing
a pad stops anything it is still playing.

## Session crate

The **CRATE** panel is a quick-access shelf for the tracks you're working with.
Drop one or more audio files onto the panel — or click **Add tracks** — and each
one is decoded and added to the list. Then, on any crate row:

- **→ A** loads that track onto Deck A.
- **→ B** loads it onto Deck B.

Because the crate already decoded the file, loading it to a deck is instant — no
waiting. Remove a single track with its **×**, or empty the whole shelf with
**Clear**. Removing a track that a deck is currently playing is fine — the deck
keeps playing; only the crate's copy is dropped.

The crate is **session-only**: it lives in memory and is empty every time you
reload. Nothing in it is ever saved to disk. (Each row has BPM and key columns;
they fill in only if that data is already known.)

## Recording your voice (VOX)

The **VOX** panel records your own voice — for singing the lyrical parts of a
remix, drops, or tags — entirely on your device.

1. **ARM MIC** — your browser asks for microphone permission once.
2. **RECORD / STOP** — capture a take; a running `● REC m:ss` timer shows
   how long it is. Constraints are tuned for music (no echo cancellation or
   noise suppression chewing up your vocal).
3. **PREVIEW** the take, then send it: **→ A / → B / → C** puts it on a deck
   (where you can speed it up, EQ it, and mix it like any track), **→ CRATE**
   shelves it, **→ PAD** assigns it to a sample pad for one-shot triggering.
   The panel confirms each send ("Loaded on deck B", "Sent to sample pad 3").
4. **MONITOR** (optional) lets you hear the mic through the output —
   headphones strongly recommended; open speakers will feed back. Monitored
   mic and previews go into the mix recorder (both Clean and Radio) and into
   looper captures, so a live vocal over the mix ends up in the recording.

Takes live in memory only — they are never saved or uploaded, and they vanish
when you close the tab (send a take to a deck and record your mix if you want
to keep the result). Mic capture needs a secure context: it works in the
installed PWA, over https, or on localhost. The single-file build opened
straight from disk (`file://`) can't access the microphone — the panel tells
you so instead of failing.

## Recording your mix

Click **RECORD** in the master bar. Mix as long as you like, then click it again —
the recording downloads to your computer as an audio file. It is never uploaded.

### Clean / Radio tap

Next to the record controls is a two-position toggle that picks *where* the
recorder taps the audio:

- **Radio** (default) — records the signal **after** the master limiter, the
  same loud, punchy sound you hear. Good for a ready-to-share mix.
- **Clean** — records the summed deck signal **before** the limiter, with more
  dynamic range and headroom. Good if you want to master the mix yourself later.

The toggle is locked while a recording is running — you can't switch the tap
mid-record. Choose it before you hit RECORD.

### Cue markers and the cue sheet

While recording, the **MARKER** button (and the `M` key) drops a timestamped
marker — use it to flag a drop, a transition, or a track change. A small count
next to the button shows how many you've dropped. Markers live in memory only
and reset when you start a new recording.

When you stop, if you dropped any markers, a plain-text **cue sheet** downloads
alongside the audio file — same base name, `.cue.txt` extension (e.g.
`wavecraft-mix-….webm` + `wavecraft-mix-….cue.txt`). It lists each marker as a
`MM:SS — Marker N` line so you can find your moments again.

### Clip meter

The **CLIP** dot in the master bar lights red whenever the summed deck signal
is clipping (peaking too hot) **before** the safety limiter — so it warns you
when a Clean recording would clip, even though the limiter is catching it on
the way to your speakers. It's live whenever audio is playing, not only while
recording. If it lights up, pull down a deck or the master volume.

If you try to close or reload the page while a recording is running, the
browser asks you to confirm first, so a stray `Ctrl+R` can't throw a set away.

## Keyboard shortcuts

Click a deck first to "focus" it (it gets a brighter glow). Tabbing into any
of a deck's controls focuses it too.

The shortcuts follow how you got there. After you **click** a slider, knob or
select with the mouse, `Space` and the arrow keys still drive the deck — you
never have to click empty space first. After you **Tab** to a button, `Space`
and `Enter` press that button, as they do everywhere else. Shortcuts with
`Ctrl` / `Cmd` / `Alt` held are left to the browser (so `Ctrl+C` still
copies).

| Key | Action |
|---|---|
| `Space` | Play / pause the focused deck |
| `←` / `→` | Crossfade by 5% |
| `Shift` + `←` / `→` | Snap the crossfader fully to A / B |
| `↑` / `↓` | Focused deck volume ±5% |
| `S` | Sync the focused deck to the other |
| `C` | Set a cue on the focused deck |
| `1`–`8` | Jump to cue N on the focused deck |
| `M` | Drop a recording cue marker (only while recording) |
| `,` / `.` | **Hold** to nudge the focused deck's pitch ±4% (momentary; release returns to set speed) |
| `Q W E R` / `A S D F` | Trigger sample pads 1–8 |

`S` does double duty: with a deck focused it syncs that deck; with no deck
focused it triggers sample pad 6. Press `Tab` out of the decks (or press `S`
before you have clicked a deck) if you want the pad. The other pad keys always
trigger their pad.

### Seeking the waveform by keyboard

Press `Tab` until a deck's waveform is focused (it gets a focus outline). With
the waveform focused:

| Key | Action |
|---|---|
| `←` / `→` | Seek that track 5 seconds back / forward |
| `Home` | Jump to the start of the track |
| `End` | Jump to the end of the track |
| `↑` / `↓` | **Pass through** — the canvas does NOT consume these. They still nudge the focused deck's volume per the global shortcut. |

While the waveform is focused, the `←` / `→` keys seek *it* — the crossfader
arrow shortcut above is paused so the same press can't do two things. `Tab`
away from the waveform to use the crossfader arrows again. `↑` / `↓` are
intentionally let through so volume can still be tweaked without leaving the
waveform. (An empty deck with no track loaded isn't focusable — there's
nothing to seek.)

## MIDI controllers

Open the **MIDI** panel at the bottom (Chrome / Edge / Opera). Click **Enable
MIDI**, then **Learn** next to a target and twist a knob/fader on your hardware
to map it. Supported: crossfader, master volume, and per-deck volume / filter /
speed. Mappings reset on reload — but you can keep them with **Export Settings**
(see below).

## Saving your settings

In the master bar, **Export** and **Import** let you save and restore your
*setup* — deck accent colors, the crossfade curve, your MIDI mappings, and the
recorder Clean/Radio tap mode.

- **Export** downloads a small `wavecraft-settings-<timestamp>.json` file to your
  computer.
- **Import** opens that file back up and applies it.

This is config only — it never includes your audio, track names, or cue points,
and nothing is uploaded; the file is written to and read from your own disk by
your choice. If you pick a file that isn't a valid WAVECRAFT settings file, a
short error appears and nothing changes.

Handy side effect: since MIDI mappings reset every reload, exporting your
settings once means you can re-import them after a reload (or on another
machine) instead of re-learning every control.

## Harmonic mixing

The **Harmonic Mixing** tab shows the Camelot Wheel. Click a key to highlight the
keys that mix well with it.

The wheel is also **live**: once you run AUTO on a deck, the focused deck's
detected key — and its compatible neighbours — light up on the wheel in that
deck's accent color, with a caption naming the deck and key. Click a deck to
switch which deck's key the wheel tracks. On the deck itself, the detected-key
badge is followed by a `mix → 8A · 9B · 7B` hint listing the safe targets, so
you can pick your next track without leaving the decks.

## Install it (PWA)

In a Chromium browser, use the install icon in the address bar. Once installed,
WAVECRAFT works fully offline.

## Privacy

Everything stays on your device. No account, no tracking, no uploads. The only
files that ever leave are the mix recordings *you* choose to download.

## Troubleshooting

- **No sound?** Browsers block audio until you interact — click Play or any
  control once to unlock it.
- **BPM looks wrong?** Use ÷2 / ×2 — auto-detect often picks half/double tempo on
  syncopated genres. Remember the big number is the *effective* tempo (BPM ×
  speed); the track's own BPM is in brackets while the speed is off 1.0×.
- **Looper says "Initializing audio worklet…"** — interact with the app once
  (load a track, click anything) to start the audio engine. If it instead says
  **"Looper unavailable"**, the browser refused to start the audio worklet —
  try a current Chromium, Firefox or Safari; the decks still work.
- **Tempo shows 128 with a "No clear beat found" note** — the detector could
  not find a steady pulse in that track. TAP the tempo in by ear, or ÷2 / ×2 if
  a detected value is off by an octave.
- **MIDI panel says "not supported"** — use Chrome, Edge, or Opera; Firefox/Safari
  don't ship Web MIDI.
- **State lost on reload?** Cues, loops, and MIDI maps are intentionally
  session-only — nothing is persisted, by design.
