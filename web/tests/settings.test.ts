import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { en, fr } from "../lib/i18n/dictionaries";
import { onSignInChoice } from "../lib/profile/sync";
import { SIGN_IN_METHODS, emailAvailable, oauthMethod, oauthMethods, signInRows, type SignInMethod } from "../lib/settings/sign-in-methods";

// Idea 30 (Dimitri, Dec 21, 2026): settings, account creation, data, customization and the ways to sign in.

const root = join(__dirname, "..");

describe("ways to sign in", () => {
  it("only the email link is on today; Google, Apple and passkeys are listed as not available yet", () => {
    expect(signInRows()).toEqual([
      { id: "email", state: "active" },
      { id: "google", state: "later" },
      { id: "apple", state: "later" },
      { id: "passkey", state: "later" },
    ]);
    expect(emailAvailable()).toBe(true);
    expect(oauthMethods()).toEqual([]);
  });

  it("the server refuses a provider that isn't switched on, or one it doesn't know", () => {
    for (const id of ["google", "apple", "passkey", "email", "github", ""]) expect(oauthMethod(id)).toBeNull();
  });

  it("switching a provider on is one entry: it moves up to active and the server accepts it", () => {
    const on: SignInMethod[] = SIGN_IN_METHODS.map((m) => (m.id === "google" ? { ...m, available: true } : m));
    expect(signInRows(on).slice(0, 2)).toEqual([
      { id: "email", state: "active" },
      { id: "google", state: "active" },
    ]);
    expect(oauthMethod("google", on)).toMatchObject({ id: "google", provider: "google" });
    expect(oauthMethod("apple", on)).toBeNull();
  });

  it("every way to sign in has a name in English and French", () => {
    for (const m of SIGN_IN_METHODS) {
      expect(en.settings.methods[m.id]).toBeTruthy();
      expect(fr.settings.methods[m.id]).toBeTruthy();
    }
  });
});

describe("settings page", () => {
  const page = readFileSync(join(root, "app/settings/page.tsx"), "utf8");

  it("has the five groups: your account, ways to sign in, notifications, make it yours, your data", () => {
    for (const id of ["account", "sign-in", "notifications", "display", "data"]) expect(page).toContain(`id: "${id}"`);
  });

  it("reads the ways to sign in from the one list, and links delete to the existing flow", () => {
    expect(page).toMatch(/signInRows\(\)/);
    expect(page).toContain('"/account#delete-heading"');
    expect(readFileSync(join(root, "app/account/DeleteAccount.tsx"), "utf8")).toContain('id="delete-heading"');
    expect(readFileSync(join(root, "app/budget/Reminders.tsx"), "utf8")).toContain('id="reminders"');
  });

  it("the sign-in page says that a first sign-in creates the account and keeps this device's details", () => {
    const signIn = readFileSync(join(root, "app/sign-in/page.tsx"), "utf8");
    expect(signIn).toContain("t.auth.newAccount");
    expect(signIn).toContain("t.auth.existingAccount");
    // What the copy promises is what the profile sync does on sign-in (lib/profile/sync.ts):
    // a new account takes this device's details; an account with details brings them back instead.
    expect(onSignInChoice({ accountHas: false, localHas: true, localUnsaved: false })).toBe("upload");
    expect(onSignInChoice({ accountHas: true, localHas: true, localUnsaved: false })).toBe("account");
  });
});
