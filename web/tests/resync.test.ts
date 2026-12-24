// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { act, render } from "./helpers/render";
import { EMPTY_PROFILE, type Profile } from "@/lib/profile/schema";

const account: { copy: Profile | null } = { copy: null };
vi.mock("@/app/profile/actions", () => ({
  getSavedProfile: vi.fn(async () => account.copy),
  saveProfileToAccount: vi.fn(async () => ({ ok: true })),
}));

const { ProfileProvider, useProfile } = await import("@/lib/profile/ProfileProvider");

let seen: ReturnType<typeof useProfile> | null = null;
function Probe() {
  seen = useProfile();
  return null;
}
const tree = (signedIn: boolean) => () => createElement(ProfileProvider, { signedIn, userId: "u1", children: createElement(Probe) });
const settle = () => act(() => new Promise((ok) => setTimeout(ok, 20)));

afterEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = "";
  seen = null;
});

describe("design step 19, moment 4: the pull re-reads the profile", () => {
  it("brings in the account's newer copy when this device has nothing unsaved", async () => {
    account.copy = { ...EMPTY_PROFILE, province: "ON" };
    const r = render(tree(true), {});
    await settle();
    expect(seen!.profile.province).toBe("ON");
    account.copy = { ...EMPTY_PROFILE, province: "BC" };
    let ran = false;
    await act(async () => {
      ran = await seen!.resync();
    });
    expect(ran).toBe(true);
    expect(seen!.profile.province).toBe("BC");
    r.unmount();
  });

  it("has nothing to refresh when signed out", async () => {
    const r = render(tree(false), {});
    await settle();
    let ran = true;
    await act(async () => {
      ran = await seen!.resync();
    });
    expect(ran).toBe(false);
    r.unmount();
  });

  it("never reads over a change this device hasn't saved yet", async () => {
    account.copy = { ...EMPTY_PROFILE, province: "ON" };
    const r = render(tree(true), {});
    await settle();
    act(() => seen!.update({ province: "QC" }));
    account.copy = { ...EMPTY_PROFILE, province: "BC" };
    await act(async () => {
      await seen!.resync();
    });
    expect(seen!.profile.province).toBe("QC");
    r.unmount();
  });
});
