import { NextFunction, Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import { config } from "../config/app.config";
import {
  registerSchema,
  loginSchema,
  resetPasswordRequestSchema,
  resetPasswordSchema,
} from "../validation/auth.validation";
import { HTTPSTATUS } from "../config/http.config";
import {
  registerUserService,
  resetPasswordService,
  requestPasswordResetService,
} from "../services/auth.service";
import passport from "passport";
import { NotFoundException, BadRequestException } from "../utils/appError";
import userRoutes from "../routes/user.route";
import UserModel from "../models/user.model";
import RoleModel from "../models/roles-permission.model";
import { Roles } from "../enums/role.enum";
import { isMailConfigured } from "../utils/mailer";
import { z } from "zod";

export const googleLoginCallback = asyncHandler(
  async (req: Request, res: Response) => {
    const currentWorkspace = req.user?.currentWorkspace;

    if (!currentWorkspace) {
      return res.redirect(
        `${config.FRONTEND_GOOGLE_CALLBACK_URL}?status=failure`
      );
    }

    return res.redirect(
      `${config.FRONTEND_ORIGIN}/workspace/${currentWorkspace}`
    );
  }
);

export const registerUserController = asyncHandler(
  async (req: Request, res: Response) => {
    const body = registerSchema.parse({
      ...req.body,
      // Platform owner accounts are created only while the server operator has
      // set ALLOW_ADMIN_SIGNUP=true. Otherwise the request field is ignored.
      isAdminApp:
        process.env.ALLOW_ADMIN_SIGNUP === "true" && req.body.isAdminApp === true,
    });

    await registerUserService(body);

    return res.status(HTTPSTATUS.CREATED).json({
      message: "User created successfully",
    });
  }
);

export const loginController = asyncHandler(
  async (req: Request, res: Response, next: NextFunction) => {
    // Validate the request body
    const { email, password } = loginSchema.parse(req.body);

    passport.authenticate(
      "local",
      (
        err: Error | null,
        user: Express.User | false,
        info: { message: string } | undefined
      ) => {
        if (err) {
          return next(err);
        }

        if (!user) {
          return res.status(HTTPSTATUS.UNAUTHORIZED).json({
            message: info?.message || "Invalid email or password",
          });
        }

        req.logIn(user, (err) => {
          if (err) {
            return next(err);
          }

          return res.status(HTTPSTATUS.OK).json({
            message: "Logged in successfully",
            user,
          });
        });
      }
    )(req, res, next);
  }
);

export const logOutController = asyncHandler(
  async (req: Request, res: Response) => {
    req.logout((err) => {
      if (err) {
        console.error("Logout error:", err);
        return res
          .status(HTTPSTATUS.INTERNAL_SERVER_ERROR)
          .json({ error: "Failed to log out" });
      }
    });

    req.session = null;
    return res
      .status(HTTPSTATUS.OK)
      .json({ message: "Logged out successfully" });
  }
);

const resetUnavailable = (res: Response) =>
  res.status(503).json({ message: "Password reset is currently unavailable" });

export const requestPasswordReset = asyncHandler(
  async (req: Request, res: Response) => {
    if (!isMailConfigured()) return resetUnavailable(res);
    const { email } = resetPasswordRequestSchema.parse(req.body);
    await requestPasswordResetService(email);
    // Same answer whether or not the account exists
    return res.status(HTTPSTATUS.OK).json({
      message:
        "If an account exists with this email, a password reset link has been sent",
    });
  }
);

export const resetPassword = asyncHandler(
  async (req: Request, res: Response) => {
    if (!isMailConfigured()) return resetUnavailable(res);
    const { token, newPassword } = resetPasswordSchema.parse(req.body);
    await resetPasswordService(token, newPassword);
    return res
      .status(HTTPSTATUS.OK)
      .json({ message: "Password changed. You can now log in." });
  }
);
