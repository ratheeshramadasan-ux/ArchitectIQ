import pytest
from fastapi.testclient import TestClient
from main import app
from activity_sdk import list_enhanced_activities, get_enhanced_activity

client = TestClient(app)

def test_enterprise_categories_and_activities():
    """Verify all 53 new activities across 5 specialized enterprise categories."""
    res = client.get("/designer/activities?studio_id=flow")
    assert res.status_code == 200
    data = res.json()
    assert data["total"] >= 191
    categories = data["categories"]

    assert "DataTable Management" in categories
    assert "Microsoft Office" in categories
    assert "File Operations" in categories
    assert "Folder Operations" in categories
    assert "FTP & SFTP Transfer" in categories
    assert "Screenshot & Screen Capture" in categories

def test_datatable_management_activities():
    """Verify DataTable Management activities and test execution."""
    res = client.get("/designer/activities?category=DataTable Management")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) == 11
    act_ids = [a["id"] for a in acts]
    assert "DT_BUILD_DATATABLE" in act_ids
    assert "DT_READ_RANGE" in act_ids
    assert "DT_FILTER_DATATABLE" in act_ids
    assert "DT_FOR_EACH_ROW" in act_ids
    assert "DT_JOIN_DATATABLES" in act_ids
    assert "DT_SORT_DATATABLE" in act_ids
    assert "DT_ADD_DATA_COLUMN" in act_ids
    assert "DT_ADD_DATA_ROW" in act_ids
    assert "DT_REMOVE_DATA_ROW" in act_ids
    assert "DT_CLEAR_DATATABLE" in act_ids
    assert "DT_OUTPUT_DATATABLE" in act_ids

    # Test DT_BUILD_DATATABLE execution
    res_test = client.post("/designer/activities/DT_BUILD_DATATABLE/test", json={"mode": "sandbox", "test_inputs": {}})
    assert res_test.status_code == 200
    test_out = res_test.json()
    assert test_out["status"] == "COMPLETED"
    assert "data_table" in test_out["outputs"]
    assert test_out["outputs"]["data_table"]["row_count"] == 3

def test_microsoft_office_activities():
    """Verify Microsoft Office activities (Outlook, Excel, Word, PPT, OneNote) and test execution."""
    res = client.get("/designer/activities?category=Microsoft Office")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) >= 21
    act_ids = [a["id"] for a in acts]

    # Outlook
    assert "MSO_OUTLOOK_SEND_MAIL" in act_ids
    assert "MSO_OUTLOOK_GET_MESSAGES" in act_ids
    assert "MSO_OUTLOOK_SAVE_ATTACHMENTS" in act_ids
    assert "MSO_OUTLOOK_MOVE_MAIL" in act_ids

    # Excel
    assert "MSO_EXCEL_READ_RANGE" in act_ids
    assert "MSO_EXCEL_WRITE_RANGE" in act_ids
    assert "MSO_EXCEL_APPEND_RANGE" in act_ids
    assert "MSO_EXCEL_GET_SET_CELL" in act_ids
    assert "MSO_EXCEL_AUTOFIT_COLUMNS" in act_ids
    assert "MSO_EXCEL_RUN_MACRO" in act_ids

    # Word
    assert "MSO_WORD_READ_DOC" in act_ids
    assert "MSO_WORD_REPLACE_TEXT" in act_ids
    assert "MSO_WORD_APPEND_TEXT" in act_ids
    assert "MSO_WORD_EXPORT_PDF" in act_ids

    # PowerPoint
    assert "MSO_PPT_OPEN_PRES" in act_ids
    assert "MSO_PPT_ADD_SLIDE" in act_ids
    assert "MSO_PPT_REPLACE_TEXT" in act_ids
    assert "MSO_PPT_EXPORT_PDF" in act_ids

    # OneNote
    assert "MSO_ONENOTE_GET_PAGES" in act_ids
    assert "MSO_ONENOTE_CREATE_PAGE" in act_ids
    assert "MSO_ONENOTE_APPEND_NOTE" in act_ids

    # Test Excel Read Range execution
    res_test_excel = client.post("/designer/activities/MSO_EXCEL_READ_RANGE/test", json={"mode": "sandbox", "test_inputs": {}})
    assert res_test_excel.status_code == 200
    assert "data_table" in res_test_excel.json()["outputs"]

    # Test Outlook Send Mail execution
    res_test_outlook = client.post("/designer/activities/MSO_OUTLOOK_SEND_MAIL/test", json={"mode": "sandbox", "test_inputs": {"to": "ops@citibank.com"}})
    assert res_test_outlook.status_code == 200
    assert res_test_outlook.json()["outputs"]["sent_status"] == "SENT"

