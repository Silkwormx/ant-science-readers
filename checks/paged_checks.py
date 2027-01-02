"""Navigate compact pages and unit accordions before interacting in browser checks."""
import functools
import json
import re
from playwright.sync_api import Locator, Error

PREPARE = r"""e => {
 if (!window.ASR_FIT) return false;
 ASR_FIT.refresh();
 const next = document.querySelector('.lesson-page-next');
 if (e.closest('.lesson-footer') && e.classList.contains('lesson-action-inactive') &&
     next && !next.classList.contains('lesson-action-inactive')) return 'next';
 if (e.closest('.fit-content')) ASR_FIT.reveal(e);
 return false;
}"""

def install():
    if getattr(Locator, "_paged_checks", False):
        return
    Locator._paged_checks = True
    for name in ("click", "tap", "fill", "scroll_into_view_if_needed"):
        original = getattr(Locator, name)

        def make(original, name):
            @functools.wraps(original)
            def wrapped(self, *args, **kwargs):
                locator = self
                try:
                    # Role locators exclude actions that appear only on the last page.
                    if self.count() == 0:
                        selector = repr(self)
                        match = re.search(r'internal:role=button\[name=(".*?")i?\]', selector)
                        if match:
                            wanted = json.loads(match.group(1)).lower()
                            for _ in range(200):
                                hidden = self.page.locator(".lesson-footer button.lesson-action-inactive").evaluate_all(
                                    "(els, name) => els.some(e => !e.hidden && e.textContent.trim().toLowerCase() === name)", wanted)
                                next_page = self.page.locator(".lesson-page-next")
                                if not hidden or not next_page.is_visible():
                                    break
                                original_click(next_page)
                    # Keep original errors and waiting behavior for missing or ambiguous elements.
                    if self.count() == 1:
                        accordion = self.locator('xpath=ancestor::*[contains(concat(" ", normalize-space(@class), " "), " unit-accordion ")]')
                        if accordion.count() == 1:
                            toggle = accordion.locator(".unit-accordion-toggle")
                            inside = self.evaluate("""e => {
                              const p=e.closest('.unit-accordion-panel');
                              return !!p && p.hidden;
                            }""")
                            if inside:
                                original_click(toggle)
                        for _ in range(200):
                            result = self.evaluate(PREPARE, timeout=1000)
                            if result != "next":
                                break
                            original_click(self.page.locator(".lesson-page-next"))
                except Error:
                    pass
                return original(locator, *args, **kwargs)
            return wrapped

        globals_name = name
        if name == "click":
            original_click = original
        setattr(Locator, name, make(original, name))
