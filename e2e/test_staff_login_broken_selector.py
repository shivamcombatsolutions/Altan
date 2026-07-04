"""Real Playwright test with a genuine broken selector — the test author
assumed the login inputs have name="email"/"password" attributes (a
reasonable assumption for a React Hook Form pattern used elsewhere in
this repo, e.g. StaffLoginView), but the actual rendered component
(CustomerAccessCard.tsx) uses plain MUI TextFields with no name attr.
This reproduces a genuine, unintentional "broken selector" failure."""
from playwright.sync_api import sync_playwright, expect

BASE_URL = "http://localhost:5173"


def test_login_broken_selector():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        page = browser.new_page()
        page.goto(f"{BASE_URL}/", wait_until="domcontentloaded")

        email_input = page.locator('input[name="email"]')
        expect(email_input).to_be_visible(timeout=10000)

        browser.close()


if __name__ == "__main__":
    test_login_broken_selector()
