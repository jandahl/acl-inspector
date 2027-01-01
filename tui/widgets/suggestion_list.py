from __future__ import annotations
"""ACL result formatting on the shared suggestion widget."""
from rich.text import Text
from singularity_core.widgets import SuggestionList as CoreSuggestionList


class SuggestionList(CoreSuggestionList):
    def _format_result(self, result: Dict[str, Any], is_selected: bool) -> Text:
        """Format a single result for display."""
        name = result.get("name", "Unknown")
        obj_type = result.get("type", "unknown")
        detail = result.get("detail", "")
        source_file = result.get("source_file", "")
        vdom = result.get("vdom") or ""

        # Type badge colors
        type_colors = {
            "object": "cyan",
            "group": "blue",
            "acl": "magenta",
            "literal": "yellow",
            "context": "green",
            "vdom": "green",
            "config": "white",
        }
        type_color = type_colors.get(obj_type, "white")

        # Build formatted text
        text = Text()

        # Selection indicator
        if is_selected:
            text.append("▶ ", style="bold yellow")
        else:
            text.append("  ")

        # Name
        text.append(f"{name:30s}", style="bold")

        # Type badge
        text.append(f"[{obj_type:8s}]", style=type_color)

        # Source file (if available and multi-config mode)
        if source_file:
            text.append(f" [{source_file}]", style="dim italic")

        # VDOM column (FortiGate multi-VDOM awareness)
        if vdom:
            text.append(f"  [{vdom}]", style="green")

        # Detail
        if detail:
            text.append(f"  {detail}", style="dim")

        return text
