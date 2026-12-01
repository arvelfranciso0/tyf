import { loginSchema } from "@tyf/shared";
import { Router } from "express";
import { validate } from "../../middleware/validate";
import { login, logout, me } from "./auth.controller";

export const authRouter = Router();

authRouter.post("/login", validate(loginSchema), login); // POST /api/v1/auth/login
authRouter.post("/logout", logout); // POST /api/v1/auth/logout
authRouter.get("/me", me); // GET  /api/v1/auth/me
