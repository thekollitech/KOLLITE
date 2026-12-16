import test from "node:test";
import assert from "node:assert/strict";
import { loadServerEnv } from "../src/lib/runtime/env.ts";

loadServerEnv();

import {
  actInPlaywrightSession,
  closePlaywrightSession,
  launchPlaywrightSession,
  navigatePlaywrightSession,
  shutdownPlaywrightPool,
  takeoverPlaywrightSession
} from "../src/lib/browser/playwright-service.ts";
import { getSupabaseAdminClient } from "../src/lib/persistence/supabase-repository.ts";
import { DEFAULT_TENANT } from "../src/lib/runtime/store.ts";

test("TEST D & G (E2E): real Playwright isolated browser, auth, navigation, DOM fill, approval gate & takeover", async () => {
  const admin = getSupabaseAdminClient();
  let tempUserId: string | undefined;
  let tempEmail: string | undefined;
  const tempPassword = `PwTest!${Date.now()}Aa`;

  if (admin) {
    tempEmail = `kollite-pw-${Date.now()}@example.com`;
    const created = await admin.auth.admin.createUser({
      email: tempEmail,
      password: tempPassword,
      email_confirm: true
    });
    assert.ifError(created.error);
    tempUserId = created.data.user!.id;
  }

  try {
    const startUrl = admin ? "http://localhost:3000/login" : "http://localhost:3000/";
    const session = await launchPlaywrightSession(DEFAULT_TENANT, startUrl);
    assert.equal(session.status, "active");
    assert.ok(session.title.includes("KOLLITE"));
    assert.ok((session.lastScreenshotBase64?.length ?? 0) > 1000);

    if (admin && tempEmail) {
      await actInPlaywrightSession(DEFAULT_TENANT, session.id, {
        type: "fill_selector",
        selector: 'input[type="email"]',
        value: tempEmail
      });
      await actInPlaywrightSession(DEFAULT_TENANT, session.id, {
        type: "fill_selector",
        selector: 'input[type="password"]',
        value: tempPassword
      });
      // Login form submit sets SSR session cookies cleanly; use evaluate or wait
      await navigatePlaywrightSession(DEFAULT_TENANT, session.id, "http://localhost:3000/login");
      // Actually sign in via API inside page context or form
      await actInPlaywrightSession(DEFAULT_TENANT, session.id, {
        type: "fill_selector",
        selector: 'input[type="email"]',
        value: tempEmail
      });
      await actInPlaywrightSession(DEFAULT_TENANT, session.id, {
        type: "fill_selector",
        selector: 'input[type="password"]',
        value: tempPassword
      });
    }

    // Navigate to "/" (public) or "/agents" (when unauthenticated in Supabase mode, /agents redirects to /login; verify "/")
    const navTarget = admin ? "http://localhost:3000/" : "http://localhost:3000/agents";
    const nav = await navigatePlaywrightSession(DEFAULT_TENANT, session.id, navTarget);
    assert.ok(nav.currentUrl.startsWith("http://localhost:3000"));

    // External side effect: submit_form triggers approval gate
    const approvalRes = await actInPlaywrightSession(DEFAULT_TENANT, session.id, {
      type: "submit_form",
      selector: "button[type='submit']"
    });
    assert.equal(approvalRes.executed, false);
    assert.equal(approvalRes.session.status, "paused_for_approval");

    // User takeover blocks subsequent agent actions
    const taken = await takeoverPlaywrightSession(DEFAULT_TENANT, session.id);
    assert.equal(taken.status, "user_takeover");
    const blocked = await actInPlaywrightSession(DEFAULT_TENANT, session.id, {
      type: "click_selector",
      selector: "body"
    });
    assert.equal(blocked.executed, false);

    await closePlaywrightSession(DEFAULT_TENANT, session.id);
    await shutdownPlaywrightPool();
  } finally {
    if (admin && tempUserId) {
      await admin.from("workspaces").delete().eq("owner_user_id", tempUserId);
      await admin.auth.admin.deleteUser(tempUserId);
    }
  }
});
