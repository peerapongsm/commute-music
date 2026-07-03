import { describe, it, expect } from "vitest";
import { encodeRoute, decodeRoute, type RouteState } from "./encode";

describe("encodeRoute / decodeRoute round trip", () => {
  const routes: RouteState[] = [
    { lineId: "sukhumvit", fromStationId: "sukhumvit-mo-chit", toStationId: "sukhumvit-bearing", tempo: 1 },
    { lineId: "blue", fromStationId: "blue-bang-sue", toStationId: "blue-hua-lamphong", tempo: 2 },
    { lineId: "arl", fromStationId: "arl-phaya-thai", toStationId: "arl-suvarnabhumi", tempo: 3 },
  ];

  it.each(routes)("round-trips %o", (route) => {
    expect(decodeRoute(encodeRoute(route))).toEqual(route);
  });

  it("round-trips through a leading #, matching window.location.hash", () => {
    const route = routes[0];
    expect(decodeRoute(`#${encodeRoute(route)}`)).toEqual(route);
  });
});

describe("decodeRoute edge cases", () => {
  it("returns null for an empty hash", () => {
    expect(decodeRoute("")).toBeNull();
    expect(decodeRoute("#")).toBeNull();
  });

  it("returns null when a required field is missing", () => {
    expect(decodeRoute("line=sukhumvit&from=a")).toBeNull();
    expect(decodeRoute("from=a&to=b")).toBeNull();
  });

  it("falls back to the default tempo when tempo is missing or invalid", () => {
    const withoutTempo = decodeRoute("line=blue&from=blue-bang-sue&to=blue-hua-lamphong");
    expect(withoutTempo?.tempo).toBe(2);

    const badTempo = decodeRoute("line=blue&from=blue-bang-sue&to=blue-hua-lamphong&tempo=99");
    expect(badTempo?.tempo).toBe(2);
  });

  it("ignores unknown extra params", () => {
    const route = decodeRoute("line=blue&from=blue-bang-sue&to=blue-hua-lamphong&tempo=3&junk=xyz");
    expect(route).toEqual({ lineId: "blue", fromStationId: "blue-bang-sue", toStationId: "blue-hua-lamphong", tempo: 3 });
  });
});
