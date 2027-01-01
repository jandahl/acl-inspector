"""Exercise the shared UI with synthetic records and no configuration files."""
import asyncio
import unittest
from unittest.mock import patch
from textual.screen import ModalScreen
from textual.widgets import Static
from tui.widgets.action_tabs import ActionTabs

from tui.app import SingularityApp
from tui.widgets.detail_view import DetailView


class TestModal(ModalScreen):
    BINDINGS = [("escape", "close", "Close")]

    def compose(self):
        yield Static("Example")

    def action_close(self):
        self.dismiss()


class SharedCoreTests(unittest.TestCase):
    def test_search_select_tab_and_return(self):
        async def exercise():
            item = {"name": "Sample", "type": "object", "detail": "Example"}
            with patch.object(SingularityApp, "_load_config"), \
                 patch.object(SingularityApp, "_apply_caps_to_tabs"), \
                 patch.object(SingularityApp, "_get_object_config", return_value=None), \
                 patch.object(SingularityApp, "_search_objects", return_value=[item]), \
                 patch.object(DetailView, "update_object"):
                app = SingularityApp()
                async with app.run_test(size=(100, 32)) as pilot:
                    await pilot.press("s", "a", "m")
                    await pilot.pause(0.5)
                    await pilot.press("enter", "enter")
                    await pilot.pause()
                    self.assertTrue(app.drill_down_active)
                    self.assertEqual(app.navigation.state["selected"]["id"], "0")
                    app._push_modal_screen(TestModal())
                    await pilot.pause()
                    self.assertEqual(app.navigation.state["screens"], ["TestModal"])
                    await pilot.press("escape")
                    await pilot.pause()
                    self.assertEqual(app.navigation.state["screens"], [])
                    app.query_one(ActionTabs)._select_tab("details")
                    await pilot.pause()
                    self.assertEqual(app.navigation.state["stage"], "workspace")
                    await pilot.press("escape")
                    await pilot.pause()
                    self.assertFalse(app.drill_down_active)
                    self.assertEqual(app.navigation.state["query"], "sam")
        asyncio.run(exercise())


if __name__ == "__main__":
    unittest.main()
