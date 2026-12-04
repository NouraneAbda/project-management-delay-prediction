import mongoose, { Document, Schema } from "mongoose";
import { compareValue, hashValue } from "../utils/bcrypt";
import bcrypt from "bcrypt";
import { RoleType } from "../enums/role.enum";

export interface UserDocument extends Document {
  name: string;
  email: string;
  password?: string;
  phoneNumber: Number;
  profilePicture: string | null;
  isActive: boolean;
  isAdminApp: boolean;
  resetToken?: string;
  resetTokenExpiration?: Date;
  passwordChangedAt?: Date;
  lastLogin: Date | null;
  createdAt: Date;
  updatedAt: Date;
  currentWorkspace: mongoose.Types.ObjectId | null;
  role: RoleType;
  comparePassword(value: string): Promise<boolean>;
  omitPassword(): Omit<UserDocument, "password">;
}

const userSchema = new Schema<UserDocument>(
  {
    name: {
      type: String,
      required: false,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: { type: String, select: true },
    profilePicture: {
      type: String,
      default: null,
    },
    role: {
      type: Schema.Types.Mixed,
      enum: ["OWNERAPP", "OWNER", "ADMIN", "MEMBER"],
      default: "MEMBER",
    },
    isAdminApp: {
      type: Boolean,
      default: false,
    },
    resetToken: { type: String, select: false },
    resetTokenExpiration: { type: Date, select: false },
    passwordChangedAt: { type: Date },
    currentWorkspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Workspace",
    },
    isActive: { type: Boolean, default: true },
    lastLogin: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    // Only hash if the password is not already hashed
    if (this.password && !this.password.startsWith("$2b$")) {
      this.password = await hashValue(this.password);
    }
  }
  next();
});

userSchema.methods.omitPassword = function (): Omit<UserDocument, "password"> {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

// Only keep ONE comparePassword method!
userSchema.methods.comparePassword = async function (
  candidatePassword: string
) {
  return bcrypt.compare(candidatePassword, this.password);
};

const UserModel = mongoose.model<UserDocument>("User", userSchema);
export default UserModel;