def test_file_and_folder_operations():
    """Verify Text File and Folder Operation activities."""
    res_files = client.get("/designer/activities?category=File Operations")
    assert res_files.status_code == 200
    file_ids = [a["id"] for a in res_files.json()["activities"]]
    assert len(file_ids) == 6
    assert "FILE_READ_TEXT" in file_ids
    assert "FILE_WRITE_TEXT" in file_ids
    assert "FILE_APPEND_TEXT" in file_ids
    assert "FILE_REPLACE_TEXT" in file_ids
    assert "FILE_EXISTS" in file_ids
    assert "FILE_DELETE" in file_ids

    res_folders = client.get("/designer/activities?category=Folder Operations")
    assert res_folders.status_code == 200
    folder_ids = [a["id"] for a in res_folders.json()["activities"]]
    assert len(folder_ids) == 7
    assert "FOLDER_CREATE" in folder_ids
    assert "FOLDER_DELETE" in folder_ids
    assert "FOLDER_MOVE_RENAME" in folder_ids
    assert "FOLDER_EXISTS" in folder_ids
    assert "FOLDER_GET_FILES" in folder_ids
    assert "FOLDER_GET_SUBFOLDERS" in folder_ids
    assert "FOLDER_COPY" in folder_ids

def test_ftp_and_sftp_transfer():
    """Verify FTP & SFTP activities."""
    res_sftp = client.get("/designer/activities?category=FTP%20%26%20SFTP%20Transfer")
    assert res_sftp.status_code == 200
    sftp_ids = [a["id"] for a in res_sftp.json()["activities"]]
    assert len(sftp_ids) == 8
    assert "SFTP_CONNECT" in sftp_ids
    assert "SFTP_UPLOAD" in sftp_ids
    assert "SFTP_DOWNLOAD" in sftp_ids
    assert "SFTP_LIST_DIRECTORY" in sftp_ids
    assert "SFTP_DELETE_FILE" in sftp_ids
    assert "SFTP_DISCONNECT" in sftp_ids
    assert "FTP_UPLOAD" in sftp_ids
    assert "FTP_DOWNLOAD" in sftp_ids

def test_system_and_shell_activities():
    """Verify System & Shell activities (SYS_SERVICE_CONTROL, SYS_CMD_EXECUTE, SYS_PROCESS_KILL)."""
    res = client.get("/designer/activities?category=System%20%26%20Shell")
    assert res.status_code == 200
    ids = [a["id"] for a in res.json()["activities"]]
    assert "SYS_SERVICE_CONTROL" in ids
    assert "SYS_CMD_EXECUTE" in ids
    assert "SYS_PROCESS_KILL" in ids

    # Test service start execution
    res_svc = client.post("/designer/activities/SYS_SERVICE_CONTROL/test", json={"mode": "sandbox", "test_inputs": {"service_name": "Spooler", "action": "START"}})
    assert res_svc.status_code == 200
    assert res_svc.json()["outputs"]["is_running"] is True

def test_scripting_and_code_assistance_activities():
    """Verify Scripting & Code Assistance activities (VBScript, JavaScript, PowerShell)."""
    res = client.get("/designer/activities?category=Scripting%20%26%20Code%20Assistance")
    assert res.status_code == 200
    ids = [a["id"] for a in res.json()["activities"]]
    assert "SCRIPT_VBSCRIPT_EXECUTE" in ids
    assert "SCRIPT_JAVASCRIPT_EXECUTE" in ids
    assert "SCRIPT_POWERSHELL_EXECUTE" in ids

    # Test JavaScript sandbox execution
    res_js = client.post("/designer/activities/SCRIPT_JAVASCRIPT_EXECUTE/test", json={"mode": "sandbox", "test_inputs": {"script_code": "return { greeting: 'Hello' };"}})
    assert res_js.status_code == 200
    assert "result" in res_js.json()["outputs"]

