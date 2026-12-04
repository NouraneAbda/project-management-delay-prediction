import { FormEvent, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { forgotPasswordMutationFn, resetPasswordMutationFn } from "@/lib/api";

// Without a token: ask for a link. With the token from the email: set a password.
const ResetPassword = () => {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get("token");
  const [email, setEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { mutate, data, error, isPending } = useMutation({
    mutationFn: () =>
      token
        ? resetPasswordMutationFn({ token, newPassword, confirmPassword })
        : forgotPasswordMutationFn({ email }),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutate();
  };

  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-muted p-6 md:p-10">
      <form onSubmit={submit} className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-center text-2xl font-semibold">Reset password</h1>
        {data ? (
          <p role="status" className="text-center">{data.message}</p>
        ) : token ? (
          <>
            <Input type="password" required autoComplete="new-password" aria-label="New password"
              placeholder="New password" value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)} />
            <Input type="password" required autoComplete="new-password" aria-label="Confirm password"
              placeholder="Confirm password" value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)} />
            <p className="text-sm text-muted-foreground">
              At least 8 characters, with upper and lower case letters, a number and a symbol.
            </p>
          </>
        ) : (
          <Input type="email" required autoComplete="email" aria-label="Email"
            placeholder="Your email" value={email}
            onChange={(e) => setEmail(e.target.value)} />
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {/* Show the specific validation message when the server sends one */}
            {(error as { response?: { data?: { errors?: { message: string }[] } } })
              .response?.data?.errors?.[0]?.message ?? error.message}
          </p>
        )}
        {!data && (
          <Button type="submit" disabled={isPending}>
            {token ? "Change password" : "Send reset link"}
          </Button>
        )}
        <Button asChild variant="link">
          <Link to="/">Back to login</Link>
        </Button>
      </form>
    </div>
  );
};

export default ResetPassword;
