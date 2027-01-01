"""ACL capabilities for the shared action tab widget."""
from common.vendor_caps import supports_feature
from singularity_core.widgets import ActionTabs as CoreActionTabs


class ActionTabs(CoreActionTabs):
    def __init__(self, **kwargs):
        super().__init__([
            {"id": "details", "label": "Details"},
            {"id": "inspect", "label": "Inspect", "requires": "inspect"},
            {"id": "compare", "label": "Compare", "requires": "compare"},
            {"id": "acls", "label": "Used in ACLs"},
            {"id": "path", "label": "Path Check", "requires": "packet"},
        ], **kwargs)

    def apply_vendor_caps(self, caps):
        if not caps:
            return
        self.set_allowed([tab["id"] for tab in self.tabs
                          if not tab.get("requires") or supports_feature(caps.name, tab["requires"])])
