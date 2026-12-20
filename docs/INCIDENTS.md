# If personal information may have leaked

The team's runbook for a confidentiality incident under Québec's Law 25
([s. 3.5 to 3.8](https://www.legisquebec.gouv.qc.ca/en/document/cs/P-39.1)) and PIPEDA's breach rules
([Office of the Privacy Commissioner](https://www.priv.gc.ca/en/privacy-topics/business-privacy/breaches-and-safeguards/privacy-breaches-at-your-business/gd_pb_201810/)).
Not legal advice; a privacy lawyer reviews it before Anna is public.

A confidentiality incident is any access, use, sharing or loss of personal information that
wasn't allowed: a database rule that let someone read another person's rows, a leaked key,
a lost laptop with a copy of data, a wrong invite link.

## Steps

1. **Stop it.** Revoke the leaked key or link, turn off the feature or route, or pause the
   preview. The back end and security role does this at once and tells Dimitri.
2. **Write it down.** Every incident goes in the incident register, even small ones:
   date found, what happened, whose information, which kind, how many people, what was done.
   Law 25 requires the register to be kept and shown to the Commission d'accès à
   l'information on request.
3. **Judge the risk of serious injury**: how sensitive the information is (financial
   details are), what could be done with it, and how likely that is.
4. **If the risk is serious, notify promptly**: the Commission d'accès à l'information
   (Québec) and, for people elsewhere in Canada, the Office of the Privacy Commissioner,
   plus every person affected, saying what happened and what they can do.
   Dimitri decides and sends these; the team drafts them.
5. **Fix the cause** in a pull request with a test that would have caught it, and note it
   in the register.

## The register

Kept privately by Dimitri, never in this public repository. One line per incident with the
fields in step 2.

## Who

- Notices and decides: Dimitri, until a person in charge of personal information is named
  (docs/COMPLIANCE.md, gap 2).
- First response, register entry and fix: the back end and security role.
