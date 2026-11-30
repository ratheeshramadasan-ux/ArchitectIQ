import re

SCREENSHOT_ACTIVITIES = '''
    # -------------------------------------------------------------------------
    # 20. SCREENSHOT & SCREEN CAPTURE
    # -------------------------------------------------------------------------
    ActivityContract(
        id="SCREEN_CAPTURE_FULL",
        name="Capture Full Screen",
        category="Screenshot & Screen Capture",
        icon="Monitor",
        description="Capture the entire desktop display or a selected monitor, with optional auto-save, DPI scaling, and PII masking.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.fullscreen",
        inputs=[
            {"name": "monitor_index", "type": "integer", "description": "Display monitor index (0 for primary)"},
        ],
        outputs=[
            {"name": "screenshot_bytes", "type": "binary", "description": "Raw image byte stream or base64 data"},
            {"name": "artifact_id", "type": "string", "description": "Unique execution evidence artifact ID"},
            {"name": "image_uri", "type": "string", "description": "Resolved storage URI or local file path"},
            {"name": "dimensions", "type": "object", "description": "Resolution width, height, and color depth"},
            {"name": "status", "type": "string", "description": "Capture outcome status (CAPTURED/FAILED)"},
            {"name": "pii_masked_count", "type": "integer", "description": "Number of sensitive PII regions redacted"},
        ],
        properties=[
            PropertyFieldSpec(name="monitor_index", label="Monitor Selection", type="select", default_value="0", options=[{"label": "Primary Monitor (Display 1)", "value": "0"}, {"label": "Secondary Monitor (Display 2)", "value": "1"}, {"label": "All Monitors (Virtual Desktop)", "value": "-1"}]),
            PropertyFieldSpec(name="include_cursor", label="Include Mouse Cursor", type="boolean", default_value=False),
            PropertyFieldSpec(name="mask_pii", label="Mask PII & Sensitive Secrets", type="boolean", default_value=True),
            PropertyFieldSpec(name="auto_save", label="Auto-Save Screenshot", type="boolean", default_value=False),
            PropertyFieldSpec(name="output_format", label="Output Format", type="select", default_value="PNG", options=[{"label": "PNG (Lossless)", "value": "PNG"}, {"label": "JPEG (Compressed)", "value": "JPEG"}, {"label": "WebP (Modern Web)", "value": "WebP"}]),
            PropertyFieldSpec(name="file_path", label="Auto-Save File Path", type="string", default_value="screenshots/fullscreen_{timestamp}.png"),
            PropertyFieldSpec(name="retention_days", label="Retention Policy (Days)", type="number", default_value=30),
            PropertyFieldSpec(name="audit_logging", label="Enable Evidence Audit Trail", type="boolean", default_value=True),
        ],
        governance_tags=["screenshot", "screen_capture", "desktop", "evidence", "pii_masking"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_ACTIVE_WINDOW",
        name="Capture Active Window",
        category="Screenshot & Screen Capture",
        icon="AppWindow",
        description="Capture the currently focused foreground application window with automated border framing and title resolution.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.active_window",
        inputs=[],
        outputs=[
            {"name": "window_title", "type": "string", "description": "Active window title bar text"},
            {"name": "process_name", "type": "string", "description": "Owning process executable name"},
            {"name": "artifact_id", "type": "string", "description": "Evidence artifact reference identifier"},
            {"name": "image_uri", "type": "string", "description": "Image artifact storage URI"},
            {"name": "dimensions", "type": "object", "description": "Window dimensions (width, height, x, y)"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="bring_to_foreground", label="Bring Target to Foreground", type="boolean", default_value=True),
            PropertyFieldSpec(name="mask_pii", label="Mask PII & Secrets", type="boolean", default_value=True),
            PropertyFieldSpec(name="auto_save", label="Auto-Save Screenshot", type="boolean", default_value=False),
            PropertyFieldSpec(name="output_format", label="Output Format", type="select", default_value="PNG", options=[{"label": "PNG", "value": "PNG"}, {"label": "JPEG", "value": "JPEG"}, {"label": "WebP", "value": "WebP"}]),
            PropertyFieldSpec(name="file_path", label="Destination File Path", type="string", default_value="screenshots/active_win_{timestamp}.png"),
        ],
        governance_tags=["screenshot", "window", "desktop", "evidence"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_APP_WINDOW",
        name="Capture Application Window",
        category="Screenshot & Screen Capture",
        icon="Layout",
        description="Capture a specific target application window by window title regex, executable name, or window handle (HWND).",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.app_window",
        inputs=[
            {"name": "window_handle", "type": "string", "description": "Target window handle / HWND (optional)"},
        ],
        outputs=[
            {"name": "window_title", "type": "string", "description": "Matched window title"},
            {"name": "process_id", "type": "integer", "description": "Operating system process ID (PID)"},
            {"name": "artifact_id", "type": "string", "description": "Saved artifact ID"},
            {"name": "image_uri", "type": "string", "description": "Artifact storage URI"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="selector_type", label="Target Identification Mode", type="select", default_value="WINDOW_TITLE", options=[{"label": "Window Title / Regex", "value": "WINDOW_TITLE"}, {"label": "Process Executable Name", "value": "PROCESS_NAME"}, {"label": "Window Handle (HWND)", "value": "WINDOW_HANDLE"}]),
            PropertyFieldSpec(name="window_title", label="Window Title / Wildcard", type="string", default_value="Claims Processing*"),
            PropertyFieldSpec(name="process_name", label="Process Name (.exe)", type="string", default_value="claims_portal.exe"),
            PropertyFieldSpec(name="mask_pii", label="Redact PII & Secret Data", type="boolean", default_value=True),
            PropertyFieldSpec(name="auto_save", label="Auto-Save Screenshot", type="boolean", default_value=False),
            PropertyFieldSpec(name="file_path", label="Target File Path", type="string", default_value="screenshots/app_{timestamp}.png"),
        ],
        governance_tags=["screenshot", "application", "window_manager", "evidence"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_REGION",
        name="Capture Region",
        category="Screenshot & Screen Capture",
        icon="Crop",
        description="Capture a specified rectangular bounding box screen area (X, Y, Width, Height) with coordinate scaling.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.region",
        inputs=[
            {"name": "region_box", "type": "object", "description": "Bounding box coordinates {x, y, width, height}"},
        ],
        outputs=[
            {"name": "artifact_id", "type": "string", "description": "Captured region artifact identifier"},
            {"name": "image_uri", "type": "string", "description": "Storage URI or path"},
            {"name": "dimensions", "type": "object", "description": "Region dimensions"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="x", label="Region Top-Left X (px)", type="number", default_value=100, required=True),
            PropertyFieldSpec(name="y", label="Region Top-Left Y (px)", type="number", default_value=100, required=True),
            PropertyFieldSpec(name="width", label="Region Width (px)", type="number", default_value=800, required=True),
            PropertyFieldSpec(name="height", label="Region Height (px)", type="number", default_value=600, required=True),
            PropertyFieldSpec(name="scale_factor", label="DPI Scaling Multiplier", type="number", default_value=1.0),
            PropertyFieldSpec(name="mask_pii", label="Mask PII & Secrets in Region", type="boolean", default_value=False),
        ],
        governance_tags=["screenshot", "region", "crop", "evidence"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_UI_ELEMENT",
        name="Capture UI Element",
        category="Screenshot & Screen Capture",
        icon="Crosshair",
        description="Capture an identified UI element (button, table cell, modal, canvas) using desktop selector, XPath, or visual anchor.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.element",
        inputs=[
            {"name": "target_selector", "type": "string", "description": "UI element selector path"},
        ],
        outputs=[
            {"name": "element_tag", "type": "string", "description": "Target UI element tag / control type"},
            {"name": "bounding_box", "type": "object", "description": "Calculated bounding box rect"},
            {"name": "artifact_id", "type": "string", "description": "Evidence artifact ID"},
            {"name": "image_uri", "type": "string", "description": "Image storage URI"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="target_selector", label="Target Element Selector / XPath", type="string", default_value="uia:Button[@name='Submit Claim']", required=True),
            PropertyFieldSpec(name="timeout_ms", label="Element Discovery Timeout (ms)", type="number", default_value=10000),
            PropertyFieldSpec(name="highlight_element", label="Highlight Element with Border", type="boolean", default_value=False),
            PropertyFieldSpec(name="mask_pii", label="Mask Sensitive Content", type="boolean", default_value=True),
        ],
        governance_tags=["screenshot", "ui_element", "selector", "evidence"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_BROWSER_PAGE",
        name="Capture Browser Page",
        category="Screenshot & Screen Capture",
        icon="Globe",
        description="Capture the visible browser viewport from active Chrome/Edge/Firefox automation session with PII masking.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.browser_page",
        inputs=[
            {"name": "browser_session_id", "type": "string", "description": "Active browser session ID"},
        ],
        outputs=[
            {"name": "url", "type": "string", "description": "Current web page URL"},
            {"name": "viewport_size", "type": "object", "description": "Viewport dimensions {width, height}"},
            {"name": "artifact_id", "type": "string", "description": "Evidence artifact ID"},
            {"name": "image_uri", "type": "string", "description": "Resolved storage URI"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="browser_session_id", label="Browser Session Reference", type="string", default_value="session_default"),
            PropertyFieldSpec(name="output_format", label="Output Format", type="select", default_value="PNG", options=[{"label": "PNG", "value": "PNG"}, {"label": "JPEG", "value": "JPEG"}, {"label": "WebP", "value": "WebP"}]),
            PropertyFieldSpec(name="quality", label="JPEG / WebP Quality (1-100)", type="number", default_value=90),
            PropertyFieldSpec(name="mask_pii", label="Mask Input Fields & PII", type="boolean", default_value=True),
        ],
        governance_tags=["screenshot", "browser", "viewport", "evidence", "web"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_FULL_WEB_PAGE",
        name="Capture Full Web Page",
        category="Screenshot & Screen Capture",
        icon="Scroll",
        description="Capture an entire scrollable web page stitched from top to bottom into a complete high-res canvas.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.full_web_page",
        inputs=[
            {"name": "browser_session_id", "type": "string", "description": "Active browser session reference"},
        ],
        outputs=[
            {"name": "page_title", "type": "string", "description": "Web page document title"},
            {"name": "full_height_px", "type": "integer", "description": "Total stitched document height in pixels"},
            {"name": "artifact_id", "type": "string", "description": "Artifact identifier"},
            {"name": "image_uri", "type": "string", "description": "Artifact storage URI"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="browser_session_id", label="Browser Session ID", type="string", default_value="session_default"),
            PropertyFieldSpec(name="wait_for_lazy_load", label="Wait for Lazy-Loaded Images", type="boolean", default_value=True),
            PropertyFieldSpec(name="max_scroll_depth", label="Max Scroll Depth (px, 0=unlimited)", type="number", default_value=8000),
            PropertyFieldSpec(name="output_format", label="Output Format", type="select", default_value="PNG", options=[{"label": "PNG", "value": "PNG"}, {"label": "JPEG", "value": "JPEG"}, {"label": "WebP", "value": "WebP"}]),
            PropertyFieldSpec(name="mask_pii", label="Redact PII & Customer Secrets", type="boolean", default_value=True),
        ],
        governance_tags=["screenshot", "web", "full_page", "scrollable", "evidence"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_TERMINAL",
        name="Capture Terminal Screen",
        category="Screenshot & Screen Capture",
        icon="Terminal",
        description="Capture an IBM 3270 / 5250 mainframe or VT100 terminal screen session buffer with green-screen font rendering.",
        reference_platform="UiPath.Terminal.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.terminal",
        inputs=[
            {"name": "terminal_session_id", "type": "string", "description": "Active terminal emulator session"},
        ],
        outputs=[
            {"name": "screen_text", "type": "string", "description": "Raw ASCII screen buffer text (24x80)"},
            {"name": "cursor_position", "type": "object", "description": "Cursor position {row, col}"},
            {"name": "artifact_id", "type": "string", "description": "Artifact ID"},
            {"name": "image_uri", "type": "string", "description": "Storage URI"},
            {"name": "status", "type": "string", "description": "Status (CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="terminal_session_id", label="Terminal Session Connection", type="string", default_value="MAINFRAME_SESSION_1", required=True),
            PropertyFieldSpec(name="rows", label="Screen Dimensions (Rows)", type="select", default_value="24", options=[{"label": "24 Rows (Model 2)", "value": "24"}, {"label": "32 Rows (Model 3)", "value": "32"}, {"label": "43 Rows (Model 4)", "value": "43"}]),
            PropertyFieldSpec(name="columns", label="Screen Dimensions (Columns)", type="select", default_value="80", options=[{"label": "80 Columns", "value": "80"}, {"label": "132 Columns", "value": "132"}]),
            PropertyFieldSpec(name="render_font", label="Monospace Font Rendering", type="select", default_value="IBM3270", options=[{"label": "IBM 3270 Green-Screen", "value": "IBM3270"}, {"label": "Courier New Classic", "value": "Courier New"}]),
            PropertyFieldSpec(name="mask_pii", label="Redact SSN & Account Fields", type="boolean", default_value=True),
        ],
        governance_tags=["screenshot", "terminal", "mainframe", "3270", "5250", "evidence"],
    ),
    ActivityContract(
        id="SCREEN_SAVE_SCREENSHOT",
        name="Save Screenshot",
        category="Screenshot & Screen Capture",
        icon="Save",
        description="Save captured screenshot image to local disk, cloud object storage, or workflow execution artifact repository with full governance.",
        reference_platform="UiPath.Core.Activities.SaveImage",
        upstream_pattern="screen.save.image",
        inputs=[
            {"name": "screenshot_source", "type": "binary", "description": "Image bytes, base64 data, or artifact pointer to save"},
        ],
        outputs=[
            {"name": "artifact_id", "type": "string", "description": "Generated or registered output artifact identifier"},
            {"name": "saved_file_path", "type": "string", "description": "Full absolute path of the persisted image file"},
            {"name": "storage_uri", "type": "string", "description": "Cloud object storage URI (s3://, gcs://, blob://)"},
            {"name": "file_size_bytes", "type": "integer", "description": "Final persisted file size in bytes"},
            {"name": "format", "type": "string", "description": "Persisted image format"},
            {"name": "retention_expiry", "type": "string", "description": "Calculated retention expiration timestamp"},
            {"name": "status", "type": "string", "description": "Save status (SAVED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="file_name", label="File Name", type="string", default_value="execution_evidence_{timestamp}.png", required=True),
            PropertyFieldSpec(name="output_format", label="Output Format", type="select", default_value="PNG", options=[{"label": "PNG (Lossless)", "value": "PNG"}, {"label": "JPEG (Compressed)", "value": "JPEG"}, {"label": "WebP (Efficient)", "value": "WebP"}], required=True),
            PropertyFieldSpec(name="destination", label="Storage Destination", type="select", default_value="EXECUTION_ARTIFACT", options=[{"label": "Execution Artifact (Built-in Vault)", "value": "EXECUTION_ARTIFACT"}, {"label": "Local File System", "value": "LOCAL_FILE"}, {"label": "Cloud Object Storage (S3 / Blob)", "value": "OBJECT_STORAGE"}], required=True),
            PropertyFieldSpec(name="local_directory", label="Local Directory Path", type="string", default_value="C:/Automation/Evidence"),
            PropertyFieldSpec(name="storage_bucket", label="Cloud Storage Bucket URI", type="string", default_value="s3://automation-evidence-bucket"),
            PropertyFieldSpec(name="overwrite_policy", label="Overwrite Policy", type="select", default_value="GENERATE_UNIQUE_NAME", options=[{"label": "Generate Unique Name (Append Timestamp)", "value": "GENERATE_UNIQUE_NAME"}, {"label": "Overwrite Existing File", "value": "OVERWRITE"}, {"label": "Fail if File Exists", "value": "FAIL_IF_EXISTS"}]),
            PropertyFieldSpec(name="image_quality", label="Image Quality / Compression (1-100)", type="number", default_value=90),
            PropertyFieldSpec(name="retention_policy", label="Retention Policy (Days)", type="number", default_value=90),
            PropertyFieldSpec(name="access_control", label="Access Control Classification", type="select", default_value="TENANT_CONFIDENTIAL", options=[{"label": "Tenant Confidential (Strict RBAC)", "value": "TENANT_CONFIDENTIAL"}, {"label": "Organization Restricted", "value": "ORGANIZATION_RESTRICTED"}, {"label": "Public Audit Record", "value": "PUBLIC_AUDIT"}]),
            PropertyFieldSpec(name="output_artifact_id", label="Output Artifact ID Variable", type="string", default_value="out_artifact_id"),
        ],
        governance_tags=["screenshot", "save_image", "storage", "artifact", "retention", "governance"],
    ),
    ActivityContract(
        id="SCREEN_TO_VARIABLE",
        name="Screenshot to Variable",
        category="Screenshot & Screen Capture",
        icon="Variable",
        description="Store captured image bytes, base64 payload, or persistent artifact reference into a workflow variable.",
        reference_platform="UiPath.Core.Activities.Assign",
        upstream_pattern="screen.variable.store",
        inputs=[
            {"name": "screenshot_source", "type": "binary", "description": "Captured screenshot bytes or artifact reference"},
        ],
        outputs=[
            {"name": "variable_name", "type": "string", "description": "Assigned target variable identifier"},
            {"name": "variable_value", "type": "object", "description": "Stored image payload or artifact descriptor"},
            {"name": "content_type", "type": "string", "description": "Image MIME type (e.g. image/png)"},
            {"name": "status", "type": "string", "description": "Storage status (STORED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="variable_name", label="Target Variable Name", type="string", default_value="var_screenshot_evidence", required=True),
            PropertyFieldSpec(name="storage_type", label="Data Representation Mode", type="select", default_value="ARTIFACT_POINTER", options=[{"label": "Artifact Reference Pointer (Recommended)", "value": "ARTIFACT_POINTER"}, {"label": "Base64 Encoded String", "value": "BASE64_STRING"}, {"label": "Binary Memory Buffer", "value": "BINARY_BUFFER"}]),
            PropertyFieldSpec(name="compress_if_large", label="Auto-Compress if Exceeds 2MB", type="boolean", default_value=True),
        ],
        governance_tags=["screenshot", "variable", "data_flow", "state"],
    ),
    ActivityContract(
        id="SCREEN_COMPARE_SCREENSHOTS",
        name="Compare Screenshots",
        category="Screenshot & Screen Capture",
        icon="SplitSquareHorizontal",
        description="Perform pixel-by-pixel or perceptual visual regression comparison between baseline and current screenshots.",
        reference_platform="UiPath.Testing.Activities.CompareImages",
        upstream_pattern="screen.compare.diff",
        inputs=[
            {"name": "baseline_image", "type": "string", "description": "Baseline image path or artifact ID"},
            {"name": "current_image", "type": "string", "description": "Current image path or artifact ID"},
        ],
        outputs=[
            {"name": "is_match", "type": "boolean", "description": "True if difference is within tolerance threshold"},
            {"name": "diff_percentage", "type": "number", "description": "Calculated visual difference percentage (0-100%)"},
            {"name": "diff_pixel_count", "type": "integer", "description": "Total different pixels detected"},
            {"name": "diff_image_artifact_id", "type": "string", "description": "Visual difference highlight image artifact ID"},
            {"name": "diff_image_uri", "type": "string", "description": "Diff image storage URI"},
            {"name": "status", "type": "string", "description": "Comparison status (COMPARED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="baseline_image", label="Baseline Image (Path / Artifact ID)", type="string", default_value="artifacts/baseline_screen.png", required=True),
            PropertyFieldSpec(name="current_image", label="Current Image (Path / Artifact ID)", type="string", default_value="artifacts/current_screen.png", required=True),
            PropertyFieldSpec(name="tolerance_percentage", label="Difference Tolerance Threshold (%)", type="number", default_value=0.5),
            PropertyFieldSpec(name="ignore_antialiasing", label="Ignore Subpixel Anti-Aliasing", type="boolean", default_value=True),
            PropertyFieldSpec(name="highlight_differences", label="Generate Diff Highlight Image", type="boolean", default_value=True),
            PropertyFieldSpec(name="diff_color", label="Diff Highlight Color", type="select", default_value="MAGENTA", options=[{"label": "Magenta (Vibrant)", "value": "MAGENTA"}, {"label": "Red (Alert)", "value": "RED"}, {"label": "Yellow (Warning)", "value": "YELLOW"}]),
        ],
        governance_tags=["screenshot", "compare", "visual_regression", "diff", "testing"],
    ),
    ActivityContract(
        id="SCREEN_ANNOTATE_SCREENSHOT",
        name="Annotate Screenshot",
        category="Screenshot & Screen Capture",
        icon="PenTool",
        description="Draw bounding boxes, text labels, highlights, arrows, and redaction masks over a screenshot for clear audit trails.",
        reference_platform="UiPath.Core.Activities.AnnotateImage",
        upstream_pattern="screen.annotate.markup",
        inputs=[
            {"name": "source_image", "type": "string", "description": "Source image path or artifact reference"},
        ],
        outputs=[
            {"name": "annotated_artifact_id", "type": "string", "description": "Annotated image artifact ID"},
            {"name": "annotated_image_uri", "type": "string", "description": "Annotated image URI"},
            {"name": "annotations_applied_count", "type": "integer", "description": "Count of markup shapes applied"},
            {"name": "status", "type": "string", "description": "Status (ANNOTATED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="annotations_json", label="Annotations Specification (JSON)", type="textarea", default_value=\'\'\'[{"type":"REDACT","x":100,"y":50,"width":200,"height":30,"label":"Masked PII"},{"type":"BOX","x":350,"y":120,"width":160,"height":45,"color":"#10b981","label":"Verified Approval"}]\'\'\', required=True),
            PropertyFieldSpec(name="font_size", label="Annotation Label Font Size", type="number", default_value=14),
            PropertyFieldSpec(name="border_thickness", label="Border Thickness (px)", type="number", default_value=2),
            PropertyFieldSpec(name="redaction_fill", label="Redaction Fill Style", type="select", default_value="BLACK", options=[{"label": "Solid Black Redaction Box", "value": "BLACK"}, {"label": "Gaussian Blur Mask", "value": "BLUR"}, {"label": "Pixelated Mosaic Filter", "value": "MOSAIC"}]),
        ],
        governance_tags=["screenshot", "annotate", "redact", "masking", "audit_markup"],
    ),
    ActivityContract(
        id="SCREEN_CAPTURE_ON_ERROR",
        name="Capture on Error",
        category="Screenshot & Screen Capture",
        icon="ShieldAlert",
        description="Automated fault interceptor that captures high-resolution desktop and browser evidence whenever an activity fails.",
        reference_platform="UiPath.Core.Activities.TakeScreenshot",
        upstream_pattern="screen.capture.on_fault",
        inputs=[],
        outputs=[
            {"name": "incident_artifact_id", "type": "string", "description": "Incident evidence artifact identifier"},
            {"name": "evidence_uri", "type": "string", "description": "Permanent evidence vault URI"},
            {"name": "error_context", "type": "object", "description": "Captured exception context, failing step, and stack trace"},
            {"name": "status", "type": "string", "description": "Status (EVIDENCE_CAPTURED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="auto_attach_to_incident", label="Auto-Attach to Incident Record", type="boolean", default_value=True),
            PropertyFieldSpec(name="capture_full_desktop", label="Capture Full Multi-Monitor Desktop", type="boolean", default_value=True),
            PropertyFieldSpec(name="capture_dom_snapshot", label="Capture Browser DOM HTML Snapshot", type="boolean", default_value=True),
            PropertyFieldSpec(name="mask_passwords_and_pii", label="Apply Automatic PII & Password Redaction", type="boolean", default_value=True),
            PropertyFieldSpec(name="destination", label="Evidence Vault Destination", type="select", default_value="EXECUTION_ARTIFACT", options=[{"label": "Execution Artifact Vault", "value": "EXECUTION_ARTIFACT"}, {"label": "S3 Enterprise Audit Vault", "value": "S3_AUDIT_VAULT"}]),
            PropertyFieldSpec(name="retention_days", label="Evidence Retention Policy (Days)", type="number", default_value=180),
        ],
        governance_tags=["screenshot", "fault_handler", "incident_evidence", "error_capture", "audit"],
    ),
    ActivityContract(
        id="SCREEN_ATTACH_SCREENSHOT",
        name="Attach Screenshot",
        category="Screenshot & Screen Capture",
        icon="Paperclip",
        description="Attach screenshot evidence to test run result, audit log, or execution trace record.",
        reference_platform="UiPath.Testing.Activities.AttachDocument",
        upstream_pattern="screen.attach.record",
        inputs=[
            {"name": "screenshot_source", "type": "string", "description": "Screenshot image path or artifact reference", "required": True},
        ],
        outputs=[
            {"name": "attachment_id", "type": "string", "description": "Registered attachment identifier"},
            {"name": "attached_uri", "type": "string", "description": "Target record attachment URI"},
            {"name": "audit_logged", "type": "boolean", "description": "True if logged in immutable audit trail"},
            {"name": "status", "type": "string", "description": "Attachment status (ATTACHED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="record_type", label="Target Record Type", type="select", default_value="EXECUTION_LOG", options=[{"label": "Workflow Execution Log", "value": "EXECUTION_LOG"}, {"label": "Test Case Run Result", "value": "TEST_CASE_RUN"}, {"label": "Governance Audit Trail", "value": "GOVERNANCE_AUDIT"}, {"label": "Incident Ticket Record", "value": "INCIDENT_TICKET"}], required=True),
            PropertyFieldSpec(name="record_id", label="Target Record / Test Run ID", type="string", default_value="RUN_2026_001", required=True),
            PropertyFieldSpec(name="attachment_label", label="Evidence Label / Caption", type="string", default_value="Claim Form Submission Confirmation"),
            PropertyFieldSpec(name="access_level", label="Attachment Access Classification", type="select", default_value="RESTRICTED", options=[{"label": "Restricted (Internal Team)", "value": "RESTRICTED"}, {"label": "Auditor Only (Compliance Audit)", "value": "AUDITOR_ONLY"}, {"label": "Public Record", "value": "PUBLIC"}]),
        ],
        governance_tags=["screenshot", "attachment", "test_evidence", "audit_record"],
    ),
'''

