import { getMyOrgFn } from "./server-functions/auth-info";

export type Org = { id: string; name: string; slug: string; owner_id: string };

export async function fetchCurrentOrg(): Promise<Org | null> {
  const org = await getMyOrgFn();
  return org as Org | null;
}
