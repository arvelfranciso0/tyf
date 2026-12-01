import { z } from "zod";

/** Admin login: email and password, both required. */
export const loginSchema = z.object({
  email: z
    .string({ error: "Enter your email address" })
    .trim()
    .toLowerCase()
    .pipe(z.email("Enter an email like name@example.com")),
  password: z.string({ error: "Enter your password" }).min(1, "Enter your password").max(200),
});

export type LoginInput = z.input<typeof loginSchema>;
export type Login = z.output<typeof loginSchema>;
