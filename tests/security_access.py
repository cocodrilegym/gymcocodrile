"""Live security regression checks; prepare with lovable auth-session --create-test-user.

Run: python3 tests/security_access.py
Only run with a temporary test account: the password check attempts a change.
"""
import asyncio
import uuid
from pathlib import Path

from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context


async def test_notification_owner_only(context, base, headers, user_id):
    row_id = str(uuid.uuid4())
    row = {"id": row_id, "user_id": user_id, "kind": "security_test", "title": "Security regression"}
    response = await context.request.post(
        f"{base}/rest/v1/notifications", headers=headers, data=row
    )
    assert response.status == 201, "Owner must be allowed to create a notification"
    try:
        read = await context.request.get(
            f"{base}/rest/v1/notifications?id=eq.{row_id}&select=id,user_id", headers=headers
        )
        assert await read.json() == [{"id": row_id, "user_id": user_id}]
        denied = await context.request.post(
            f"{base}/rest/v1/notifications", headers=headers,
            data={**row, "id": str(uuid.uuid4()), "user_id": str(uuid.uuid4())},
        )
        assert denied.status == 403, "Writing another user's notification must be denied"
        assert (await denied.json()).get("code") == "42501", "Denial must come from access protection"
    finally:
        cleanup = await context.request.delete(
            f"{base}/rest/v1/notifications?id=eq.{row_id}", headers=headers
        )
        assert cleanup.status == 204
    print("PASS: notification owner can write/read; cross-user insertion denied")


async def test_leaked_password_rejected(context, base, headers):
    response = await context.request.put(
        f"{base}/auth/v1/user", headers=headers, data={"password": "Test123456"}
    )
    assert response.status == 422, "Known leaked password must be rejected"
    result = await response.json()
    assert result.get("error_code") == "weak_password"
    assert "pwned" in result.get("weak_password", {}).get("reasons", [])
    print("PASS: known leaked password rejected on password change")


async def main():
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        async with page.expect_request(lambda request: "/rest/v1/profiles" in request.url) as captured:
            await page.goto("http://localhost:8080/inicio", wait_until="networkidle")
        await page.get_by_text("Hola,", exact=False).first.wait_for()
        request = await captured.value
        request_headers = await request.all_headers()
        headers = {key: request_headers[key] for key in ("authorization", "apikey")}
        base = request.url.split("/rest/v1/")[0]
        user = await context.request.get(f"{base}/auth/v1/user", headers=headers)
        assert user.status == 200
        identity = await user.json()
        assert identity.get("email", "").startswith("agent-test+"), "Use a temporary test account only"
        await test_notification_owner_only(context, base, headers, identity["id"])
        await test_leaked_password_rejected(context, base, headers)
        output = Path("/tmp/browser/security_access")
        output.mkdir(parents=True, exist_ok=True)
        await page.screenshot(path=str(output / "signed_in.png"))
        print("PASS: signed-in dashboard remains available")
        await browser.close()


if __name__ == "__main__":
    asyncio.run(main())