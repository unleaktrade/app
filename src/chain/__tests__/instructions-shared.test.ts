import { describe, expect, it } from "vitest";
import { newRfqUuid } from "@/chain/instructions/shared";

describe("newRfqUuid", () => {
  it("returns the 16 bytes of a random RFC 4122 v4 uuid", () => {
    const a = newRfqUuid();
    expect(a).toBeInstanceOf(Uint8Array);
    expect(a).toHaveLength(16);
    expect(a[6]! >> 4).toBe(4); // version nibble
    expect(a[8]! >> 6).toBe(0b10); // RFC 4122 variant
    expect(newRfqUuid()).not.toEqual(a);
  });
});
