import { redirect } from "next/navigation";
import { RichText } from "@/components/RichText";
import { getDictionary } from "@/lib/i18n/server";
import { emailAvailable, oauthMethods } from "@/lib/settings/sign-in-methods";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUser } from "@/lib/supabase/server";
import { signInWithProvider } from "./actions";
import { SignInForm } from "./SignInForm";

/**
 * Sign in, or create an account by signing in for the first time (idea 30). What happens to the
 * details already on this device is said up front, as lib/profile/sync.ts `onSignInChoice` does it:
 * a new account takes this device's details; an account that already has details brings them back.
 * The ways to sign in come from lib/settings/sign-in-methods.ts; only the email link is on.
 */
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ link?: string }> }) {
  const { t } = await getDictionary();
  const { link } = await searchParams;
  const { user } = await getUser();
  if (user) redirect("/account");
  const providers = oauthMethods();
  return (
    <>
      <p className="slogan">{t.brand.slogan}</p>
      <h1><RichText text={t.auth.title} /></h1>
      {isSupabaseConfigured() ? (
        <>
          {link === "expired" && <p className="notice" role="status">{t.auth.linkExpired}</p>}
          {link === "provider" && <p className="notice" role="status">{t.auth.providerFailed}</p>}
          {link === "wait" && <p className="notice" role="status">{t.auth.wait}</p>}
          {emailAvailable() && (
            <>
              <p className="muted">{t.auth.body}</p>
              <SignInForm t={t} />
            </>
          )}
          {providers.length > 0 && (
            <div className="btn-row form-narrow">
              {providers.map((m) => (
                <form key={m.id} action={signInWithProvider}>
                  <input type="hidden" name="method" value={m.id} />
                  <button type="submit" className="btn secondary">
                    {t.auth.continueWith.split("{name}").join(t.settings.methods[m.id])}
                  </button>
                </form>
              ))}
            </div>
          )}
          <p className="muted form-narrow"><RichText text={t.auth.newAccount} /></p>
          <p className="muted form-narrow">{t.auth.existingAccount}</p>
        </>
      ) : (
        <p className="notice">{t.auth.notConfigured}</p>
      )}
    </>
  );
}
