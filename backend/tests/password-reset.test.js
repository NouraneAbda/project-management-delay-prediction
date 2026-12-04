// Password reset tests with a fake mail server. Use a test database, and start the
// backend with SMTP_HOST=127.0.0.1 SMTP_PORT=2525 MAIL_FROM=no-reply@example.test
// then run:  npm run test:reset
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");
const net = require("net");

const BASE = process.env.TEST_API_URL || "http://localhost:8000/api";
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(BASE)) {
  throw new Error("Refusing to run against a server that is not local");
}

const inbox = [];
const mailServer = net.createServer((socket) => {
  let buffer = "";
  let inData = false;
  socket.write("220 test\r\n");
  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    for (;;) {
      const end = buffer.indexOf(inData ? "\r\n.\r\n" : "\r\n");
      if (end < 0) return;
      const part = buffer.slice(0, end);
      buffer = buffer.slice(end + (inData ? 5 : 2));
      if (inData) {
        // Undo quoted-printable encoding
        inbox.push(part.replace(/=\r\n/g, "").replace(/=([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))));
        inData = false;
        socket.write("250 ok\r\n");
      } else if (/^DATA/i.test(part)) {
        inData = true;
        socket.write("354 go\r\n");
      } else if (/^QUIT/i.test(part)) {
        socket.end("221 bye\r\n");
      } else {
        socket.write("250 ok\r\n");
      }
    }
  });
});

async function call(path, body, cookie = "") {
  const res = await fetch(BASE + path, {
    method: body ? "POST" : "GET",
    headers: { "Content-Type": "application/json", cookie },
    body: body && JSON.stringify(body),
  });
  return {
    status: res.status,
    cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "),
    data: await res.json().catch(() => ({})),
  };
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

test("password reset by emailed link", async (t) => {
  await new Promise((r) => mailServer.listen(2525, "127.0.0.1", r));
  t.after(() => mailServer.close());

  const email = `r.${crypto.randomBytes(6).toString("hex")}@example.test`;
  const oldPassword = `Aa1!${crypto.randomBytes(12).toString("hex")}`;
  const newPassword = `Bb2!${crypto.randomBytes(12).toString("hex")}`;
  assert.strictEqual((await call("/auth/register", { name: "Reset", email, password: oldPassword })).status, 201);
  const session = await call("/auth/login", { email, password: oldPassword });
  assert.strictEqual((await call("/user/current", null, session.cookie)).status, 200);

  const unknown = await call("/auth/forgot-password", { email: `nobody.${email}` });
  const known = await call("/auth/forgot-password", { email });
  assert.strictEqual(known.status, 200, "is the backend started with the test mail settings?");
  assert.deepStrictEqual(known.data, unknown.data, "answers must not reveal which accounts exist");
  await call("/auth/forgot-password", { email }); // repeated at once: no second email
  await wait(1500);
  assert.strictEqual(inbox.length, 1);
  assert.ok(!JSON.stringify(known.data).includes("token="));
  const token = inbox[0].match(/#token=([0-9a-f]{64})/)[1];

  const body = { token, newPassword, confirmPassword: newPassword };
  const wrong = { ...body, token: "0".repeat(64) };
  assert.strictEqual((await call("/auth/reset-password", wrong)).status, 400);
  assert.strictEqual((await call("/auth/reset-password", { email, newPassword, confirmPassword: newPassword })).status, 400);
  const weak = { token, newPassword: "short", confirmPassword: "short" };
  assert.strictEqual((await call("/auth/reset-password", weak)).status, 400);

  assert.strictEqual((await call("/auth/reset-password", body)).status, 200);
  assert.strictEqual((await call("/auth/reset-password", body)).status, 400, "a link works once");
  assert.notStrictEqual((await call("/auth/login", { email, password: oldPassword })).status, 200);
  assert.strictEqual((await call("/auth/login", { email, password: newPassword })).status, 200);
  assert.strictEqual((await call("/user/current", null, session.cookie)).status, 401, "old sessions end");
});
