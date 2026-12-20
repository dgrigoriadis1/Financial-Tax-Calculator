// The person in charge of protecting personal information (Québec Law 25, s. 3.1).
// Dimitri asked on Dec 20 to leave this blank for now. Fill in both before Anna opens to the public.
export const PRIVACY_OFFICER = { name: "", email: "" };

export function officerNamed(o: { name: string; email: string } = PRIVACY_OFFICER): boolean {
  return o.name.trim() !== "" && o.email.trim() !== "";
}
