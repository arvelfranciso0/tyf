export const ROLES = ["ADMIN", "LEADER", "EDITOR"] as const;
export type Role = (typeof ROLES)[number];

export const PAYMENT_METHODS = ["FREE", "GCASH", "VENUE", "CASH", "WAIVED"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const REGISTRATION_STATUSES = ["PENDING", "PAID", "CONFIRMED"] as const;
export type RegistrationStatus = (typeof REGISTRATION_STATUSES)[number];

export const INCOME_CATEGORIES = [
  "Registration",
  "Offerings",
  "Donations",
  "Pledges",
  "Other income",
] as const;

export const EXPENSE_CATEGORIES = [
  "Venue",
  "Sound & lights",
  "Food",
  "Materials",
  "Transportation",
  "Marketing",
  "Other expense",
] as const;

export const MESSAGE_TOPICS = [
  "JOIN_FELLOWSHIP",
  "PRAYER_REQUEST",
  "EVENT_QUESTION",
  "PARTNERING",
  "OTHER",
] as const;

/** Under this age, guardian details are required (only when an age is given). */
export const ADULT_AGE = 18;
