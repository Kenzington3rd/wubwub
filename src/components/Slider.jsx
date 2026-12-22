// Range slider. Optional `log` makes the travel logarithmic (the input runs
// 0–1 internally and maps to [min, max] exponentially — right for a filter
// cutoff, where the musical range is a sliver of a linear 60–20 k scale).
// `resetValue` restores a default on double-click (speed → 1.00×,
// crossfader → centre). `valueText` is announced instead of the raw number.
//
// Vertical sliders use the standard `writing-mode: vertical-lr` recipe. With
// `direction: ltr` the MIN end is at the TOP — which is what a crossfader
// labelled A (0) above / B (1) below needs. (`direction: rtl` puts min at the
// bottom; the old `-webkit-appearance: slider-vertical` is deprecated and
// logs a console warning in Chromium.)
const toInternal = (v, min, max, log) =>
  log ? Math.log(Math.max(min, Math.min(max, v)) / min) / Math.log(max / min) : v;
const fromInternal = (t, min, max, log) =>
  log ? min * Math.pow(max / min, Math.max(0, Math.min(1, t))) : t;

export default function Slider({
  value,
  onChange,
  min = 0,
  max = 1,
  step = 0.01,
  log = false,
  resetValue,
  valueText,
  vertical = false,
  height = 120,
  color = "#00f5d4",
  label,
  ariaLabel,
  className,
}) {
  const internal = toInternal(value, min, max, log);
  return (
    <div
      style={{
        display: "flex",
        flexDirection: vertical ? "column" : "row",
        alignItems: "center",
        gap: 4,
        width: vertical ? undefined : "100%",
      }}
    >
      {label && (
        <span
          style={{
            fontSize: 9,
            color: "#8892b0",
            textTransform: "uppercase",
            letterSpacing: 1,
            writingMode: vertical ? "vertical-rl" : "horizontal-tb",
          }}
        >
          {label}
        </span>
      )}
      <input
        type="range"
        min={log ? 0 : min}
        max={log ? 1 : max}
        step={log ? 0.001 : step}
        value={internal}
        className={className}
        aria-label={ariaLabel || label || undefined}
        aria-valuemin={log ? min : undefined}
        aria-valuemax={log ? max : undefined}
        aria-valuenow={log ? Math.round(value) : undefined}
        aria-valuetext={valueText}
        title={resetValue != null ? "Double-click to reset" : undefined}
        onChange={(e) => onChange(fromInternal(parseFloat(e.target.value), min, max, log))}
        onDoubleClick={resetValue != null ? () => onChange(resetValue) : undefined}
        style={{
          ...(vertical
            ? {
                width: 24,
                height,
                writingMode: "vertical-lr",
                direction: "ltr",
              }
            : { width: "100%", height: 28 }),
          // The thumb is painted `currentColor` (index.css) — tint it with
          // the owning deck / panel accent.
          color,
          accentColor: color,
          cursor: "pointer",
        }}
      />
    </div>
  );
}
