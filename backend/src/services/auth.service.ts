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

export const requestPasswordResetService = async (email: string) => {
  const user = await UserModel.findOne({ email });
  if (!user) {
    // Don't reveal if user exists
    return;
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 hour

  user.resetToken = resetToken;
  user.resetTokenExpiration = resetTokenExpiry;
  await user.save();

  // TODO: Implement email sending service
  // For now, we'll just return the token for testing
  return { resetToken };
};

export const resetPasswordService = async (
  email: string,
  newPassword: string
) => {
  const user = await UserModel.findOne({ email }).select("+password");
  if (!user) {
    throw new BadRequestException("No account found with this email");
  }

  // Update to new password while preserving other fields
  user.password = newPassword;
  user.resetToken = undefined;
  user.resetTokenExpiration = undefined;

  // Save with validation disabled to prevent role validation errors
  await user.save({ validateBeforeSave: false });
  return user.omitPassword();
};
