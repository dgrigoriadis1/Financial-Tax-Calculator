# How long Anna keeps each kind of data

A proposal for Dimitri to approve. Law 25 asks that personal information be destroyed or
anonymised once its purpose is done ([s. 23](https://www.legisquebec.gouv.qc.ca/en/document/cs/P-39.1)).
Deleting on a schedule needs a scheduled database job, which is a database function change,
so it waits for his yes. Until then, nothing is deleted automatically.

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
| An account with no sign-in for 24 months | Email first, then delete 30 days later if there's no sign-in | Purpose is done |