def test_screenshot_and_screen_capture_activities():
    """Verify Screenshot & Screen Capture category, its 14 activities, contracts, and test execution."""
    res_flow = client.get("/designer/activities?studio_id=flow")
    assert res_flow.status_code == 200
    assert "Screenshot & Screen Capture" in res_flow.json()["categories"]

    res = client.get("/designer/activities?category=Screenshot%20%26%20Screen%20Capture")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) == 14
    ids = [a["id"] for a in acts]

    expected_ids = [
        "SCREEN_CAPTURE_FULL",
        "SCREEN_CAPTURE_ACTIVE_WINDOW",
        "SCREEN_CAPTURE_APP_WINDOW",
        "SCREEN_CAPTURE_REGION",
        "SCREEN_CAPTURE_UI_ELEMENT",
        "SCREEN_CAPTURE_BROWSER_PAGE",
        "SCREEN_CAPTURE_FULL_WEB_PAGE",
        "SCREEN_CAPTURE_TERMINAL",
        "SCREEN_SAVE_SCREENSHOT",
        "SCREEN_TO_VARIABLE",
        "SCREEN_COMPARE_SCREENSHOTS",
        "SCREEN_ANNOTATE_SCREENSHOT",
        "SCREEN_CAPTURE_ON_ERROR",
        "SCREEN_ATTACH_SCREENSHOT",
    ]
    for expected_id in expected_ids:
        assert expected_id in ids

    # Check Save Screenshot exposes required enterprise properties
    save_act = next(a for a in acts if a["id"] == "SCREEN_SAVE_SCREENSHOT")
    prop_names = [p["name"] for p in save_act["properties"]]
    assert "file_name" in prop_names
    assert "output_format" in prop_names
    assert "destination" in prop_names
    assert "overwrite_policy" in prop_names
    assert "image_quality" in prop_names
    assert "retention_policy" in prop_names
    assert "output_artifact_id" in prop_names

    # Test SCREEN_CAPTURE_FULL execution
    res_cap = client.post("/designer/activities/SCREEN_CAPTURE_FULL/test", json={"mode": "sandbox", "test_inputs": {}})
    assert res_cap.status_code == 200
    assert res_cap.json()["status"] == "COMPLETED"

    # Test SCREEN_SAVE_SCREENSHOT execution
    res_save = client.post("/designer/activities/SCREEN_SAVE_SCREENSHOT/test", json={"mode": "sandbox", "test_inputs": {}})
    assert res_save.status_code == 200
    assert res_save.json()["status"] == "COMPLETED"

    # Test SCREEN_COMPARE_SCREENSHOTS execution
    res_comp = client.post("/designer/activities/SCREEN_COMPARE_SCREENSHOTS/test", json={"mode": "sandbox", "test_inputs": {}})
    assert res_comp.status_code == 200
    assert res_comp.json()["status"] == "COMPLETED"


def test_pdf_and_documents_activities():
    """Verify GAP-005: PDF & Documents (13 activities)."""
    res = client.get("/designer/activities?category=PDF%20%26%20Documents")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) == 13
    ids = [a["id"] for a in acts]
    assert "PDF_READ_DOCUMENT" in ids
    assert "PDF_EXTRACT_TEXT" in ids
    assert "PDF_EXTRACT_TABLES" in ids
    assert "PDF_MERGE" in ids
    assert "PDF_SPLIT" in ids
    assert "PDF_PROTECT_ENCRYPT" in ids
    assert "PDF_DIGITAL_SIGN" in ids
    assert "PDF_ROTATE_PAGES" in ids
    assert "PDF_ADD_WATERMARK" in ids
    assert "PDF_OCR_SCAN" in ids
    assert "PDF_EXTRACT_METADATA" in ids
    assert "PDF_FILL_FORM_FIELDS" in ids
    assert "PDF_CONVERT_FORMAT" in ids


def test_ibm_terminal_and_mainframe_activities():
    """Verify GAP-006: IBM Terminal & Mainframe (12 activities)."""
    res = client.get("/designer/activities?category=IBM%20Terminal%20%26%20Mainframe")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) == 12
    ids = [a["id"] for a in acts]
    assert "TERM_OPEN_SESSION" in ids
    assert "TERM_CLOSE_SESSION" in ids
    assert "TERM_READ_SCREEN" in ids
    assert "TERM_SET_FIELD" in ids
    assert "TERM_SEND_PF_KEY" in ids
    assert "TERM_WAIT_SCREEN" in ids
    assert "TERM_READ_COORDINATES" in ids
    assert "TERM_WRITE_TEXT_AT_CURSOR" in ids
    assert "TERM_GET_CURSOR_POS" in ids
    assert "TERM_CAPTURE_SCREEN" in ids
    assert "TERM_EXEC_TRANSACTION" in ids
    assert "TERM_ATTACH_SESSION" in ids


