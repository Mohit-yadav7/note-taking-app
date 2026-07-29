/**
 * High-Concurrency Race Condition Test Script for VaultNote
 * Tests atomic consumption of one-time share links under sub-millisecond parallel requests.
 */

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

async function runRaceConditionTest() {
  console.log("=== VaultNote Race Condition Test Suite ===");
  console.log(`Connecting to server at ${BASE_URL}...`);

  // Step 1: Register or Login test user
  const email = `race_test_${Date.now()}@example.com`;
  const registerRes = await fetch(`${BASE_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: "Race Tester", email, password: "testpassword123" }),
  });

  const authData = await registerRes.json();
  const token = authData.token;

  if (!token) {
    console.error("❌ Failed to authenticate test user:", authData);
    process.exit(1);
  }

  // Step 2: Create a ONE_TIME public share note
  const noteRes = await fetch(`${BASE_URL}/api/notes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      title: "Race Condition Secret Note",
      content: "Top secret content payload for race test",
      shareType: "ONE_TIME",
      accessType: "PUBLIC",
    }),
  });

  const noteData = await noteRes.json();
  const shareToken = noteData.shareLink?.token;

  if (!shareToken) {
    console.error("❌ Failed to create one-time share note:", noteData);
    process.exit(1);
  }

  console.log(`✅ Note created! Share token: ${shareToken}`);
  console.log("🚀 Launching 10 SIMULTANEOUS parallel GET requests to /api/share/" + shareToken + "...");

  // Step 3: Send 10 concurrent requests simultaneously using Promise.all
  const CONCURRENCY_COUNT = 10;
  const requests = Array.from({ length: CONCURRENCY_COUNT }).map(() =>
    fetch(`${BASE_URL}/api/share/${shareToken}`).then(async (res) => ({
      status: res.status,
      data: await res.json(),
    }))
  );

  const results = await Promise.all(requests);

  let successCount = 0;
  let usedCount = 0;
  let otherCount = 0;

  results.forEach((r, idx) => {
    if (r.status === 200 && r.data.status === "SUCCESS") {
      successCount++;
      console.log(` Request #${idx + 1}: 200 OK (View Count: ${r.data.viewCount})`);
    } else if (r.status === 410 && r.data.status === "USED") {
      usedCount++;
      console.log(` Request #${idx + 1}: 410 GONE (${r.data.error})`);
    } else {
      otherCount++;
      console.log(` Request #${idx + 1}: ${r.status}`, r.data);
    }
  });

  console.log("\n=== Concurrency Audit Summary ===");
  console.log(`Total Parallel Requests: ${CONCURRENCY_COUNT}`);
  console.log(`Successful Unlocks:       ${successCount}`);
  console.log(`Rejected (Already Used):  ${usedCount}`);

  if (successCount === 1 && usedCount === CONCURRENCY_COUNT - 1) {
    console.log("\n🎉 TEST PASSED: Database atomic transactions prevented race conditions completely! Only 1 request claimed the note.");
  } else {
    console.error("\n❌ TEST FAILED: Double-spend detected or incorrect concurrency handling!");
    process.exit(1);
  }
}

runRaceConditionTest().catch((err) => {
  console.error("Error executing test script:", err);
  process.exit(1);
});
