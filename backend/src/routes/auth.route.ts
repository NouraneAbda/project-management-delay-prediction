import { Router } from "express";
import passport from "passport";
import { config } from "../config/app.config";
import {
  
  googleLoginCallback,
  loginController,
  logOutController,
  registerUserController,
  requestPasswordReset,
  resetPassword,
  
} from "../controllers/auth.controller";
import { Express } from "express";
const failedUrl = `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`;

const authRoutes = Router();

authRoutes.post("/register", registerUserController);
authRoutes.post("/login", loginController);
authRoutes.post("/logout", logOutController);
// Both answer 503 until email is configured (see .env.example).
authRoutes.post("/forgot-password", requestPasswordReset);
authRoutes.post("/reset-password", resetPassword);

authRoutes.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
  })
);

authRoutes.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: failedUrl,
  }),
  googleLoginCallback
);

export default authRoutes;
