import { expect, test } from "@playwright/test";
import { DatabaseSync } from "node:sqlite";

const bodies: string[] = [];
test.afterEach(() => {
  const database = new DatabaseSync("data/comments.db");
  try {
    database.exec("PRAGMA busy_timeout = 5000");
    for (const body of [...bodies].reverse()) database.prepare("DELETE FROM comments WHERE body = ?").run(body);
  } finally { database.close(); bodies.length = 0; }
});

test("restored API saves comments and replies, returns counts, and rejects cross-context replies", async ({ request }) => {
  const marker = `Restoration API ${Date.now()}-${Math.random()}`;
  const context = { articleId: marker, readingMode: "researcher", contextType: "paragraph", contextId: "paragraph-methods-4" };
  const rootBody = `${marker} root`, replyBody = `${marker} reply`;
  bodies.push(rootBody, replyBody);
  const posted = await request.post("/api/comments", { data: { ...context, author: "Restoration tester", body: rootBody, parentId: null } });
  expect(posted.status()).toBe(201);
  const root = await posted.json();
  const replied = await request.post("/api/comments", { data: { ...context, author: "Reply tester", body: replyBody, parentId: root.id } });
  expect(replied.status()).toBe(201);
  const query = new URLSearchParams(context).toString();
  const thread = await (await request.get(`/api/comments?${query}`)).json();
  expect(thread.map((item: { body: string }) => item.body)).toEqual([rootBody, replyBody]);
  expect(thread[1].parentId).toBe(root.id);
  const counts = await (await request.get(`/api/comments?${query}&counts=true`)).json();
  expect(counts).toEqual([{ contextId: context.contextId, count: 2 }]);
  for (const change of [{ contextId: "paragraph-abstract-1" }, { readingMode: "public" }, { articleId: `${marker}-other` }]) {
    const response = await request.post("/api/comments", { data: { ...context, ...change, author: "Wrong context", body: "Must be rejected", parentId: root.id } });
    expect(response.status()).toBe(400);
  }
  expect((await request.post("/api/comments", { data: { ...context, author: "", body: "Missing author" } })).status()).toBe(400);
  expect((await request.post("/api/comments", { data: { ...context, contextType: "invalid", author: "Tester", body: "Invalid context" } })).status()).toBe(400);
  expect((await (await request.get(`/api/comments?${query}`)).json()).length).toBe(2);
});

test("Public comments and replies remain visible after reloading the restored application", async ({ page }) => {
  const marker = `Restoration UI ${Date.now()}-${Math.random()}`;
  const question = `${marker} question`, answer = `${marker} answer`;
  bodies.push(question, answer);
  await page.goto("/article/joining-inconel-718-grcop42?view=public#discussion");
  const discussion = page.locator('.discussion[data-context="article:main"]');
  await discussion.getByLabel(/Display name/).fill("Archive reader");
  await discussion.getByLabel("Contribution").fill(question);
  await discussion.getByRole("button", { name: "Join the discussion", exact: true }).click();
  const root = discussion.locator(".comment").filter({ has: page.getByText(question, { exact: true }) }).first();
  await expect(root.getByText(question, { exact: true })).toBeVisible();
  await root.getByRole("button", { name: "Reply", exact: true }).click();
  await root.getByLabel(/Display name/).fill("Archive respondent");
  await root.getByLabel("Contribution").fill(answer);
  await root.getByRole("button", { name: "Post reply", exact: true }).click();
  await expect(root.getByText(answer, { exact: true })).toBeVisible();
  await page.reload();
  await expect(discussion.getByText(question, { exact: true })).toBeVisible();
  await expect(discussion.getByText(answer, { exact: true })).toBeVisible();
  await expect(discussion.locator(".comment .comment").filter({ hasText: answer })).toHaveCount(1);
});
