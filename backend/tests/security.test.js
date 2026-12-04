// API security tests. They create throwaway accounts, so run them only against a
// local server that uses a test database:  npm run test:security
const test = require("node:test");
const assert = require("node:assert");
const crypto = require("crypto");

const BASE = process.env.TEST_API_URL || "http://localhost:8000/api";
if (!/^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(BASE)) {
  throw new Error("Refusing to run against a server that is not local");
}
const password = `Aa1!${crypto.randomBytes(12).toString("hex")}`;

async function call(method, path, { body, cookie = "" } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", cookie },
    body: body && JSON.stringify(body),
  });
  return {
    status: res.status,
    cookie: res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "),
    data: await res.json().catch(() => ({})),
  };
}

async function newUser(extra = {}) {
  const email = `t.${crypto.randomBytes(6).toString("hex")}@example.test`;
  const body = { name: "Test", email, password, ...extra };
  assert.strictEqual((await call("POST", "/auth/register", { body })).status, 201);
  const login = await call("POST", "/auth/login", { body: { email, password } });
  assert.strictEqual(login.status, 200);
  const me = await call("GET", "/user/current", { cookie: login.cookie });
  const ws = me.data.user.currentWorkspace;
  return { email, cookie: login.cookie, user: me.data.user, workspace: String(ws?._id ?? ws) };
}

const denied = (status) => assert.ok([401, 403, 404].includes(status), `got ${status}`);

test("requests without a session are refused", async () => {
  assert.strictEqual((await call("GET", "/user/current")).status, 401);
});

test("public sign-up cannot create a platform owner", async () => {
  const u = await newUser({ isAdminApp: true });
  assert.strictEqual(u.user.role, "MEMBER");
  const id = "000000000000000000000000";
  for (const [method, path] of [
    ...["workspaces", "projects", "projects/charts", "users", "members", "admins", "owners", "ai/forecast"]
      .map((p) => ["GET", p]),
    ["DELETE", `projects/${id}`],
    ["DELETE", `users/${id}`],
  ]) {
    const res = await call(method, `/ownerapp/${path}`, { cookie: u.cookie });
    assert.ok([401, 403].includes(res.status), `${method} ${path} gave ${res.status}`);
  }
});

test("a password cannot be reset from an email address alone", async () => {
  const u = await newUser();
  const reset = await call("POST", "/auth/reset-password", {
    body: { email: u.email, newPassword: "Changed-By-Test-1!" },
  });
  // 400 when email is configured, 503 when it is not
  assert.ok([400, 503].includes(reset.status), `got ${reset.status}`);
  assert.strictEqual((await call("POST", "/auth/login", { body: { email: u.email, password } })).status, 200);
});

test("a user cannot read another user's workspace", async () => {
  const owner = await newUser();
  const other = await newUser();
  for (const path of [
    `/task/workspace/${owner.workspace}/all`,
    `/project/workspace/${owner.workspace}/all`,
    `/workspace/analytics/${owner.workspace}`,
    `/member/workspace/${owner.workspace}/my-role`,
  ]) {
    const res = await call("GET", path, { cookie: other.cookie });
    assert.ok([401, 403, 404].includes(res.status), `${path.replace(owner.workspace, ":id")} gave ${res.status}`);
  }
});

// Regression test: a second model once added a unique index to the projects
// collection, so only one project could exist in the whole database.
test("two different workspaces can each create a project", async () => {
  const day = new Date().toISOString();
  for (const name of ["First", "Second"]) {
    const u = await newUser();
    const res = await call("POST", `/project/workspace/${u.workspace}/create`, {
      cookie: u.cookie,
      body: { name, segmentationclient: "x", objectives: "x", methodology: "x", budget: 1, startDate: day,
        dueDate: day, phase1: "x", phase2: "x", phase3: "x", phase4: "x" },
    });
    assert.strictEqual(res.status, 201, JSON.stringify(res.data));
  }
});
