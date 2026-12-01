import { z } from "zod";
import { ADULT_AGE } from "../common/constants";
import { ALWAYS, blankToUndefined, optionalAge, optionalMobile, optionalText } from "../common/fields";

const personFields = {
  name: z.string({ error: "Enter a full name" }).trim().min(1, "Enter a full name").max(120),
  mobile: optionalMobile,
  age: optionalAge,
  church: optionalText,
  guardianName: optionalText,
  guardianMobile: optionalMobile,
  firstTime: z.boolean().default(false),
  consent: z.literal(true, { message: "Agreement to the data privacy notice is required" }),
};

type GuardianShape = {
  age?: number;
  guardianName?: string;
  guardianMobile?: string;
};

/** Adds guardian errors when a valid age under 18 is given. */
function requireGuardianIfMinor(data: GuardianShape, ctx: z.RefinementCtx) {
  if (typeof data.age !== "number" || data.age >= ADULT_AGE) return;
  if (!data.guardianName) {
    ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Enter a parent or guardian's name" });
  }
  if (!data.guardianMobile) {
    ctx.addIssue({
      code: "custom",
      path: ["guardianMobile"],
      message: "Enter the parent or guardian's mobile number",
    });
  }
}

/** Adds an error when GCash is chosen without a reference number. */
function requireGcashRef(data: { payment: string; gcashRef?: string }, ctx: z.RefinementCtx) {
  if (data.payment === "GCASH" && !data.gcashRef) {
    ctx.addIssue({
      code: "custom",
      path: ["gcashRef"],
      message: "Enter the reference number from the GCash receipt",
    });
  }
}

const gcashRef = z.preprocess(
  (v) => (typeof v === "string" ? v.replace(/\s/g, "") || undefined : v),
  z
    .string()
    .regex(/^\d{6,13}$/, "Enter the reference number from the GCash receipt")
    .optional(),
);

/** Online registration (public form). Only `name` and consent are always required. */
export const registrationSchema = z
  .object({
    eventId: z.string().min(1),
    ...personFields,
    email: z.preprocess(blankToUndefined, z.email("Enter an email like name@example.com").optional()),
    payment: z.enum(["FREE", "GCASH", "VENUE"]),
    gcashRef,
  })
  .superRefine((data, ctx) => {
    requireGuardianIfMinor(data, ctx);
    requireGcashRef(data, ctx);
  }, ALWAYS);
export type RegistrationInput = z.input<typeof registrationSchema>;
export type Registration = z.output<typeof registrationSchema>;

/** Walk-in registration entered by a leader at the door. */
export const walkInSchema = z
  .object({
    eventId: z.string().min(1),
    ...personFields,
    payment: z.enum(["FREE", "CASH", "GCASH", "WAIVED"]),
    gcashRef,
  })
  .superRefine((data, ctx) => {
    requireGuardianIfMinor(data, ctx);
    requireGcashRef(data, ctx);
  }, ALWAYS);
export type WalkInInput = z.input<typeof walkInSchema>;

export const checkInSchema = z.object({
  code: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase().replace(/\s/g, ""))
    .pipe(z.string().regex(/^TYF-[A-Z0-9]{4}$/, "Enter a ticket code like TYF-4K7Q")),
});
