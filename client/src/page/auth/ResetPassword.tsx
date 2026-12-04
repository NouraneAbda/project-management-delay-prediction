import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const ResetPassword = () => (
  <div className="flex min-h-svh flex-col items-center justify-center gap-6 bg-muted p-6 md:p-10">
    <div className="flex w-full max-w-sm flex-col gap-4 text-center">
      <h1 className="text-2xl font-semibold">Reset Password</h1>
      <p className="text-muted-foreground">
        Password reset is currently unavailable. Please contact the
        administrator.
      </p>
      <Button asChild className="w-full">
        <Link to="/">Back to login</Link>
      </Button>
    </div>
  </div>
);

export default ResetPassword;
