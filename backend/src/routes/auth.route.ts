import { Router } from "express";
import passport from "passport";
import { config } from "../config/app.config";
import {
  
  googleLoginCallback,
  loginController,
  logOutController,
  registerUserController,
  
} from "../controllers/auth.controller";
import { Express } from "express";
const failedUrl = `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`;

const authRoutes = Router();

authRoutes.post("/register", registerUserController);
authRoutes.post("/login", loginController);
authRoutes.post("/logout", logOutController);
// Disabled: the old handler changed any account's password from its email alone.
// Re-enable only with a single-use, expiring token sent by email.
authRoutes.post("/reset-password", (_req, res) => {
  res.status(503).json({ message: "Password reset is currently unavailable" });
});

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
