# Builder script to generate 74 enterprise activities for ArchitectIQ
from typing import List

pdf_activities = [
    {
        "id": "PDF_READ_DOCUMENT",
        "name": "Read PDF",
        "category": "PDF & Documents",
        "icon": "FileText",
        "description": "Reads a PDF document from disk, storage, or base64 buffer and extracts structural page count and metadata.",
        "reference_platform": "UiPath.PDF.Activities.ReadPDFText / Power Automate ExtractTextFromPDF",
        "upstream_pattern": "document.pdf.read",
        "inputs": [{"name": "file_path", "type": "string", "description": "Local path or URI to the PDF file", "required": True}],
        "outputs": [{"name": "page_count", "type": "number"}, {"name": "metadata", "type": "json"}, {"name": "raw_content", "type": "string"}],
        "properties": [
            {"name": "file_path", "label": "File Path / URI", "type": "string", "required": True},
            {"name": "password", "label": "Document Password", "type": "string", "required": False},
            {"name": "page_range", "label": "Page Range (e.g. 1-5, 8)", "type": "string", "default_value": "All"}
        ],
        "governance_tags": ["PDF", "Document", "Read"]
    },
    {
        "id": "PDF_EXTRACT_TEXT",
        "name": "Extract PDF Text",
        "category": "PDF & Documents",
        "icon": "FileCode",
        "description": "Extracts plain or layout-preserved text strings from all pages or targeted page ranges of a PDF.",
        "reference_platform": "UiPath.PDF.Activities.ExtractText",
        "upstream_pattern": "document.pdf.extract_text",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "extracted_text", "type": "string"}, {"name": "page_texts", "type": "json"}],
        "properties": [
            {"name": "file_path", "label": "File Path", "type": "string", "required": True},
            {"name": "preserve_layout", "label": "Preserve Visual Layout", "type": "boolean", "default_value": True},
            {"name": "encoding", "label": "Text Encoding", "type": "string", "default_value": "utf-8"}
        ],
        "governance_tags": ["PDF", "Extraction", "Text"]
    },
    {
        "id": "PDF_EXTRACT_TABLES",
        "name": "Extract PDF Tables",
        "category": "PDF & Documents",
        "icon": "Table",
        "description": "Detects tabular bounding boxes and structures tabular data into DataTable or JSON arrays.",
        "reference_platform": "Power Automate ExtractPDFTable / UiPath Form Extractor",
        "upstream_pattern": "document.pdf.extract_tables",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "tables", "type": "json"}, {"name": "data_table", "type": "datatable"}],
        "properties": [
            {"name": "file_path", "label": "File Path", "type": "string", "required": True},
            {"name": "table_detection_algorithm", "label": "Detection Algorithm", "type": "select", "default_value": "Lattice", "options": [{"label": "Lattice (Bordered)", "value": "Lattice"}, {"label": "Stream (Borderless)", "value": "Stream"}, {"label": "Neural Hybrid", "value": "Hybrid"}]},
            {"name": "first_row_header", "label": "First Row As Header", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["PDF", "DataTable", "TableExtract"]
    },
    {
        "id": "PDF_MERGE",
        "name": "Merge PDF",
        "category": "PDF & Documents",
        "icon": "Layers",
        "description": "Combines two or more PDF files into a single consolidated output document with bookmarks preserved.",
        "reference_platform": "UiPath.PDF.Activities.MergePDFs",
        "upstream_pattern": "document.pdf.merge",
        "inputs": [{"name": "file_paths", "type": "json", "description": "Array of PDF paths", "required": True}, {"name": "output_path", "type": "string", "required": True}],
        "outputs": [{"name": "output_file_path", "type": "string"}, {"name": "total_pages", "type": "number"}],
        "properties": [
            {"name": "file_paths", "label": "Input File Paths (List)", "type": "json", "required": True},
            {"name": "output_path", "label": "Destination File Path", "type": "string", "required": True},
            {"name": "preserve_outlines", "label": "Preserve Document Outlines", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["PDF", "Merge"]
    },
    {
        "id": "PDF_SPLIT",
        "name": "Split PDF",
        "category": "PDF & Documents",
        "icon": "Scissors",
        "description": "Splits a multi-page PDF document into multiple files by page numbers, intervals, or bookmark chapters.",
        "reference_platform": "UiPath.PDF.Activities.SplitPDF",
        "upstream_pattern": "document.pdf.split",
        "inputs": [{"name": "file_path", "type": "string", "required": True}, {"name": "output_directory", "type": "string", "required": True}],
        "outputs": [{"name": "generated_files", "type": "json"}],
        "properties": [
            {"name": "file_path", "label": "Source PDF Path", "type": "string", "required": True},
            {"name": "split_mode", "label": "Split Mode", "type": "select", "default_value": "Interval", "options": [{"label": "Single Page Each", "value": "Single"}, {"label": "By Fixed Interval", "value": "Interval"}, {"label": "By Custom Ranges", "value": "Custom"}]},
            {"name": "output_directory", "label": "Target Directory", "type": "string", "required": True}
        ],
        "governance_tags": ["PDF", "Split"]
    },
    {
        "id": "PDF_PROTECT_ENCRYPT",
        "name": "Protect PDF",
        "category": "PDF & Documents",
        "icon": "Lock",
        "description": "Applies password encryption, permission restrictions (prevent printing, copying), and security standards.",
        "reference_platform": "UiPath Protect PDF Document",
        "upstream_pattern": "document.pdf.protect",
        "inputs": [{"name": "file_path", "type": "string", "required": True}, {"name": "owner_password", "type": "string", "required": True}],
        "outputs": [{"name": "secured_file_path", "type": "string"}],
        "properties": [
            {"name": "file_path", "label": "Source PDF Path", "type": "string", "required": True},
            {"name": "user_password", "label": "Open Password (User)", "type": "string", "required": False},
            {"name": "owner_password", "label": "Permission Password (Owner)", "type": "string", "required": True},
            {"name": "encryption_standard", "label": "Encryption Cipher", "type": "select", "default_value": "AES_256", "options": [{"label": "AES-256 (Acrobat X+)", "value": "AES_256"}, {"label": "AES-128", "value": "AES_128"}]},
            {"name": "allow_printing", "label": "Allow Printing", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["PDF", "Security", "Encryption"]
    },
    {
        "id": "PDF_DIGITAL_SIGN",
        "name": "Sign PDF",
        "category": "PDF & Documents",
        "icon": "FileSignature",
        "description": "Applies an X.509 cryptographic digital signature or PKCS#12 certificate with visual signature block.",
        "reference_platform": "UiPath.PDF.Activities.SignPDF / Power Automate SignDocument",
        "upstream_pattern": "document.pdf.sign",
        "inputs": [{"name": "file_path", "type": "string", "required": True}, {"name": "certificate_path", "type": "string", "required": True}],
        "outputs": [{"name": "signed_file_path", "type": "string"}, {"name": "signature_valid", "type": "boolean"}],
        "properties": [
            {"name": "file_path", "label": "File Path", "type": "string", "required": True},
            {"name": "certificate_path", "label": "PFX / P12 Certificate Path", "type": "string", "required": True},
            {"name": "certificate_password", "label": "Certificate Password", "type": "string", "required": True},
            {"name": "reason", "label": "Signing Reason", "type": "string", "default_value": "Approved by Automated Flow"}
        ],
        "governance_tags": ["PDF", "Signature", "Compliance"]
    },
    {
        "id": "PDF_ROTATE_PAGES",
        "name": "Rotate PDF Pages",
        "category": "PDF & Documents",
        "icon": "RotateCw",
        "description": "Rotates specific or all pages of a PDF document by 90, 180, or 270 degrees.",
        "reference_platform": "Power Automate RotatePDFPages",
        "upstream_pattern": "document.pdf.rotate",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "rotated_file_path", "type": "string"}],
        "properties": [
            {"name": "file_path", "label": "File Path", "type": "string", "required": True},
            {"name": "rotation_angle", "label": "Rotation Angle", "type": "select", "default_value": "90", "options": [{"label": "90° Clockwise", "value": "90"}, {"label": "180° Inverted", "value": "180"}, {"label": "270° Counter-Clockwise", "value": "270"}]},
            {"name": "page_selection", "label": "Target Pages", "type": "string", "default_value": "All"}
        ],
        "governance_tags": ["PDF", "Manipulation"]
    },
    {
        "id": "PDF_ADD_WATERMARK",
        "name": "Watermark PDF",
        "category": "PDF & Documents",
        "icon": "Stamp",
        "description": "Overlays a text or image watermark across PDF pages with customizable opacity and angle.",
        "reference_platform": "UiPath Add Watermark to PDF",
        "upstream_pattern": "document.pdf.watermark",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "watermarked_file_path", "type": "string"}],
        "properties": [
            {"name": "file_path", "label": "File Path", "type": "string", "required": True},
            {"name": "watermark_text", "label": "Watermark Text", "type": "string", "default_value": "CONFIDENTIAL"},
            {"name": "opacity", "label": "Opacity (0.1 - 1.0)", "type": "number", "default_value": 0.3},
            {"name": "rotation_degrees", "label": "Text Angle", "type": "number", "default_value": 45}
        ],
        "governance_tags": ["PDF", "Watermark", "Governance"]
    },
    {
        "id": "PDF_OCR_SCAN",
        "name": "OCR Scanned PDF",
        "category": "PDF & Documents",
        "icon": "Eye",
        "description": "Performs optical character recognition on image-only scanned PDFs and creates searchable text layers.",
        "reference_platform": "UiPath.PDF.Activities.ReadPDFWithOCR / Tesseract",
        "upstream_pattern": "document.pdf.ocr",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "recognized_text", "type": "string"}, {"name": "confidence_score", "type": "number"}, {"name": "searchable_pdf_path", "type": "string"}],
        "properties": [
            {"name": "file_path", "label": "Scanned PDF Path", "type": "string", "required": True},
            {"name": "ocr_engine", "label": "OCR Engine", "type": "select", "default_value": "Tesseract", "options": [{"label": "Tesseract v5", "value": "Tesseract"}, {"label": "Google Cloud Vision", "value": "GoogleVision"}, {"label": "Azure Document Intelligence", "value": "Azure"}]},
            {"name": "languages", "label": "Languages", "type": "string", "default_value": "eng+deu+fra"}
        ],
        "governance_tags": ["PDF", "OCR", "AI"]
    },
    {
        "id": "PDF_EXTRACT_METADATA",
        "name": "Extract PDF Metadata",
        "category": "PDF & Documents",
        "icon": "Info",
        "description": "Reads document properties, author, creator, modification date, keywords, PDF/A version, and custom metadata.",
        "reference_platform": "Power Automate GetPDFMetadata",
        "upstream_pattern": "document.pdf.metadata",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "title", "type": "string"}, {"name": "author", "type": "string"}, {"name": "metadata_dict", "type": "json"}],
        "properties": [{"name": "file_path", "label": "File Path", "type": "string", "required": True}],
        "governance_tags": ["PDF", "Metadata"]
    },
    {
        "id": "PDF_FILL_FORM_FIELDS",
        "name": "Fill PDF Form Fields",
        "category": "PDF & Documents",
        "icon": "CheckSquare",
        "description": "Populates AcroForm and XFA interactive fields and checkboxes in structured government and enterprise forms.",
        "reference_platform": "UiPath Fill PDF Form",
        "upstream_pattern": "document.pdf.fill_form",
        "inputs": [{"name": "file_path", "type": "string", "required": True}, {"name": "form_values", "type": "json", "required": True}],
        "outputs": [{"name": "completed_file_path", "type": "string"}],
        "properties": [
            {"name": "file_path", "label": "Template PDF Path", "type": "string", "required": True},
            {"name": "form_values", "label": "Field Key-Value Map", "type": "json", "required": True},
            {"name": "flatten_output", "label": "Flatten (Make Read-Only)", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["PDF", "Forms", "Automation"]
    },
    {
        "id": "PDF_CONVERT_FORMAT",
        "name": "Convert PDF",
        "category": "PDF & Documents",
        "icon": "FileSpreadsheet",
        "description": "Converts PDF documents into high-resolution PNG/TIFF images, DOCX documents, or HTML representations.",
        "reference_platform": "Power Automate ConvertPDF",
        "upstream_pattern": "document.pdf.convert",
        "inputs": [{"name": "file_path", "type": "string", "required": True}],
        "outputs": [{"name": "converted_file_paths", "type": "json"}],
        "properties": [
            {"name": "file_path", "label": "Source PDF Path", "type": "string", "required": True},
            {"name": "target_format", "label": "Target Format", "type": "select", "default_value": "PNG", "options": [{"label": "PNG Images (Per Page)", "value": "PNG"}, {"label": "Multi-page TIFF", "value": "TIFF"}, {"label": "HTML5 Flow", "value": "HTML"}, {"label": "Word (DOCX)", "value": "DOCX"}]},
            {"name": "dpi", "label": "Resolution (DPI)", "type": "number", "default_value": 300}
        ],
        "governance_tags": ["PDF", "Conversion"]
    }
]

terminal_activities = [
    {
        "id": "TERM_OPEN_SESSION",
        "name": "Open Terminal Session",
        "category": "IBM Terminal & Mainframe",
        "icon": "Terminal",
        "description": "Establishes a TN3270, TN5250, or VT100/VT220 terminal connection with host profile and encryption.",
        "reference_platform": "UiPath.Terminal.Activities.TerminalScope / Power Automate OpenTerminalConnection",
        "upstream_pattern": "terminal.session.open",
        "inputs": [{"name": "host", "type": "string", "required": True}],
        "outputs": [{"name": "session_id", "type": "string"}, {"name": "screen_connected", "type": "boolean"}],
        "properties": [
            {"name": "host", "label": "Host Address / IP", "type": "string", "required": True},
            {"name": "port", "label": "Host Port", "type": "number", "default_value": 23},
            {"name": "terminal_type", "label": "Terminal Type", "type": "select", "default_value": "IBM3270", "options": [{"label": "IBM 3270 (Mainframe)", "value": "IBM3270"}, {"label": "IBM 5250 (AS/400)", "value": "IBM5250"}, {"label": "VT100 / VT220", "value": "VT100"}, {"label": "EHLLAPI Generic", "value": "EHLLAPI"}]},
            {"name": "use_ssl", "label": "Use TLS / SSL Encryption", "type": "boolean", "default_value": True},
            {"name": "timeout_seconds", "label": "Connection Timeout (s)", "type": "number", "default_value": 30}
        ],
        "governance_tags": ["Mainframe", "IBM3270", "Terminal"]
    },
    {
        "id": "TERM_CLOSE_SESSION",
        "name": "Close Terminal Session",
        "category": "IBM Terminal & Mainframe",
        "icon": "LogOut",
        "description": "Gracefully terminates the mainframe terminal connection and frees emulator buffer resources.",
        "reference_platform": "UiPath CloseTerminalConnection",
        "upstream_pattern": "terminal.session.close",
        "inputs": [{"name": "session_id", "type": "string", "required": True}],
        "outputs": [{"name": "closed", "type": "boolean"}],
        "properties": [{"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True}],
        "governance_tags": ["Mainframe", "Terminal"]
    },
    {
        "id": "TERM_READ_SCREEN",
        "name": "Read Screen",
        "category": "IBM Terminal & Mainframe",
        "icon": "Monitor",
        "description": "Captures the entire 24x80 or 27x132 terminal screen buffer as raw ASCII/EBCDIC text.",
        "reference_platform": "Power Automate ReadFromTerminalScreen / UiPath GetScreenText",
        "upstream_pattern": "terminal.screen.read",
        "inputs": [{"name": "session_id", "type": "string", "required": True}],
        "outputs": [{"name": "screen_text", "type": "string"}, {"name": "cursor_row", "type": "number"}, {"name": "cursor_col", "type": "number"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "trim_trailing_spaces", "label": "Trim Trailing Spaces", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["Mainframe", "ScreenRead"]
    },
    {
        "id": "TERM_SET_FIELD",
        "name": "Set Field",
        "category": "IBM Terminal & Mainframe",
        "icon": "Edit3",
        "description": "Navigates to an identified green-screen field and inputs typed parameter text.",
        "reference_platform": "UiPath.Terminal.Activities.SetField",
        "upstream_pattern": "terminal.field.set",
        "inputs": [{"name": "session_id", "type": "string", "required": True}, {"name": "value", "type": "string", "required": True}],
        "outputs": [{"name": "field_written", "type": "boolean"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "row", "label": "Screen Row (1-24)", "type": "number", "default_value": 1},
            {"name": "column", "label": "Screen Column (1-80)", "type": "number", "default_value": 1},
            {"name": "value", "label": "Input Value", "type": "string", "required": True},
            {"name": "erase_field", "label": "Erase Existing Field Contents", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["Mainframe", "FieldEntry"]
    },
    {
        "id": "TERM_SEND_PF_KEY",
        "name": "Send PF Key",
        "category": "IBM Terminal & Mainframe",
        "icon": "Command",
        "description": "Transmits an Attention Identifier (AID) key such as Enter, PF1-PF24, Clear, or PA1-PA3 to the host.",
        "reference_platform": "UiPath.Terminal.Activities.SendControlKey",
        "upstream_pattern": "terminal.key.send",
        "inputs": [{"name": "session_id", "type": "string", "required": True}, {"name": "key", "type": "string", "required": True}],
        "outputs": [{"name": "key_dispatched", "type": "boolean"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "key", "label": "Key Command", "type": "select", "default_value": "ENTER", "options": [{"label": "ENTER", "value": "ENTER"}, {"label": "CLEAR", "value": "CLEAR"}, {"label": "PF1 (Help)", "value": "PF1"}, {"label": "PF3 (Exit)", "value": "PF3"}, {"label": "PF7 (Page Up)", "value": "PF7"}, {"label": "PF8 (Page Down)", "value": "PF8"}, {"label": "PF12 (Cancel)", "value": "PF12"}, {"label": "PA1", "value": "PA1"}, {"label": "PA2", "value": "PA2"}]},
            {"name": "wait_seconds_after", "label": "Wait Delay After Key (s)", "type": "number", "default_value": 0.5}
        ],
        "governance_tags": ["Mainframe", "KeyDispatch"]
    },
    {
        "id": "TERM_WAIT_SCREEN",
        "name": "Wait for Screen",
        "category": "IBM Terminal & Mainframe",
        "icon": "Hourglass",
        "description": "Blocks until specific screen text matches or terminal unlock state is signaled by the host.",
        "reference_platform": "Power Automate WaitForTerminalText / UiPath WaitForText",
        "upstream_pattern": "terminal.screen.wait",
        "inputs": [{"name": "session_id", "type": "string", "required": True}, {"name": "match_text", "type": "string", "required": True}],
        "outputs": [{"name": "matched", "type": "boolean"}, {"name": "screen_state", "type": "string"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "match_text", "label": "Text Pattern to Wait For", "type": "string", "required": True},
            {"name": "timeout_seconds", "label": "Timeout (Seconds)", "type": "number", "default_value": 15},
            {"name": "match_coordinates_only", "label": "Strict Coordinate Match", "type": "boolean", "default_value": False}
        ],
        "governance_tags": ["Mainframe", "WaitMatch"]
    },
    {
        "id": "TERM_READ_COORDINATES",
        "name": "Read Field by Coordinates",
        "category": "IBM Terminal & Mainframe",
        "icon": "Scan",
        "description": "Extracts text from a defined rectangular zone (row, col, length) on the terminal display buffer.",
        "reference_platform": "UiPath GetFieldAtCoordinates",
        "upstream_pattern": "terminal.field.read_coords",
        "inputs": [{"name": "session_id", "type": "string", "required": True}],
        "outputs": [{"name": "extracted_field", "type": "string"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "row", "label": "Row (1-24)", "type": "number", "default_value": 1},
            {"name": "column", "label": "Column (1-80)", "type": "number", "default_value": 1},
            {"name": "length", "label": "Character Length", "type": "number", "default_value": 20}
        ],
        "governance_tags": ["Mainframe", "FieldCoordinates"]
    },
    {
        "id": "TERM_WRITE_TEXT_AT_CURSOR",
        "name": "Write Text at Cursor",
        "category": "IBM Terminal & Mainframe",
        "icon": "PenTool",
        "description": "Types keystrokes directly at the current active terminal cursor location.",
        "reference_platform": "Power Automate SendKeysToTerminal",
        "upstream_pattern": "terminal.cursor.write",
        "inputs": [{"name": "session_id", "type": "string", "required": True}, {"name": "text", "type": "string", "required": True}],
        "outputs": [{"name": "written", "type": "boolean"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "text", "label": "Text to Write", "type": "string", "required": True}
        ],
        "governance_tags": ["Mainframe", "Keystrokes"]
    },
    {
        "id": "TERM_GET_CURSOR_POS",
        "name": "Get Cursor Position",
        "category": "IBM Terminal & Mainframe",
        "icon": "Crosshair",
        "description": "Inspects current row and column coordinates of the terminal cursor.",
        "reference_platform": "UiPath.Terminal.Activities.GetCursorPosition",
        "upstream_pattern": "terminal.cursor.get",
        "inputs": [{"name": "session_id", "type": "string", "required": True}],
        "outputs": [{"name": "row", "type": "number"}, {"name": "column", "type": "number"}],
        "properties": [{"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True}],
        "governance_tags": ["Mainframe", "CursorInspection"]
    },
    {
        "id": "TERM_CAPTURE_SCREEN",
        "name": "Capture Terminal Screen",
        "category": "IBM Terminal & Mainframe",
        "icon": "Camera",
        "description": "Takes a visual PNG snapshot or text transcript of the active mainframe screen for audit compliance.",
        "reference_platform": "UiPath Terminal Screenshot",
        "upstream_pattern": "terminal.screen.capture",
        "inputs": [{"name": "session_id", "type": "string", "required": True}],
        "outputs": [{"name": "artifact_uri", "type": "string"}, {"name": "screenshot_bytes", "type": "string"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "format", "label": "Output Format", "type": "select", "default_value": "PNG", "options": [{"label": "PNG Image", "value": "PNG"}, {"label": "ANSI Text Buffer", "value": "ANSI"}, {"label": "HTML Terminal View", "value": "HTML"}]}
        ],
        "governance_tags": ["Mainframe", "Audit", "Evidence"]
    },
    {
        "id": "TERM_EXEC_TRANSACTION",
        "name": "Execute Terminal Transaction",
        "category": "IBM Terminal & Mainframe",
        "icon": "Zap",
        "description": "Executes a CICS, IMS, or TSO transaction code and waits for the return screen banner.",
        "reference_platform": "UiPath Mainframe Transaction Scope",
        "upstream_pattern": "terminal.transaction.exec",
        "inputs": [{"name": "session_id", "type": "string", "required": True}, {"name": "tran_code", "type": "string", "required": True}],
        "outputs": [{"name": "response_screen", "type": "string"}, {"name": "status_code", "type": "string"}],
        "properties": [
            {"name": "session_id", "label": "Terminal Session ID", "type": "string", "required": True},
            {"name": "tran_code", "label": "Transaction Code (e.g. CEMT, CESN)", "type": "string", "required": True},
            {"name": "parameters", "label": "Transaction Arguments", "type": "string", "required": False}
        ],
        "governance_tags": ["Mainframe", "CICS", "Transaction"]
    },
    {
        "id": "TERM_ATTACH_SESSION",
        "name": "Attach to Session",
        "category": "IBM Terminal & Mainframe",
        "icon": "Link2",
        "description": "Attaches automation runtime to an existing IBM Personal Communications (PCOMM) or Extra! emulator window.",
        "reference_platform": "UiPath Attach Terminal",
        "upstream_pattern": "terminal.session.attach",
        "inputs": [{"name": "window_title", "type": "string", "required": True}],
        "outputs": [{"name": "session_id", "type": "string"}],
        "properties": [
            {"name": "window_title", "label": "Emulator Window Title", "type": "string", "required": True},
            {"name": "short_session_id", "label": "HLLAPI Session Letter (A-Z)", "type": "string", "default_value": "A"}
        ],
        "governance_tags": ["Mainframe", "Attach"]
    }
]

json_activities = [
    {
        "id": "JSON_PARSE",
        "name": "Parse JSON",
        "category": "JSON Data Processing",
        "icon": "Braces",
        "description": "Parses a JSON string or buffer into typed objects and variables with strict error validation.",
        "reference_platform": "Power Automate ParseJSON / UiPath.Web.Activities.DeserializeJson",
        "upstream_pattern": "data.json.parse",
        "inputs": [{"name": "json_string", "type": "string", "required": True}],
        "outputs": [{"name": "json_object", "type": "json"}],
        "properties": [
            {"name": "json_string", "label": "JSON Text / String", "type": "textarea", "required": True},
            {"name": "fail_on_invalid", "label": "Fail Flow on Syntax Error", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["JSON", "Parsing"]
    },
    {
        "id": "JSON_SERIALIZE",
        "name": "Serialize JSON",
        "category": "JSON Data Processing",
        "icon": "Code",
        "description": "Serializes in-memory objects, dictionaries, or DataTables into formatted or compact JSON string.",
        "reference_platform": "UiPath.Web.Activities.SerializeJson",
        "upstream_pattern": "data.json.serialize",
        "inputs": [{"name": "source_object", "type": "any", "required": True}],
        "outputs": [{"name": "json_string", "type": "string"}],
        "properties": [
            {"name": "source_object", "label": "Object / Variable to Serialize", "type": "binding", "required": True},
            {"name": "indent_spaces", "label": "Indentation (Pretty Print)", "type": "number", "default_value": 2}
        ],
        "governance_tags": ["JSON", "Serialization"]
    },
    {
        "id": "JSON_PATH_QUERY",
        "name": "JSONPath Query",
        "category": "JSON Data Processing",
        "icon": "Search",
        "description": "Evaluates a RFC 9535 JSONPath expression against a JSON payload to extract matching values or slices.",
        "reference_platform": "UiPath JSONPath / Node-RED json-path",
        "upstream_pattern": "data.json.jsonpath",
        "inputs": [{"name": "json_data", "type": "json", "required": True}, {"name": "query", "type": "string", "required": True}],
        "outputs": [{"name": "results", "type": "json"}, {"name": "first_match", "type": "any"}],
        "properties": [
            {"name": "json_data", "label": "Target JSON", "type": "binding", "required": True},
            {"name": "query", "label": "JSONPath Expression (e.g. $.store.book[*].author)", "type": "string", "required": True}
        ],
        "governance_tags": ["JSON", "Query"]
    },
    {
        "id": "JSON_POINTER_QUERY",
        "name": "JSON Pointer Query",
        "category": "JSON Data Processing",
        "icon": "Compass",
        "description": "Locates specific elements using standard RFC 6901 JSON Pointer references (e.g. /items/0/id).",
        "reference_platform": "IETF RFC 6901",
        "upstream_pattern": "data.json.pointer",
        "inputs": [{"name": "json_data", "type": "json", "required": True}, {"name": "pointer", "type": "string", "required": True}],
        "outputs": [{"name": "value", "type": "any"}],
        "properties": [
            {"name": "json_data", "label": "Target JSON", "type": "binding", "required": True},
            {"name": "pointer", "label": "JSON Pointer Expression", "type": "string", "default_value": "/data/items/0"}
        ],
        "governance_tags": ["JSON", "Pointer"]
    },
    {
        "id": "JSON_VALIDATE_SCHEMA",
        "name": "Validate JSON Schema",
        "category": "JSON Data Processing",
        "icon": "CheckCircle2",
        "description": "Validates a JSON object against Draft-07, 2019-09, or 2020-12 JSON Schema specifications.",
        "reference_platform": "UiPath ValidateJson / AJV",
        "upstream_pattern": "data.json.validate_schema",
        "inputs": [{"name": "json_data", "type": "json", "required": True}, {"name": "schema", "type": "json", "required": True}],
        "outputs": [{"name": "is_valid", "type": "boolean"}, {"name": "validation_errors", "type": "json"}],
        "properties": [
            {"name": "json_data", "label": "JSON Payload", "type": "binding", "required": True},
            {"name": "schema", "label": "JSON Schema Definition", "type": "textarea", "required": True}
        ],
        "governance_tags": ["JSON", "Validation", "Governance"]
    },
    {
        "id": "JSON_TRANSFORM",
        "name": "Transform JSON",
        "category": "JSON Data Processing",
        "icon": "Shuffle",
        "description": "Applies JSLT, JQ, or Liquid transformations to restructure complex JSON payloads into new shapes.",
        "reference_platform": "n8n Transform / Azure Logic Apps JSLT",
        "upstream_pattern": "data.json.transform",
        "inputs": [{"name": "input_json", "type": "json", "required": True}],
        "outputs": [{"name": "transformed_json", "type": "json"}],
        "properties": [
            {"name": "input_json", "label": "Source JSON", "type": "binding", "required": True},
            {"name": "transform_template", "label": "Transformation Template / Mapping", "type": "textarea", "required": True}
        ],
        "governance_tags": ["JSON", "Transform"]
    },
    {
        "id": "JSON_MERGE_OBJECTS",
        "name": "Merge JSON",
        "category": "JSON Data Processing",
        "icon": "GitMerge",
        "description": "Deep-merges two or more JSON objects with customizable collision resolution policies.",
        "reference_platform": "UiPath MergeJson",
        "upstream_pattern": "data.json.merge",
        "inputs": [{"name": "primary_json", "type": "json", "required": True}, {"name": "secondary_json", "type": "json", "required": True}],
        "outputs": [{"name": "merged_json", "type": "json"}],
        "properties": [
            {"name": "primary_json", "label": "Base JSON Object", "type": "binding", "required": True},
            {"name": "secondary_json", "label": "Overlay JSON Object", "type": "binding", "required": True},
            {"name": "array_strategy", "label": "Array Collision Handling", "type": "select", "default_value": "Append", "options": [{"label": "Append Elements", "value": "Append"}, {"label": "Overwrite Target", "value": "Overwrite"}, {"label": "Deduplicate Unique", "value": "Deduplicate"}]}
        ],
        "governance_tags": ["JSON", "Merge"]
    },
    {
        "id": "JSON_COMPARE_DIFF",
        "name": "Compare JSON",
        "category": "JSON Data Processing",
        "icon": "GitCompare",
        "description": "Computes semantic delta difference between two JSON payloads and outputs added, removed, and modified paths.",
        "reference_platform": "RFC 6902 JSON Diff",
        "upstream_pattern": "data.json.diff",
        "inputs": [{"name": "left_json", "type": "json", "required": True}, {"name": "right_json", "type": "json", "required": True}],
        "outputs": [{"name": "are_identical", "type": "boolean"}, {"name": "differences", "type": "json"}],
        "properties": [
            {"name": "left_json", "label": "Original JSON", "type": "binding", "required": True},
            {"name": "right_json", "label": "Compared JSON", "type": "binding", "required": True}
        ],
        "governance_tags": ["JSON", "Diff"]
    },
    {
        "id": "JSON_PATCH_RFC6902",
        "name": "JSON Patch (RFC 6902)",
        "category": "JSON Data Processing",
        "icon": "Wrench",
        "description": "Applies a sequence of RFC 6902 JSON Patch operations (add, remove, replace, move, copy, test) to a document.",
        "reference_platform": "IETF RFC 6902",
        "upstream_pattern": "data.json.patch",
        "inputs": [{"name": "document", "type": "json", "required": True}, {"name": "patch_operations", "type": "json", "required": True}],
        "outputs": [{"name": "patched_document", "type": "json"}],
        "properties": [
            {"name": "document", "label": "Target Document", "type": "binding", "required": True},
            {"name": "patch_operations", "label": "Patch Operations List", "type": "textarea", "required": True}
        ],
        "governance_tags": ["JSON", "Patch"]
    },
    {
        "id": "JSON_FLATTEN",
        "name": "Flatten JSON",
        "category": "JSON Data Processing",
        "icon": "ListFilter",
        "description": "Flattens deep nested hierarchical JSON structures into single-level key-value pairs (e.g. user.address.city).",
        "reference_platform": "Pandas json_normalize / Python flatten_json",
        "upstream_pattern": "data.json.flatten",
        "inputs": [{"name": "nested_json", "type": "json", "required": True}],
        "outputs": [{"name": "flat_json", "type": "json"}],
        "properties": [
            {"name": "nested_json", "label": "Nested JSON Object", "type": "binding", "required": True},
            {"name": "delimiter", "label": "Key Delimiter", "type": "string", "default_value": "."}
        ],
        "governance_tags": ["JSON", "Flatten"]
    }
]

xml_activities = [
    {
        "id": "XML_PARSE",
        "name": "Parse XML",
        "category": "XML & SOAP Services",
        "icon": "FileCode",
        "description": "Parses an XML string or document into a traversable DOM tree with namespace resolution.",
        "reference_platform": "UiPath.Web.Activities.DeserializeXml / Power Automate ParseXML",
        "upstream_pattern": "data.xml.parse",
        "inputs": [{"name": "xml_string", "type": "string", "required": True}],
        "outputs": [{"name": "xml_document", "type": "xml"}],
        "properties": [
            {"name": "xml_string", "label": "XML Text Content", "type": "textarea", "required": True},
            {"name": "prevent_xxe", "label": "Prevent XML External Entity (XXE) Injection", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["XML", "Security", "Parsing"]
    },
    {
        "id": "XML_SERIALIZE",
        "name": "Serialize XML",
        "category": "XML & SOAP Services",
        "icon": "Code2",
        "description": "Serializes an XML DOM or dictionary structure back into a well-formed XML string with encoding.",
        "reference_platform": "UiPath.Web.Activities.SerializeXml",
        "upstream_pattern": "data.xml.serialize",
        "inputs": [{"name": "xml_document", "type": "xml", "required": True}],
        "outputs": [{"name": "xml_string", "type": "string"}],
        "properties": [
            {"name": "xml_document", "label": "XML Object", "type": "binding", "required": True},
            {"name": "include_declaration", "label": "Include <?xml ... ?> Declaration", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["XML", "Serialization"]
    },
    {
        "id": "XML_XPATH_QUERY",
        "name": "XPath Query",
        "category": "XML & SOAP Services",
        "icon": "Search",
        "description": "Evaluates an XPath 1.0/2.0 expression against an XML payload to extract elements, text, or node sets.",
        "reference_platform": "UiPath.Web.Activities.ExecuteXPath",
        "upstream_pattern": "data.xml.xpath",
        "inputs": [{"name": "xml_document", "type": "xml", "required": True}, {"name": "xpath", "type": "string", "required": True}],
        "outputs": [{"name": "nodes", "type": "json"}, {"name": "first_value", "type": "string"}],
        "properties": [
            {"name": "xml_document", "label": "XML Document", "type": "binding", "required": True},
            {"name": "xpath", "label": "XPath Expression (e.g. //catalog/book[price > 30]/title)", "type": "string", "required": True}
        ],
        "governance_tags": ["XML", "XPath"]
    },
    {
        "id": "XML_XSLT_TRANSFORM",
        "name": "XSLT Transform",
        "category": "XML & SOAP Services",
        "icon": "RefreshCw",
        "description": "Transforms an XML document using an XSLT 1.0 or 2.0 stylesheet into another XML, HTML, or CSV format.",
        "reference_platform": "Power Automate TransformXMLWithXSLT",
        "upstream_pattern": "data.xml.xslt",
        "inputs": [{"name": "xml_input", "type": "xml", "required": True}, {"name": "xslt_stylesheet", "type": "string", "required": True}],
        "outputs": [{"name": "transformed_output", "type": "string"}],
        "properties": [
            {"name": "xml_input", "label": "Input XML", "type": "binding", "required": True},
            {"name": "xslt_stylesheet", "label": "XSLT Stylesheet", "type": "textarea", "required": True}
        ],
        "governance_tags": ["XML", "XSLT"]
    },
    {
        "id": "XML_VALIDATE_XSD",
        "name": "Validate XSD",
        "category": "XML & SOAP Services",
        "icon": "CheckSquare",
        "description": "Validates an XML document instance against an XML Schema Definition (XSD) file.",
        "reference_platform": "UiPath ValidateXmlWithXsd",
        "upstream_pattern": "data.xml.validate_xsd",
        "inputs": [{"name": "xml_input", "type": "xml", "required": True}, {"name": "xsd_schema", "type": "string", "required": True}],
        "outputs": [{"name": "is_valid", "type": "boolean"}, {"name": "schema_errors", "type": "json"}],
        "properties": [
            {"name": "xml_input", "label": "Target XML", "type": "binding", "required": True},
            {"name": "xsd_schema", "label": "XSD Schema Text or Path", "type": "textarea", "required": True}
        ],
        "governance_tags": ["XML", "XSD", "Validation"]
    },
    {
        "id": "XML_GET_ELEMENT_ATTR",
        "name": "Get XML Element / Attribute",
        "category": "XML & SOAP Services",
        "icon": "Tag",
        "description": "Reads specific tag text or attribute values from an XML node.",
        "reference_platform": "UiPath GetXmlNodes",
        "upstream_pattern": "data.xml.get_node",
        "inputs": [{"name": "xml_document", "type": "xml", "required": True}],
        "outputs": [{"name": "attribute_value", "type": "string"}, {"name": "inner_text", "type": "string"}],
        "properties": [
            {"name": "xml_document", "label": "XML Source", "type": "binding", "required": True},
            {"name": "element_path", "label": "Element Tag Name / Path", "type": "string", "required": True},
            {"name": "attribute_name", "label": "Attribute Name (Optional)", "type": "string", "required": False}
        ],
        "governance_tags": ["XML", "Attributes"]
    },
    {
        "id": "XML_SET_ELEMENT_ATTR",
        "name": "Set XML Element / Attribute",
        "category": "XML & SOAP Services",
        "icon": "Edit2",
        "description": "Modifies or inserts an XML element value or attribute within an existing DOM tree.",
        "reference_platform": "UiPath SetXmlNodes",
        "upstream_pattern": "data.xml.set_node",
        "inputs": [{"name": "xml_document", "type": "xml", "required": True}, {"name": "value", "type": "string", "required": True}],
        "outputs": [{"name": "updated_xml", "type": "xml"}],
        "properties": [
            {"name": "xml_document", "label": "XML Source", "type": "binding", "required": True},
            {"name": "element_path", "label": "Element Path", "type": "string", "required": True},
            {"name": "value", "label": "New Value", "type": "string", "required": True}
        ],
        "governance_tags": ["XML", "Edit"]
    },
    {
        "id": "XML_NAMESPACE_MANAGE",
        "name": "XML Namespace Manager",
        "category": "XML & SOAP Services",
        "icon": "FolderTree",
        "description": "Configures and maps prefix-to-URI namespace bindings for XPath and DOM lookups.",
        "reference_platform": "W3C XML Namespaces",
        "upstream_pattern": "data.xml.namespaces",
        "inputs": [{"name": "mappings", "type": "json", "required": True}],
        "outputs": [{"name": "namespace_context", "type": "json"}],
        "properties": [
            {"name": "mappings", "label": "Namespace Mappings (e.g. {'soap': 'http://schemas.xmlsoap.org/soap/envelope/'})", "type": "textarea", "required": True}
        ],
        "governance_tags": ["XML", "Namespaces"]
    },
    {
        "id": "XML_SOAP_REQUEST",
        "name": "SOAP Request Invocation",
        "category": "XML & SOAP Services",
        "icon": "Send",
        "description": "Dispatches a SOAP 1.1 or 1.2 envelope with WS-Security headers, MTOM attachments, and fault parsing.",
        "reference_platform": "UiPath.Web.Activities.SoapRequest / SoapUI",
        "upstream_pattern": "integration.soap.request",
        "inputs": [{"name": "endpoint_url", "type": "string", "required": True}, {"name": "soap_body", "type": "string", "required": True}],
        "outputs": [{"name": "response_xml", "type": "xml"}, {"name": "status_code", "type": "number"}, {"name": "soap_fault", "type": "string"}],
        "properties": [
            {"name": "endpoint_url", "label": "SOAP Service Endpoint URL", "type": "string", "required": True},
            {"name": "soap_action", "label": "SOAPAction Header", "type": "string", "required": False},
            {"name": "soap_version", "label": "SOAP Version", "type": "select", "default_value": "SOAP_1_1", "options": [{"label": "SOAP 1.1", "value": "SOAP_1_1"}, {"label": "SOAP 1.2", "value": "SOAP_1_2"}]},
            {"name": "soap_body", "label": "SOAP Envelope XML Payload", "type": "textarea", "required": True}
        ],
        "governance_tags": ["SOAP", "Integration", "WebServices"]
    },
    {
        "id": "XML_TO_JSON",
        "name": "XML to JSON Convert",
        "category": "XML & SOAP Services",
        "icon": "ArrowRightLeft",
        "description": "Converts an XML document into equivalent JSON with attribute preservation conventions (Badgerfish/Spark).",
        "reference_platform": "n8n XML to JSON / xmltodict",
        "upstream_pattern": "data.convert.xml_to_json",
        "inputs": [{"name": "xml_input", "type": "string", "required": True}],
        "outputs": [{"name": "json_output", "type": "json"}],
        "properties": [
            {"name": "xml_input", "label": "Input XML String", "type": "textarea", "required": True},
            {"name": "strip_namespaces", "label": "Strip Namespace Prefixes", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["XML", "JSON", "Conversion"]
    },
    {
        "id": "JSON_TO_XML",
        "name": "JSON to XML Convert",
        "category": "XML & SOAP Services",
        "icon": "ArrowLeftRight",
        "description": "Converts a JSON payload into structured XML with customizable root and item element names.",
        "reference_platform": "n8n JSON to XML / dicttoxml",
        "upstream_pattern": "data.convert.json_to_xml",
        "inputs": [{"name": "json_input", "type": "json", "required": True}],
        "outputs": [{"name": "xml_output", "type": "string"}],
        "properties": [
            {"name": "json_input", "label": "Input JSON", "type": "binding", "required": True},
            {"name": "root_element", "label": "Root Element Tag Name", "type": "string", "default_value": "root"}
        ],
        "governance_tags": ["JSON", "XML", "Conversion"]
    },
    {
        "id": "XML_CANONICALIZE_C14N",
        "name": "Canonicalize XML (C14N)",
        "category": "XML & SOAP Services",
        "icon": "Sliders",
        "description": "Normalizes XML to W3C Canonical XML (C14N) form required for cryptographic XML-DSig validation.",
        "reference_platform": "W3C Canonical XML (C14N)",
        "upstream_pattern": "data.xml.c14n",
        "inputs": [{"name": "xml_input", "type": "xml", "required": True}],
        "outputs": [{"name": "canonical_xml", "type": "string"}],
        "properties": [
            {"name": "xml_input", "label": "XML to Canonicalize", "type": "binding", "required": True},
            {"name": "exclusive", "label": "Exclusive Canonicalization (exc-c14n)", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["XML", "C14N", "Security"]
    }
]

crypto_activities = [
    {
        "id": "CRYPTO_AES_GCM_ENCRYPT",
        "name": "AES-GCM Encrypt",
        "category": "Cryptography & Security",
        "icon": "Lock",
        "description": "Encrypts plaintext data using authenticated AES-GCM (128, 192, or 256-bit) with authentication tag.",
        "reference_platform": "NIST SP 800-38D / Web Crypto API",
        "upstream_pattern": "crypto.aes_gcm.encrypt",
        "inputs": [{"name": "plaintext", "type": "string", "required": True}, {"name": "key_secret", "type": "string", "required": True}],
        "outputs": [{"name": "ciphertext_base64", "type": "string"}, {"name": "iv_base64", "type": "string"}, {"name": "auth_tag_base64", "type": "string"}],
        "properties": [
            {"name": "plaintext", "label": "Plaintext Data", "type": "textarea", "required": True},
            {"name": "key_secret", "label": "Key / Secret (or Vault Ref)", "type": "binding", "required": True},
            {"name": "key_size_bits", "label": "Key Size", "type": "select", "default_value": "256", "options": [{"label": "256-bit", "value": "256"}, {"label": "128-bit", "value": "128"}]}
        ],
        "governance_tags": ["Cryptography", "AES", "Encryption", "FIPS"]
    },
    {
        "id": "CRYPTO_AES_GCM_DECRYPT",
        "name": "AES-GCM Decrypt",
        "category": "Cryptography & Security",
        "icon": "Unlock",
        "description": "Decrypts and verifies authenticated AES-GCM ciphertext using the secret key, IV, and auth tag.",
        "reference_platform": "NIST SP 800-38D",
        "upstream_pattern": "crypto.aes_gcm.decrypt",
        "inputs": [{"name": "ciphertext_base64", "type": "string", "required": True}, {"name": "key_secret", "type": "string", "required": True}, {"name": "iv_base64", "type": "string", "required": True}],
        "outputs": [{"name": "plaintext", "type": "string"}, {"name": "is_authentic", "type": "boolean"}],
        "properties": [
            {"name": "ciphertext_base64", "label": "Ciphertext (Base64)", "type": "string", "required": True},
            {"name": "key_secret", "label": "Key / Secret", "type": "binding", "required": True},
            {"name": "iv_base64", "label": "Initialization Vector (IV)", "type": "string", "required": True},
            {"name": "auth_tag_base64", "label": "Authentication Tag", "type": "string", "required": False}
        ],
        "governance_tags": ["Cryptography", "AES", "Decryption"]
    },
    {
        "id": "CRYPTO_HASH_DATA",
        "name": "Hash Data",
        "category": "Cryptography & Security",
        "icon": "Hash",
        "description": "Generates a one-way cryptographic hash digest (SHA-256, SHA-384, SHA-512, SHA3-256, MD5) for text or files.",
        "reference_platform": "Power Automate HashString / UiPath Cryptography",
        "upstream_pattern": "crypto.hash",
        "inputs": [{"name": "input_data", "type": "string", "required": True}],
        "outputs": [{"name": "hash_hex", "type": "string"}, {"name": "hash_base64", "type": "string"}],
        "properties": [
            {"name": "input_data", "label": "Data to Hash", "type": "textarea", "required": True},
            {"name": "algorithm", "label": "Hash Algorithm", "type": "select", "default_value": "SHA-256", "options": [{"label": "SHA-256", "value": "SHA-256"}, {"label": "SHA-512", "value": "SHA-512"}, {"label": "SHA3-256", "value": "SHA3-256"}, {"label": "MD5 (Legacy)", "value": "MD5"}]}
        ],
        "governance_tags": ["Cryptography", "Hash", "Integrity"]
    },
    {
        "id": "CRYPTO_HMAC_GENERATE",
        "name": "HMAC Generation & Verify",
        "category": "Cryptography & Security",
        "icon": "KeyRound",
        "description": "Computes or validates Hash-based Message Authentication Codes (HMAC) with a shared secret key.",
        "reference_platform": "RFC 2104 / UiPath.Cryptography.Activities.GenerateHMAC",
        "upstream_pattern": "crypto.hmac",
        "inputs": [{"name": "message", "type": "string", "required": True}, {"name": "secret_key", "type": "string", "required": True}],
        "outputs": [{"name": "hmac_signature", "type": "string"}, {"name": "is_valid", "type": "boolean"}],
        "properties": [
            {"name": "message", "label": "Payload Message", "type": "textarea", "required": True},
            {"name": "secret_key", "label": "Shared Secret Key", "type": "binding", "required": True},
            {"name": "hash_algorithm", "label": "Hash Algorithm", "type": "select", "default_value": "SHA-256", "options": [{"label": "SHA-256", "value": "SHA-256"}, {"label": "SHA-512", "value": "SHA-512"}]}
        ],
        "governance_tags": ["Cryptography", "HMAC", "APIAuth"]
    },
    {
        "id": "CRYPTO_DIGITAL_SIGN",
        "name": "Digital Signature Sign",
        "category": "Cryptography & Security",
        "icon": "FileCheck2",
        "description": "Generates a digital signature using an asymmetric private key (RSA-PSS, ECDSA, or Ed25519).",
        "reference_platform": "FIPS 186-4 Digital Signature Standard",
        "upstream_pattern": "crypto.signature.sign",
        "inputs": [{"name": "payload", "type": "string", "required": True}, {"name": "private_key", "type": "string", "required": True}],
        "outputs": [{"name": "signature_base64", "type": "string"}],
        "properties": [
            {"name": "payload", "label": "Payload Data", "type": "textarea", "required": True},
            {"name": "private_key", "label": "Private Key (PEM format or Vault ref)", "type": "binding", "required": True},
            {"name": "algorithm", "label": "Signing Algorithm", "type": "select", "default_value": "RSA-PSS-SHA256", "options": [{"label": "RSA-PSS-SHA256", "value": "RSA-PSS-SHA256"}, {"label": "ECDSA-P256-SHA256", "value": "ECDSA-P256"}, {"label": "Ed25519", "value": "Ed25519"}]}
        ],
        "governance_tags": ["Cryptography", "DigitalSignature", "PKI"]
    },
    {
        "id": "CRYPTO_DIGITAL_VERIFY",
        "name": "Digital Signature Verify",
        "category": "Cryptography & Security",
        "icon": "ShieldCheck",
        "description": "Verifies authenticity of a digital signature against the payload using an asymmetric public key or certificate.",
        "reference_platform": "FIPS 186-4 Digital Signature Standard",
        "upstream_pattern": "crypto.signature.verify",
        "inputs": [{"name": "payload", "type": "string", "required": True}, {"name": "signature_base64", "type": "string", "required": True}, {"name": "public_key", "type": "string", "required": True}],
        "outputs": [{"name": "is_valid", "type": "boolean"}],
        "properties": [
            {"name": "payload", "label": "Original Payload", "type": "textarea", "required": True},
            {"name": "signature_base64", "label": "Signature (Base64)", "type": "string", "required": True},
            {"name": "public_key", "label": "Public Key (PEM or Certificate)", "type": "binding", "required": True}
        ],
        "governance_tags": ["Cryptography", "Verification"]
    },
    {
        "id": "CRYPTO_GENERATE_KEYPAIR",
        "name": "RSA / EC Key Pair Generation",
        "category": "Cryptography & Security",
        "icon": "Cpu",
        "description": "Generates cryptographically secure asymmetric public and private key pairs with configurable key length.",
        "reference_platform": "OpenSSL / Python cryptography",
        "upstream_pattern": "crypto.keygen",
        "inputs": [],
        "outputs": [{"name": "public_key_pem", "type": "string"}, {"name": "private_key_pem", "type": "string"}],
        "properties": [
            {"name": "key_type", "label": "Key Type", "type": "select", "default_value": "RSA", "options": [{"label": "RSA (2048 / 4096)", "value": "RSA"}, {"label": "ECDSA (secp256r1)", "value": "ECDSA"}, {"label": "Ed25519", "value": "Ed25519"}]},
            {"name": "rsa_bits", "label": "RSA Bit Length", "type": "select", "default_value": "2048", "options": [{"label": "2048-bit", "value": "2048"}, {"label": "4096-bit", "value": "4096"}]}
        ],
        "governance_tags": ["Cryptography", "KeyGen"]
    },
    {
        "id": "CRYPTO_KMS_VAULT_OP",
        "name": "KMS / Vault Key Operation",
        "category": "Cryptography & Security",
        "icon": "Server",
        "description": "Delegates cryptographic operations directly to cloud Key Management Services (AWS KMS, Azure Key Vault, HashiCorp Vault).",
        "reference_platform": "AWS KMS / Azure Key Vault / HashiCorp Vault",
        "upstream_pattern": "crypto.kms.operation",
        "inputs": [{"name": "key_id", "type": "string", "required": True}, {"name": "data", "type": "string", "required": True}],
        "outputs": [{"name": "result_bytes", "type": "string"}, {"name": "key_version", "type": "string"}],
        "properties": [
            {"name": "kms_provider", "label": "KMS Provider", "type": "select", "default_value": "HashiCorpVault", "options": [{"label": "HashiCorp Vault Transit", "value": "HashiCorpVault"}, {"label": "AWS KMS", "value": "AWS_KMS"}, {"label": "Azure Key Vault", "value": "AzureKV"}, {"label": "GCP Cloud KMS", "value": "GCP_KMS"}]},
            {"name": "key_id", "label": "Key ARN / Path", "type": "string", "required": True},
            {"name": "operation", "label": "Operation", "type": "select", "default_value": "Encrypt", "options": [{"label": "Encrypt", "value": "Encrypt"}, {"label": "Decrypt", "value": "Decrypt"}, {"label": "Sign", "value": "Sign"}, {"label": "Verify", "value": "Verify"}]}
        ],
        "governance_tags": ["Cryptography", "KMS", "Vault", "EnterpriseSecurity"]
    },
    {
        "id": "CRYPTO_FORMAT_PRESERVING_ENC",
        "name": "Format Preserving Encryption (FPE)",
        "category": "Cryptography & Security",
        "icon": "CreditCard",
        "description": "Encrypts structured values like Credit Card Numbers (PAN) and SSNs while retaining identical length and format (FF1/FF3).",
        "reference_platform": "NIST SP 800-38G FF1 / Voltage / Protegrity",
        "upstream_pattern": "crypto.fpe",
        "inputs": [{"name": "input_val", "type": "string", "required": True}, {"name": "key", "type": "string", "required": True}],
        "outputs": [{"name": "encrypted_val", "type": "string"}],
        "properties": [
            {"name": "input_val", "label": "Value (PAN, SSN, Account #)", "type": "string", "required": True},
            {"name": "fpe_mode", "label": "FPE Algorithm", "type": "select", "default_value": "FF1", "options": [{"label": "FF1 (NIST Approved)", "value": "FF1"}, {"label": "FF3-1", "value": "FF3-1"}]},
            {"name": "radix", "label": "Radix / Alphabet", "type": "select", "default_value": "10", "options": [{"label": "Numeric (0-9)", "value": "10"}, {"label": "Alphanumeric (0-9, A-Z)", "value": "36"}]}
        ],
        "governance_tags": ["Cryptography", "PCI-DSS", "FPE"]
    },
    {
        "id": "CRYPTO_MASK_SENSITIVE_DATA",
        "name": "Mask Sensitive Data / PII",
        "category": "Cryptography & Security",
        "icon": "EyeOff",
        "description": "Applies static or dynamic masking rules (e.g. mask all but last 4 digits of PAN, redact emails, blur tax IDs).",
        "reference_platform": "UiPath Mask Data / GDPR Data Protection",
        "upstream_pattern": "governance.pii.mask",
        "inputs": [{"name": "raw_data", "type": "string", "required": True}],
        "outputs": [{"name": "masked_data", "type": "string"}],
        "properties": [
            {"name": "raw_data", "label": "Raw Input String", "type": "string", "required": True},
            {"name": "mask_pattern", "label": "Masking Pattern", "type": "select", "default_value": "CreditCardLast4", "options": [{"label": "Credit Card (Show Last 4)", "value": "CreditCardLast4"}, {"label": "Email (m***@domain.com)", "value": "Email"}, {"label": "SSN / Tax ID (***-**-1234)", "value": "SSN"}, {"label": "Full Redaction (****)", "value": "Full"}]}
        ],
        "governance_tags": ["PII", "GDPR", "Privacy", "Masking"]
    },
    {
        "id": "CRYPTO_TOKENIZE_DATA",
        "name": "Tokenize Data",
        "category": "Cryptography & Security",
        "icon": "Binary",
        "description": "Replaces sensitive data values with non-decryptable surrogate tokens mapped in an enterprise token vault.",
        "reference_platform": "PCI-DSS Tokenization / Privacera",
        "upstream_pattern": "security.tokenization.tokenize",
        "inputs": [{"name": "sensitive_value", "type": "string", "required": True}],
        "outputs": [{"name": "surrogate_token", "type": "string"}],
        "properties": [
            {"name": "sensitive_value", "label": "Value to Tokenize", "type": "string", "required": True},
            {"name": "token_domain", "label": "Token Vault Domain", "type": "string", "default_value": "CustomerPII"}
        ],
        "governance_tags": ["Tokenization", "PCI-DSS", "Security"]
    },
    {
        "id": "CRYPTO_DETOKENIZE_DATA",
        "name": "Detokenize Data",
        "category": "Cryptography & Security",
        "icon": "FileKey",
        "description": "Resolves a surrogate token back to its original sensitive value using authorized RBAC token vault credentials.",
        "reference_platform": "PCI-DSS Tokenization",
        "upstream_pattern": "security.tokenization.detokenize",
        "inputs": [{"name": "surrogate_token", "type": "string", "required": True}],
        "outputs": [{"name": "original_value", "type": "string"}],
        "properties": [
            {"name": "surrogate_token", "label": "Surrogate Token", "type": "string", "required": True},
            {"name": "token_domain", "label": "Token Vault Domain", "type": "string", "default_value": "CustomerPII"}
        ],
        "governance_tags": ["Tokenization", "Security"]
    }
]

async_sync_activities = [
    {
        "id": "ASYNC_INVOKE_FLOW",
        "name": "Async Invoke Flow",
        "category": "Async & Sync Orchestration",
        "icon": "FastForward",
        "description": "Triggers execution of another workflow asynchronously without blocking the parent execution thread.",
        "reference_platform": "Temporal Async Child Workflow / UiPath Invoke Workflow (Isolated)",
        "upstream_pattern": "flow.async.invoke",
        "inputs": [{"name": "workflow_id", "type": "string", "required": True}, {"name": "payload", "type": "json", "required": False}],
        "outputs": [{"name": "task_id", "type": "string"}, {"name": "execution_status", "type": "string"}],
        "properties": [
            {"name": "workflow_id", "label": "Target Workflow / Flow ID", "type": "string", "required": True},
            {"name": "payload", "label": "Invocation Payload (JSON)", "type": "textarea", "required": False},
            {"name": "priority", "label": "Queue Priority", "type": "select", "default_value": "NORMAL", "options": [{"label": "CRITICAL", "value": "CRITICAL"}, {"label": "HIGH", "value": "HIGH"}, {"label": "NORMAL", "value": "NORMAL"}, {"label": "LOW", "value": "LOW"}]}
        ],
        "governance_tags": ["Async", "Invocation", "Orchestration"]
    },
    {
        "id": "ASYNC_AWAIT_TASK",
        "name": "Await Task / Flow Result",
        "category": "Async & Sync Orchestration",
        "icon": "Clock",
        "description": "Suspends workflow execution until a specified background asynchronous task or child flow completes.",
        "reference_platform": "Temporal Future.Get() / C# Task.Await",
        "upstream_pattern": "flow.async.await",
        "inputs": [{"name": "task_id", "type": "string", "required": True}],
        "outputs": [{"name": "result", "type": "any"}, {"name": "execution_duration_ms", "type": "number"}],
        "properties": [
            {"name": "task_id", "label": "Task / Workflow Execution ID", "type": "string", "required": True},
            {"name": "timeout_seconds", "label": "Maximum Wait Time (s)", "type": "number", "default_value": 300}
        ],
        "governance_tags": ["Async", "Await"]
    },
    {
        "id": "ASYNC_PARALLEL_FOR_EACH",
        "name": "Parallel For Each",
        "category": "Async & Sync Orchestration",
        "icon": "Copy",
        "description": "Iterates through a list or collection in parallel batches up to a configurable concurrency throttle limit.",
        "reference_platform": "UiPath.Core.Activities.ParallelForEach / Temporal Batch Workflow",
        "upstream_pattern": "flow.parallel.foreach",
        "inputs": [{"name": "items", "type": "json", "required": True}],
        "outputs": [{"name": "aggregate_results", "type": "json"}],
        "properties": [
            {"name": "items", "label": "Collection / Array", "type": "binding", "required": True},
            {"name": "max_concurrency", "label": "Max Concurrent Threads", "type": "number", "default_value": 10},
            {"name": "continue_on_item_error", "label": "Continue On Item Error", "type": "boolean", "default_value": False}
        ],
        "governance_tags": ["Parallel", "Loop"]
    },
    {
        "id": "ASYNC_WAIT_ALL_BARRIER",
        "name": "Wait All (Join Barrier)",
        "category": "Async & Sync Orchestration",
        "icon": "GitMerge",
        "description": "Blocks until all listed concurrent task IDs or workflow execution handles reach completion.",
        "reference_platform": "UiPath Parallel Join / C# Task.WhenAll",
        "upstream_pattern": "flow.sync.wait_all",
        "inputs": [{"name": "task_ids", "type": "json", "required": True}],
        "outputs": [{"name": "all_completed", "type": "boolean"}, {"name": "results_map", "type": "json"}],
        "properties": [
            {"name": "task_ids", "label": "List of Task IDs to Await", "type": "json", "required": True},
            {"name": "timeout_seconds", "label": "Barrier Timeout (s)", "type": "number", "default_value": 600}
        ],
        "governance_tags": ["Sync", "Barrier", "Join"]
    },
    {
        "id": "ASYNC_WAIT_ANY_FIRST",
        "name": "Wait Any (First Completed)",
        "category": "Async & Sync Orchestration",
        "icon": "Zap",
        "description": "Resumes immediately as soon as the first task among a parallel set finishes, cancelling remaining tasks if requested.",
        "reference_platform": "C# Task.WhenAny / Temporal Race Condition",
        "upstream_pattern": "flow.sync.wait_any",
        "inputs": [{"name": "task_ids", "type": "json", "required": True}],
        "outputs": [{"name": "winner_task_id", "type": "string"}, {"name": "winner_result", "type": "any"}],
        "properties": [
            {"name": "task_ids", "label": "Task IDs to Race", "type": "json", "required": True},
            {"name": "cancel_remaining", "label": "Cancel Unfinished Tasks", "type": "boolean", "default_value": True}
        ],
        "governance_tags": ["Sync", "Race"]
    },
    {
        "id": "ASYNC_SEMAPHORE_ACQUIRE",
        "name": "Semaphore Acquire",
        "category": "Async & Sync Orchestration",
        "icon": "Key",
        "description": "Acquires a permit from a distributed Redis/PostgreSQL named semaphore to limit global concurrent executions.",
        "reference_platform": "Distributed Semaphore / Celery Concurrency Gate",
        "upstream_pattern": "flow.concurrency.semaphore_acquire",
        "inputs": [{"name": "semaphore_name", "type": "string", "required": True}],
        "outputs": [{"name": "permit_granted", "type": "boolean"}],
        "properties": [
            {"name": "semaphore_name", "label": "Semaphore Lock Name", "type": "string", "required": True},
            {"name": "max_permits", "label": "Global Max Permits", "type": "number", "default_value": 5},
            {"name": "timeout_seconds", "label": "Acquire Timeout (s)", "type": "number", "default_value": 60}
        ],
        "governance_tags": ["Concurrency", "Semaphore", "Throttling"]
    },
    {
        "id": "ASYNC_SEMAPHORE_RELEASE",
        "name": "Semaphore Release",
        "category": "Async & Sync Orchestration",
        "icon": "CheckCircle",
        "description": "Releases a previously acquired permit back to the named distributed semaphore pool.",
        "reference_platform": "Distributed Semaphore Release",
        "upstream_pattern": "flow.concurrency.semaphore_release",
        "inputs": [{"name": "semaphore_name", "type": "string", "required": True}],
        "outputs": [{"name": "released", "type": "boolean"}],
        "properties": [{"name": "semaphore_name", "label": "Semaphore Lock Name", "type": "string", "required": True}],
        "governance_tags": ["Concurrency", "Semaphore"]
    },
    {
        "id": "ASYNC_MUTEX_LOCK",
        "name": "Mutex Lock",
        "category": "Async & Sync Orchestration",
        "icon": "Lock",
        "description": "Obtains an exclusive mutual exclusion lock on a named resource to prevent race conditions across nodes.",
        "reference_platform": "Redis Redlock / PostgreSQL Advisory Lock",
        "upstream_pattern": "flow.concurrency.mutex_lock",
        "inputs": [{"name": "lock_name", "type": "string", "required": True}],
        "outputs": [{"name": "lock_acquired", "type": "boolean"}, {"name": "lock_token", "type": "string"}],
        "properties": [
            {"name": "lock_name", "label": "Unique Lock Resource Key", "type": "string", "required": True},
            {"name": "ttl_seconds", "label": "Lock Lease Expiry / TTL (s)", "type": "number", "default_value": 300}
        ],
        "governance_tags": ["Concurrency", "Mutex", "Exclusion"]
    },
    {
        "id": "ASYNC_MUTEX_UNLOCK",
        "name": "Mutex Unlock",
        "category": "Async & Sync Orchestration",
        "icon": "Unlock",
        "description": "Releases an exclusive mutual exclusion lock using the owner lease token.",
        "reference_platform": "Redis Redlock Unlock",
        "upstream_pattern": "flow.concurrency.mutex_unlock",
        "inputs": [{"name": "lock_name", "type": "string", "required": True}, {"name": "lock_token", "type": "string", "required": True}],
        "outputs": [{"name": "unlocked", "type": "boolean"}],
        "properties": [
            {"name": "lock_name", "label": "Unique Lock Resource Key", "type": "string", "required": True},
            {"name": "lock_token", "label": "Owner Lease Token", "type": "string", "required": True}
        ],
        "governance_tags": ["Concurrency", "Mutex"]
    },
    {
        "id": "ASYNC_EVENT_WAIT",
        "name": "Event Wait / Signal",
        "category": "Async & Sync Orchestration",
        "icon": "Bell",
        "description": "Pauses workflow execution until an external business event or webhook signal with correlation ID arrives.",
        "reference_platform": "Temporal SignalWithStart / Camunda Intermediate Catch Event",
        "upstream_pattern": "flow.event.wait",
        "inputs": [{"name": "event_type", "type": "string", "required": True}, {"name": "correlation_id", "type": "string", "required": True}],
        "outputs": [{"name": "event_payload", "type": "json"}],
        "properties": [
            {"name": "event_type", "label": "Event Type / Topic", "type": "string", "required": True},
            {"name": "correlation_id", "label": "Correlation Key", "type": "binding", "required": True},
            {"name": "timeout_seconds", "label": "Timeout (s)", "type": "number", "default_value": 86400}
        ],
        "governance_tags": ["Event", "Signal", "Temporal"]
    },
    {
        "id": "ASYNC_CANCEL_TOKEN",
        "name": "Cancellation Token Trigger",
        "category": "Async & Sync Orchestration",
        "icon": "XCircle",
        "description": "Broadcasts a cooperative cancellation signal to abort in-flight child activities and worker threads.",
        "reference_platform": "C# CancellationTokenSource / Go context.WithCancel",
        "upstream_pattern": "flow.cancellation.token",
        "inputs": [{"name": "target_flow_id", "type": "string", "required": True}],
        "outputs": [{"name": "cancellation_sent", "type": "boolean"}],
        "properties": [
            {"name": "target_flow_id", "label": "Flow / Execution ID to Cancel", "type": "string", "required": True},
            {"name": "reason", "label": "Cancellation Reason", "type": "string", "default_value": "Aborted by Operator"}
        ],
        "governance_tags": ["Cancellation", "Governance"]
    },
    {
        "id": "ASYNC_TIMEOUT_GATE",
        "name": "Timeout Gate",
        "category": "Async & Sync Orchestration",
        "icon": "Timer",
        "description": "Enforces a strict execution deadline on downstream nodes; branches to alternative fallback on expiration.",
        "reference_platform": "Temporal Activity Timeout / Circuit Breaker",
        "upstream_pattern": "flow.timeout.gate",
        "inputs": [],
        "outputs": [{"name": "timed_out", "type": "boolean"}],
        "properties": [
            {"name": "timeout_seconds", "label": "Allowed Duration (Seconds)", "type": "number", "default_value": 30},
            {"name": "action_on_timeout", "label": "On Timeout", "type": "select", "default_value": "BRANCH", "options": [{"label": "Branch to Timeout Path", "value": "BRANCH"}, {"label": "Throw Flow Error", "value": "ERROR"}, {"label": "Return Default Values", "value": "DEFAULT"}]}
        ],
        "governance_tags": ["Timeout", "SLA", "Reliability"]
    },
    {
        "id": "ASYNC_CALLBACK_LISTEN",
        "name": "Callback Listener",
        "category": "Async & Sync Orchestration",
        "icon": "Radio",
        "description": "Generates a transient secure webhook callback URL and awaits HTTP POST payload return from 3rd party.",
        "reference_platform": "Temporal Activity Completion Callback / n8n Webhook Wait",
        "upstream_pattern": "flow.callback.listen",
        "inputs": [],
        "outputs": [{"name": "callback_url", "type": "string"}, {"name": "response_payload", "type": "json"}],
        "properties": [
            {"name": "timeout_seconds", "label": "Callback Lifetime (s)", "type": "number", "default_value": 3600},
            {"name": "expected_method", "label": "Expected Method", "type": "select", "default_value": "POST", "options": [{"label": "POST", "value": "POST"}, {"label": "PUT", "value": "PUT"}]}
        ],
        "governance_tags": ["Callback", "Webhook"]
    },
    {
        "id": "ASYNC_FAN_OUT_SPLIT",
        "name": "Fan-Out Parallel Split",
        "category": "Async & Sync Orchestration",
        "icon": "Split",
        "description": "Splits a single execution into multiple asynchronous parallel branches executing simultaneously.",
        "reference_platform": "BPMN Parallel Gateway / UiPath Parallel",
        "upstream_pattern": "flow.gateway.fan_out",
        "inputs": [],
        "outputs": [{"name": "branch_count", "type": "number"}],
        "properties": [
            {"name": "branch_names", "label": "Parallel Branches (Comma-separated)", "type": "string", "default_value": "BranchA, BranchB, BranchC"}
        ],
        "governance_tags": ["FanOut", "Parallel"]
    },
    {
        "id": "ASYNC_FAN_IN_AGGREGATOR",
        "name": "Fan-In Sync Aggregator",
        "category": "Async & Sync Orchestration",
        "icon": "Combine",
        "description": "Synchronizes and merges outputs from parallel fan-out branches back into a single consolidated graph flow.",
        "reference_platform": "BPMN Join Gateway / Temporal Aggregator",
        "upstream_pattern": "flow.gateway.fan_in",
        "inputs": [{"name": "branch_payloads", "type": "json", "required": True}],
        "outputs": [{"name": "consolidated_payload", "type": "json"}],
        "properties": [
            {"name": "aggregation_strategy", "label": "Aggregation Strategy", "type": "select", "default_value": "MergeDicts", "options": [{"label": "Merge Dictionaries", "value": "MergeDicts"}, {"label": "Array of Results", "value": "Array"}, {"label": "First Non-Null", "value": "FirstNonNull"}]}
        ],
        "governance_tags": ["FanIn", "Sync"]
    }
]

all_new = pdf_activities + terminal_activities + json_activities + xml_activities + crypto_activities + async_sync_activities
print(f"Total new activities generated: {len(all_new)}")