def apply_changes():
    # 1. Update apps/api/activity_registry.py
    with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
        content = f.read()

    if 'SCREEN_CAPTURE_FULL' in content:
        print("SCREEN_CAPTURE_FULL already in activity_registry.py")
    else:
        # Find closing bracket of ACTIVITIES_CATALOG
        pattern = r'(\n\]\s*\ndef get_activities_by_category)'
        match = re.search(pattern, content)
        if not match:
            raise Exception("Could not find closing bracket of ACTIVITIES_CATALOG")

        updated = content[:match.start()] + SCREENSHOT_ACTIVITIES + content[match.start():]
        with open('apps/api/activity_registry.py', 'w', encoding='utf-8') as f:
            f.write(updated)
        print("Successfully appended Screenshot & Screen Capture activities to apps/api/activity_registry.py!")

    # 2. Update apps/api/universal_designer.py
    with open('apps/api/universal_designer.py', 'r', encoding='utf-8') as f:
        designer_content = f.read()

    if '"Screenshot & Screen Capture"' in designer_content:
        print("Screenshot & Screen Capture already in universal_designer.py")
    else:
        target = '"Desktop & Browser",'
        replacement = '"Desktop & Browser",\n            "Screenshot & Screen Capture",'
        designer_content = designer_content.replace(target, replacement)
        with open('apps/api/universal_designer.py', 'w', encoding='utf-8') as f:
            f.write(designer_content)
        print("Successfully added 'Screenshot & Screen Capture' to categories in apps/api/universal_designer.py!")

if __name__ == '__main__':
    apply_changes()
