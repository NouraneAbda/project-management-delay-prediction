import mongoose from "mongoose";
import UserModel, { UserDocument } from "../models/user.model";
import AccountModel from "../models/acccount.model";
import WorkspaceModel from "../models/workspace.model";
import RoleModel from "../models/roles-permission.model";
import { Roles } from "../enums/role.enum";
import {
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from "../utils/appError";
import MemberModel from "../models/member.model";
import { ProviderEnum } from "../enums/account-provider.enum";
import { hashValue } from "../utils/bcrypt"; // Ensure this is imported
import crypto from "crypto";
import { config } from "../config/app.config";
import { sendMail } from "../utils/mailer";

export const loginOrCreateAccountService = async (data: {
  provider: string;
  displayName: string;
  providerId: string;
  picture?: string;
  email?: string;
}) => {
  const { provider, providerId, displayName, picture, email } = data;

  try {
    // First, look for an existing account with the provider and providerId
    const existingAccount = await AccountModel.findOne({
      provider,
      providerId,
    });

    if (existingAccount) {
      // If the account exists, retrieve the associated user
      const user = await UserModel.findById(existingAccount.userId);
      if (!user) {
        // This shouldn't happen in normal circumstances, but just in case
        throw new NotFoundException("User not found for the given account");
      }

      return user;
    }

    // If no account exists, create a new user and account
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Create a new user
      const newUser = new UserModel({
        name: displayName,
        email: email || null,
        profilePicture: picture || null,
      });
      await newUser.save({ session });

      // Create a new account and link it to the user
      const newAccount = new AccountModel({
        userId: newUser._id,
        provider,
        providerId,
      });
      await newAccount.save({ session });

      // Create a new workspace for the new user
      const workspace = new WorkspaceModel({
        name: `My Workspace`,
        description: `Workspace created for ${newUser.name}`,
        owner: newUser._id,
      });
      await workspace.save({ session });

      // Find the owner role
      const ownerRole = await RoleModel.findOne({
        name: Roles.OWNER,
      }).session(session);

      if (!ownerRole) {
        throw new NotFoundException("Owner role not found");
      }

      // Create a new member entry linking the user to the workspace
      const member = new MemberModel({
        userId: newUser._id,
        workspaceId: workspace._id,
        role: ownerRole._id,
        joinedAt: new Date(),
      });
      await member.save({ session });

      // Update the user with the new workspace
      newUser.currentWorkspace = workspace._id as mongoose.Types.ObjectId;
      await newUser.save({ session });

      await session.commitTransaction();
      session.endSession();

      return newUser;
    } catch (error) {
      // If anything goes wrong, abort the transaction
      await session.abortTransaction();
      session.endSession();
      throw error;
    }
  } catch (error) {
    console.error("Error in login or create account:", error);
    throw error;
  }
};

export const registerUserService = async (body: {
  email: string;
  name: string;
  password: string;
  isAdminApp?: boolean;
}) => {
  const { email, name, password, isAdminApp } = body;
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const existingUser = await UserModel.findOne({ email }).session(session);
    if (existingUser) {
      throw new BadRequestException("Email already exists");
    }

    // Create user with proper role based on isAdminApp
    const user = new UserModel({
      email,
      name,
      password,
      isAdminApp: isAdminApp || false,
      role: isAdminApp ? "OWNERAPP" : "MEMBER",
    });
    await user.save({ session });

    const account = new AccountModel({
      userId: user._id,
      provider: ProviderEnum.EMAIL,
      providerId: email,
    });
    await account.save({ session });

    // Only create workspace if not an admin app user
    if (!isAdminApp) {
      const workspace = new WorkspaceModel({
        name: `My Workspace`,
        description: `Workspace created for ${user.name}`,
        owner: user._id,
      });
      await workspace.save({ session });

      const ownerRole = await RoleModel.findOne({
        name: Roles.OWNER,
      }).session(session);

      if (!ownerRole) {
        throw new NotFoundException("Owner role not found");
      }

      const member = new MemberModel({
        userId: user._id,
        workspaceId: workspace._id,
        role: ownerRole._id,
        joinedAt: new Date(),
      });
      await member.save({ session });

      user.currentWorkspace = workspace._id as mongoose.Types.ObjectId;
      await user.save({ session });
    }

    await session.commitTransaction();
    session.endSession();
    console.log("End Session...");

    return {
      userId: user._id,
    };
  } catch (error) {
    await session.abortTransaction();
    session.endSession();

    throw error;
  }
};

export const verifyUserService = async ({
  email,
  password,
  provider = ProviderEnum.EMAIL,
}: {
  email: string;
  password: string;
  provider?: string;
}) => {
  const account = await AccountModel.findOne({ provider, providerId: email });
  if (!account) {
    console.log("Account not found for", email);
    throw new NotFoundException("Verify your email or password");
  }

  const user = await UserModel.findById(account.userId);

  if (!user) {
    console.log("User not found for account", account);
    throw new NotFoundException("User not found for the given account");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    console.log("Password mismatch for", email);
    throw new UnauthorizedException("Verify your email or password");
  }

  return user.omitPassword();
};

const RESET_TTL_MS = 30 * 60 * 1000;
const RESEND_AFTER_MS = 60 * 1000;

// Only a hash of the token is stored, so reading the database gives no usable link.
const hashToken = (token: string) =>
  crypto.createHash("sha256").update(token).digest("hex");

export const requestPasswordResetService = async (email: string) => {
  const user = await UserModel.findOne({ email: email.toLowerCase() });
  if (!user) return;
  const account = await AccountModel.exists({
    userId: user._id,
    provider: ProviderEnum.EMAIL,
  });
  if (!account) return;

  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  // Skipped if a link was issued less than a minute ago.
  const issued = await UserModel.updateOne(
    {
      _id: user._id,
      $or: [
        { resetTokenExpiration: null },
        { resetTokenExpiration: { $lt: new Date(now + RESET_TTL_MS - RESEND_AFTER_MS) } },
      ],
    },
    { resetToken: hashToken(token), resetTokenExpiration: new Date(now + RESET_TTL_MS) }
  );
  if (!issued.modifiedCount) return;

  // The token goes after "#" so that it is not sent to web servers or logged.
  const link = `${config.FRONTEND_ORIGIN}/reset-password#token=${token}`;
  // Not awaited, so response time does not show whether the account exists.
  sendMail(
    user.email,
    "Reset your password",
    `Open this link within 30 minutes to choose a new password:\n\n${link}\n\nIf you did not ask for this, ignore this email.`
  ).catch((error) => console.error("Reset email not sent:", error.message));
};

export const resetPasswordService = async (token: string, newPassword: string) => {
  // One atomic update, so a link works only once.
  const user = await UserModel.findOneAndUpdate(
    { resetToken: hashToken(token), resetTokenExpiration: { $gt: new Date() } },
    {
      $set: { password: await hashValue(newPassword), passwordChangedAt: new Date() },
      $unset: { resetToken: 1, resetTokenExpiration: 1 },
    }
  );
  if (!user) {
    throw new BadRequestException("This reset link is invalid or has expired");
  }
};
