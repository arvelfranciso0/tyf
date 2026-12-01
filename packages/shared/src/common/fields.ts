import { z } from "zod";
import { normalizeMobile } from "./format";

const PH_MOBILE = /^(\+?63|0)9\d{9}$/;

/** Turns an empty input ("") into undefined so optional fields stay optional. */
export const blankToUndefined = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);

export const optionalMobile = z.preprocess(
  blankToUndefined,
  z
    .string()
    .trim()
    .refine((v) => PH_MOBILE.test(normalizeMobile(v)), "Enter a mobile number like 0917 123 4567")
    .optional(),
);

export const optionalAge = z.preprocess(
  blankToUndefined,
  z.coerce
    .number()
    .int("Enter a whole number")
    .min(10, "Enter an age from 10 to 99")
    .max(99, "Enter an age from 10 to 99")
    .optional(),
);

export const optionalText = z.preprocess(blankToUndefined, z.string().trim().max(200).optional());

/** Runs cross-field checks even when another field failed, so all errors show at once. */
export const ALWAYS = { when: () => true };