def test_json_and_xml_activities():
    """Verify GAP-007: JSON Data Processing (10 activities) and XML & SOAP Services (12 activities)."""
    res_json = client.get("/designer/activities?category=JSON%20Data%20Processing")
    assert res_json.status_code == 200
    json_ids = [a["id"] for a in res_json.json()["activities"]]
    assert len(json_ids) == 10
    assert "JSON_PARSE" in json_ids
    assert "JSON_SERIALIZE" in json_ids
    assert "JSON_PATH_QUERY" in json_ids
    assert "JSON_POINTER_QUERY" in json_ids
    assert "JSON_VALIDATE_SCHEMA" in json_ids
    assert "JSON_TRANSFORM" in json_ids
    assert "JSON_MERGE_OBJECTS" in json_ids
    assert "JSON_COMPARE_DIFF" in json_ids
    assert "JSON_PATCH_RFC6902" in json_ids
    assert "JSON_FLATTEN" in json_ids

    res_xml = client.get("/designer/activities?category=XML%20%26%20SOAP%20Services")
    assert res_xml.status_code == 200
    xml_ids = [a["id"] for a in res_xml.json()["activities"]]
    assert len(xml_ids) == 12
    assert "XML_PARSE" in xml_ids
    assert "XML_SERIALIZE" in xml_ids
    assert "XML_XPATH_QUERY" in xml_ids
    assert "XML_XSLT_TRANSFORM" in xml_ids
    assert "XML_VALIDATE_XSD" in xml_ids
    assert "XML_GET_ELEMENT_ATTR" in xml_ids
    assert "XML_SET_ELEMENT_ATTR" in xml_ids
    assert "XML_NAMESPACE_MANAGE" in xml_ids
    assert "XML_SOAP_REQUEST" in xml_ids
    assert "XML_TO_JSON" in xml_ids
    assert "JSON_TO_XML" in xml_ids
    assert "XML_CANONICALIZE_C14N" in xml_ids


def test_cryptography_activities():
    """Verify GAP-008: Cryptography & Security (12 activities)."""
    res = client.get("/designer/activities?category=Cryptography%20%26%20Security")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) == 12
    ids = [a["id"] for a in acts]
    assert "CRYPTO_AES_GCM_ENCRYPT" in ids
    assert "CRYPTO_AES_GCM_DECRYPT" in ids
    assert "CRYPTO_HASH_DATA" in ids
    assert "CRYPTO_HMAC_GENERATE" in ids
    assert "CRYPTO_DIGITAL_SIGN" in ids
    assert "CRYPTO_DIGITAL_VERIFY" in ids
    assert "CRYPTO_GENERATE_KEYPAIR" in ids
    assert "CRYPTO_KMS_VAULT_OP" in ids
    assert "CRYPTO_FORMAT_PRESERVING_ENC" in ids
    assert "CRYPTO_MASK_SENSITIVE_DATA" in ids
    assert "CRYPTO_TOKENIZE_DATA" in ids
    assert "CRYPTO_DETOKENIZE_DATA" in ids


def test_async_and_sync_orchestration_activities():
    """Verify GAP-009: Async & Sync Orchestration (15 activities)."""
    res = client.get("/designer/activities?category=Async%20%26%20Sync%20Orchestration")
    assert res.status_code == 200
    acts = res.json()["activities"]
    assert len(acts) == 15
    ids = [a["id"] for a in acts]
    assert "ASYNC_INVOKE_FLOW" in ids
    assert "ASYNC_AWAIT_TASK" in ids
    assert "ASYNC_PARALLEL_FOR_EACH" in ids
    assert "ASYNC_WAIT_ALL_BARRIER" in ids
    assert "ASYNC_WAIT_ANY_FIRST" in ids
    assert "ASYNC_SEMAPHORE_ACQUIRE" in ids
    assert "ASYNC_SEMAPHORE_RELEASE" in ids
    assert "ASYNC_MUTEX_LOCK" in ids
    assert "ASYNC_MUTEX_UNLOCK" in ids
    assert "ASYNC_EVENT_WAIT" in ids
    assert "ASYNC_CANCEL_TOKEN" in ids
    assert "ASYNC_TIMEOUT_GATE" in ids
    assert "ASYNC_CALLBACK_LISTEN" in ids
    assert "ASYNC_FAN_OUT_SPLIT" in ids
    assert "ASYNC_FAN_IN_AGGREGATOR" in ids



