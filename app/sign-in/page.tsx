import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignIn } from "@/components/sign-in";
import { names, returnPath } from "@/lib/server/auth-http";
import { session, signInSnapshot } from "@/lib/server/auth";

export const metadata = { title: "Sign in" };
export default async function SignInPage({ searchParams }: { searchParams: Promise<{ returnTo?: string | string[] }> }) {
  const request = await searchParams;
  const destination = returnPath(typeof request.returnTo === "string" ? request.returnTo : undefined);
  const jar = await cookies();
  const key = names();
  if (await session(jar.get(key.session)?.value)) redirect(destination);
  const snapshot = await signInSnapshot(jar.get(key.challenge)?.value);
  return <SignIn destination={destination} {...snapshot} />;
}
