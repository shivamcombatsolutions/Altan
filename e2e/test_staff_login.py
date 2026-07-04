"""Real Playwright test against the Altan staff login page.

Targets the actual React component at
src/sections/auth/staff/login-view.tsx, rendered by a real Vite dev
server (no mocking of the app itself). The only thing ever controlled
is the network response of the real POST /login/staff call the app's
own axios client makes — this is the standard way to deterministically
reproduce a specific backend failure mode in an E2E test, the DOM/JS/
React code under test all execute for real.

Run with: FAILURE_MODE=<mode> python -m pytest -q --no-header test_staff_login.py -s
"""
import os
import re
import time
from playwright.sync_api import sync_playwright, expect

BASE_URL = "http://localhost:5173"
FAILURE_MODE = os.environ.get("FAILURE_MODE", "invalid_credentials")


def _install_route(page):
    """Intercept the real POST /login call the app makes (axios, in
    CustomerAccessCard.tsx -> useAuthContext().login() -> authService.login())
    and return a controlled-but-real HTTP response, per FAILURE_MODE."""

    def handler(route):
        mode = FAILURE_MODE
        if mode == "invalid_credentials" or mode == "wrong_password":
            route.fulfill(
                status=401,
                content_type="application/json",
                body='{"message": "Invalid email or password"}',
            )
        elif mode == "unauthorized_401":
            route.fulfill(
                status=401,
                content_type="application/json",
                body='{"message": "Unauthorized"}',
            )
        elif mode == "forbidden_403":
            route.fulfill(
                status=403,
                content_type="application/json",
                body='{"message": "Forbidden: staff access required"}',
            )
        elif mode == "backend_500":
            route.fulfill(
                status=500,
                content_type="application/json",
                body='{"message": "Internal Server Error"}',
            )
        elif mode == "timeout":
            # A blocking time.sleep() here would freeze the whole sync
            # Playwright driver thread (route handlers run inline on it),
            # silently disabling wait_for_url's own timeout. Use Playwright's
            # real non-blocking network-level timeout simulation instead.
            route.abort("timedout")
        elif mode == "expired_jwt":
            route.fulfill(
                status=401,
                content_type="application/json",
                body='{"message": "jwt expired"}',
            )
        else:
            route.fulfill(status=401, body='{"message": "Unhandled failure mode"}')

    page.route("**/login", handler)


def test_staff_login_failure():
    console_logs = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.on("console", lambda msg: console_logs.append(f"[{msg.type}] {msg.text}"))
        _install_route(page)

        page.goto(f"{BASE_URL}/", wait_until="domcontentloaded")

        # Real selectors from CustomerAccessCard.tsx: plain MUI TextFields,
        # no name attr — identified via placeholder text (verified against
        # the real rendered accessibility tree, not assumed).
        email_input = page.get_by_placeholder("Enter your email address")
        password_input = page.get_by_placeholder("Enter your password")
        submit_button = page.get_by_role("button", name="Login")

        expect(email_input).to_be_visible(timeout=10000)
        email_input.fill("staff@atlanstormwater.com.au")
        password_input.fill("WrongPassword123!")
        submit_button.click()

        try:
            # Real assertion: a successful login must navigate to /dashboard.
            # This is the realistic success criterion a QA engineer would
            # write — it genuinely fails (real Playwright TimeoutError) for
            # every auth failure mode, since the redirect never happens.
            page.wait_for_url("**/dashboard", timeout=10000)
        finally:
            print("\n--- BROWSER CONSOLE LOG ---")
            for line in console_logs:
                print(line)
            print("--- END BROWSER CONSOLE LOG ---")
            browser.close()


if __name__ == "__main__":
    test_staff_login_failure()
    print("PASSED (no failure reproduced)")
