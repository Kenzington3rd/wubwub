import { describe, it, expect } from "vitest";
import { registerWorkletSource, workletUrlOrder } from "../src/worklets/registerWorklet.js";

function ctxWith(accept) {
  const calls = [];
  return {
    calls,
    audioWorklet: {
      async addModule(url) {
        calls.push(url);
        const kind = url.startsWith("blob:") ? "blob" : url.startsWith("data:") ? "data" : "other";
        if (!accept.includes(kind)) throw new DOMException(`refused ${kind}`, "AbortError");
      },
    },
  };
}

describe("registerWorkletSource — origin-aware AudioWorklet registration", () => {
  it("file:// goes to data: first (blob:null is an opaque origin and always refused)", () => {
    expect(workletUrlOrder("file:")).toEqual(["data", "blob"]);
    expect(workletUrlOrder("http:")).toEqual(["blob", "data"]);
    expect(workletUrlOrder("wavecraft:")).toEqual(["blob", "data"]);
  });

  it("registers via data: on file:// without ever needing a blob", async () => {
    const ctx = ctxWith(["data"]);
    const kind = await registerWorkletSource(ctx, "registerProcessor('x', class {})", "file:");
    expect(kind).toBe("data");
    expect(ctx.calls).toHaveLength(1);
    expect(ctx.calls[0]).toMatch(/^data:text\/javascript/);
    expect(decodeURIComponent(ctx.calls[0].split(",")[1])).toContain("registerProcessor('x'");
  });

  it("prefers blob: on http(s) and falls back to data: if the blob is refused", async () => {
    const ok = ctxWith(["blob", "data"]);
    expect(await registerWorkletSource(ok, "x", "https:")).toBe("blob");
    expect(ok.calls[0]).toMatch(/^blob:/);

    const noBlob = ctxWith(["data"]);
    expect(await registerWorkletSource(noBlob, "x", "https:")).toBe("data");
    expect(noBlob.calls.map((u) => u.slice(0, 5))).toEqual(["blob:", "data:"]);
  });

  it("rejects with the last failure when every kind is refused", async () => {
    const ctx = ctxWith([]);
    await expect(registerWorkletSource(ctx, "x", "file:")).rejects.toThrow(/refused blob/);
    expect(ctx.calls).toHaveLength(2);
  });

  it("rejects cleanly when the context has no AudioWorklet", async () => {
    await expect(registerWorkletSource({}, "x", "http:")).rejects.toThrow(/unavailable/);
  });
});
