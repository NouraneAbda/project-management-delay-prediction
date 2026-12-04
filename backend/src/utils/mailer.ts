import nodemailer from "nodemailer";

// Email is optional: password reset stays unavailable until these are set.
export const isMailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.MAIL_FROM);

export const sendMail = async (to: string, subject: string, text: string) => {
  const host = process.env.SMTP_HOST!;
  const port = Number(process.env.SMTP_PORT || 587);
  const transport = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    // Never send a reset link over an unencrypted connection to a remote server.
    requireTLS: port !== 465 && !["localhost", "127.0.0.1"].includes(host),
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
  await transport.sendMail({ from: process.env.MAIL_FROM, to, subject, text });
};
