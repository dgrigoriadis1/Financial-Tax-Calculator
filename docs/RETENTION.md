# How long Anna keeps each kind of data

Approved by Dimitri on Dec 20, 2026. Law 25 asks that personal information be destroyed or
anonymised once its purpose is done ([s. 23](https://www.legisquebec.gouv.qc.ca/en/document/cs/P-39.1)).
A daily database job (`public.run_retention()`, scheduled with pg_cron at 08:17 UTC) deletes
expired invite links, security log entries and feedback by the rules below
(`supabase/migrations/20261220150000_retention_schedule.sql`). The inactive-account rule needs
an email first, so it waits until Anna can send email.

| Data | Proposed rule | Why |
| --- | --- | --- |
| Your details (`profiles`) | Until you delete them or your account | You use them every visit |
| Saved tax estimates | Until you delete them or your account | Same |
| Private calendar link | Until you turn it off or delete your account | Same |
| Shared budget | Until the last member leaves (already the case) | Same |
| Invite links | Deleted 7 days after they expire | Not needed once expired |
| Security log | 12 months, then deleted | Long enough to spot and look into a problem |
| Feedback | 24 months, then deleted | Long enough to see patterns |
| Anonymous check counts | Kept; no personal information | Not personal information |
| Abuse limits (`request_slots`: a hash of the visitor's address mixed with the day) | Deleted after one hour by `public.take_request_slot` itself | Only needed for the 10-minute limit |
| An account with no sign-in for 24 months | Email first, then delete 30 days later if there's no sign-in | Purpose is done |
