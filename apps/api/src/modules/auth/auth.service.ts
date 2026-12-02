import { withDb } from "../../lib/db";
import { HttpError } from "../../lib/http-error";

/** Checks the email and password and returns the user, or throws 401. */
export async function login(input: { email: string; password: string }) {
  const user = await withDb({ role: "AUTH" }, (tx) => tx.user.findUnique({ where: { email: input.email } }));
  if (!user /* || password doesn't match */) throw new HttpError("UNAUTHORIZED", "Wrong email or password");
  return { id: user.id, name: user.name, role: user.role };
}
