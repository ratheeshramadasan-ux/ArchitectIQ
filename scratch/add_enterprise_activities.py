import re

NEW_ACTIVITIES = '''
    # -------------------------------------------------------------------------
    # 13. DATATABLE MANAGEMENT
    # -------------------------------------------------------------------------
    ActivityContract(
        id="DT_BUILD_DATATABLE",
        name="Build Data Table",
        category="DataTable Management",
        icon="Table",
        description="Construct an in-memory structured DataTable defining column schemas, types, and default rows.",
        reference_platform="UiPath.Core.Activities.BuildDataTable",
        upstream_pattern="datatable.builder.create",
        inputs=[
            {"name": "columns_def", "type": "array", "description": "Column definitions with name and type"},
            {"name": "initial_rows", "type": "array", "description": "Initial row values"},
        ],
        outputs=[
            {"name": "data_table", "type": "datatable", "description": "Constructed in-memory DataTable object"},
            {"name": "row_count", "type": "number", "description": "Total rows in table"},
            {"name": "column_count", "type": "number", "description": "Total columns in table"},
        ],
        properties=[
            PropertyFieldSpec(name="table_name", label="Table Identifier", type="string", default_value="ClaimsDataTable"),
            PropertyFieldSpec(name="columns_schema", label="Columns Definition (JSON)", type="textarea", default_value='[{"name": "ClaimID", "type": "String"}, {"name": "PatientName", "type": "String"}, {"name": "AmountUSD", "type": "Double"}, {"name": "Status", "type": "String"}]', required=True),
            PropertyFieldSpec(name="allow_null_values", label="Allow Null Values", type="boolean", default_value=True),
        ],
        governance_tags=["datatable", "in_memory", "tabular_data"],
    ),
    ActivityContract(
        id="DT_READ_RANGE",
        name="Read Range to DataTable",
        category="DataTable Management",
        icon="Sheet",
        description="Read structured records from CSV, Excel, or database query directly into an in-memory DataTable.",
        reference_platform="UiPath.Excel.Activities.ReadRange",
        upstream_pattern="datatable.io.read_range",
        inputs=[
            {"name": "source_path", "type": "string", "description": "File path or data connection URI"},
            {"name": "sheet_name", "type": "string", "description": "Sheet name for workbook sources"},
            {"name": "range", "type": "string", "description": "Cell range such as A1:G50"},
        ],
        outputs=[
            {"name": "data_table", "type": "datatable", "description": "Populated DataTable"},
            {"name": "row_count", "type": "number", "description": "Number of rows read"},
        ],
        properties=[
            PropertyFieldSpec(name="source_path", label="Workbook / File Path", type="string", default_value="claims_inbound.xlsx", required=True),
            PropertyFieldSpec(name="sheet_name", label="Sheet Name", type="string", default_value="Sheet1"),
            PropertyFieldSpec(name="range", label="Range (Leave blank for entire sheet)", type="string", default_value=""),
            PropertyFieldSpec(name="has_headers", label="First Row Contains Headers", type="boolean", default_value=True),
        ],
        governance_tags=["datatable", "excel", "csv", "read_range"],
    ),
    ActivityContract(
        id="DT_FILTER_DATATABLE",
        name="Filter Data Table",
        category="DataTable Management",
        icon="Filter",
        description="Filter rows in a DataTable by column comparison rules with AND/OR logic (Keep or Remove rows).",
        reference_platform="UiPath.Core.Activities.FilterDataTable",
        upstream_pattern="datatable.transform.filter",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "Input DataTable to filter"},
            {"name": "filter_expression", "type": "expression", "description": "Evaluation criteria"},
        ],
        outputs=[
            {"name": "filtered_table", "type": "datatable", "description": "DataTable containing matching rows"},
            {"name": "matched_rows_count", "type": "number", "description": "Number of matched rows"},
        ],
        properties=[
            PropertyFieldSpec(name="filter_action", label="Filter Action", type="select", options=[{"label": "Keep Matching Rows", "value": "KEEP"}, {"label": "Remove Matching Rows", "value": "REMOVE"}], default_value="KEEP"),
            PropertyFieldSpec(name="column_name", label="Filter Column", type="string", default_value="Status"),
            PropertyFieldSpec(name="operator", label="Operator", type="select", options=[{"label": "Equals (==)", "value": "=="}, {"label": "Not Equals (!=)", "value": "!="}, {"label": "Greater Than (>)", "value": ">"}, {"label": "Less Than (<)", "value": "<"}, {"label": "Contains", "value": "contains"}, {"label": "Starts With", "value": "starts_with"}, {"label": "Is Empty", "value": "is_empty"}], default_value="=="),
            PropertyFieldSpec(name="compare_value", label="Comparison Value", type="string", default_value="APPROVED"),
        ],
        governance_tags=["datatable", "filter", "query"],
    ),
    ActivityContract(
        id="DT_FOR_EACH_ROW",
        name="For Each Row in DataTable",
        category="DataTable Management",
        icon="Repeat",
        description="Iterate sequentially through each DataRow in a DataTable, exposing CurrentRow and RowIndex.",
        reference_platform="UiPath.Core.Activities.ForEachRow",
        upstream_pattern="datatable.iterator.for_each",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "DataTable to iterate over"},
        ],
        outputs=[
            {"name": "current_row", "type": "object", "description": "Active row dictionary / DataRow"},
            {"name": "row_index", "type": "number", "description": "Zero-based row index"},
            {"name": "total_rows", "type": "number", "description": "Total rows in iteration"},
        ],
        properties=[
            PropertyFieldSpec(name="data_table_var", label="DataTable Variable", type="binding", default_value="{{variables.ClaimsDataTable}}", required=True),
            PropertyFieldSpec(name="break_condition", label="Break Condition (Expression)", type="expression", default_value=""),
            PropertyFieldSpec(name="max_iterations", label="Max Iterations (0 for all)", type="number", default_value=0),
        ],
        governance_tags=["datatable", "loop", "iterator"],
    ),
    ActivityContract(
        id="DT_JOIN_DATATABLES",
        name="Join Data Tables",
        category="DataTable Management",
        icon="GitMerge",
        description="Combine two DataTables using Inner Join, Left Outer Join, or Full Join on matching key columns.",
        reference_platform="UiPath.Core.Activities.JoinDataTables",
        upstream_pattern="datatable.relational.join",
        inputs=[
            {"name": "table_primary", "type": "datatable", "description": "Primary (left) DataTable"},
            {"name": "table_secondary", "type": "datatable", "description": "Secondary (right) DataTable"},
        ],
        outputs=[
            {"name": "joined_table", "type": "datatable", "description": "Combined relational DataTable"},
            {"name": "result_rows_count", "type": "number", "description": "Result row count"},
        ],
        properties=[
            PropertyFieldSpec(name="join_type", label="Join Type", type="select", options=[{"label": "Inner Join", "value": "INNER"}, {"label": "Left Outer Join", "value": "LEFT_OUTER"}, {"label": "Full Outer Join", "value": "FULL_OUTER"}], default_value="INNER"),
            PropertyFieldSpec(name="primary_key", label="Left Table Join Column", type="string", default_value="PatientID", required=True),
            PropertyFieldSpec(name="secondary_key", label="Right Table Join Column", type="string", default_value="MemberID", required=True),
        ],
        governance_tags=["datatable", "relational", "join"],
    ),
    ActivityContract(
        id="DT_SORT_DATATABLE",
        name="Sort Data Table",
        category="DataTable Management",
        icon="ArrowUpDown",
        description="Sort rows of a DataTable in Ascending or Descending order by one or more specified columns.",
        reference_platform="UiPath.Core.Activities.SortDataTable",
        upstream_pattern="datatable.order.sort",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "DataTable to sort"},
        ],
        outputs=[
            {"name": "sorted_table", "type": "datatable", "description": "Sorted DataTable"},
        ],
        properties=[
            PropertyFieldSpec(name="sort_column", label="Sort Column Name", type="string", default_value="AmountUSD", required=True),
            PropertyFieldSpec(name="sort_direction", label="Direction", type="select", options=[{"label": "Ascending (A-Z, 0-9)", "value": "ASC"}, {"label": "Descending (Z-A, 9-0)", "value": "DESC"}], default_value="ASC"),
        ],
        governance_tags=["datatable", "sort", "ordering"],
    ),
    ActivityContract(
        id="DT_ADD_DATA_COLUMN",
        name="Add Data Column",
        category="DataTable Management",
        icon="PlusCircle",
        description="Add a new column with specified name, data type, and optional default expression to a DataTable.",
        reference_platform="UiPath.Core.Activities.AddDataColumn",
        upstream_pattern="datatable.schema.add_column",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "DataTable to augment"},
        ],
        outputs=[
            {"name": "updated_table", "type": "datatable", "description": "DataTable with newly added column"},
        ],
        properties=[
            PropertyFieldSpec(name="column_name", label="New Column Name", type="string", default_value="AdjudicationDate", required=True),
            PropertyFieldSpec(name="data_type", label="Data Type", type="select", options=[{"label": "String", "value": "String"}, {"label": "Int32", "value": "Int32"}, {"label": "Double", "value": "Double"}, {"label": "Boolean", "value": "Boolean"}, {"label": "DateTime", "value": "DateTime"}, {"label": "Object", "value": "Object"}], default_value="String"),
            PropertyFieldSpec(name="default_value", label="Default Value / Expression", type="string", default_value=""),
        ],
        governance_tags=["datatable", "schema", "column"],
    ),
    ActivityContract(
        id="DT_ADD_DATA_ROW",
        name="Add Data Row",
        category="DataTable Management",
        icon="ListPlus",
        description="Append a new row of values to an existing DataTable from an Array or Key-Value Dictionary.",
        reference_platform="UiPath.Core.Activities.AddDataRow",
        upstream_pattern="datatable.data.add_row",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "Target DataTable"},
            {"name": "row_values", "type": "array", "description": "Row values array or object"},
        ],
        outputs=[
            {"name": "updated_table", "type": "datatable", "description": "DataTable with row appended"},
            {"name": "new_row_index", "type": "number", "description": "Index of newly added row"},
        ],
        properties=[
            PropertyFieldSpec(name="array_row", label="Row Values (Array or JSON)", type="textarea", default_value='["CLM-9921", "Alice Vance", 1240.50, "SUBMITTED"]', required=True),
        ],
        governance_tags=["datatable", "row", "insert"],
    ),
    ActivityContract(
        id="DT_REMOVE_DATA_ROW",
        name="Remove Data Row",
        category="DataTable Management",
        icon="Trash2",
        description="Remove a specific row from a DataTable by row index or predicate match.",
        reference_platform="UiPath.Core.Activities.RemoveDataRow",
        upstream_pattern="datatable.data.remove_row",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "Target DataTable"},
        ],
        outputs=[
            {"name": "updated_table", "type": "datatable", "description": "DataTable with row removed"},
            {"name": "removed_count", "type": "number", "description": "Count of rows removed"},
        ],
        properties=[
            PropertyFieldSpec(name="row_index", label="Row Index (0-based)", type="number", default_value=0),
        ],
        governance_tags=["datatable", "row", "delete"],
    ),
    ActivityContract(
        id="DT_CLEAR_DATATABLE",
        name="Clear Data Table",
        category="DataTable Management",
        icon="Eraser",
        description="Remove all rows and data records from a DataTable while preserving its column schema.",
        reference_platform="UiPath.Core.Activities.ClearDataTable",
        upstream_pattern="datatable.data.clear",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "DataTable to clear"},
        ],
        outputs=[
            {"name": "cleared_table", "type": "datatable", "description": "Empty DataTable retaining column headers"},
        ],
        properties=[],
        governance_tags=["datatable", "clear", "cleanup"],
    ),
    ActivityContract(
        id="DT_OUTPUT_DATATABLE",
        name="Output Data Table as Text / CSV",
        category="DataTable Management",
        icon="FileSpreadsheet",
        description="Serialize an in-memory DataTable into CSV text, JSON array, or markdown formatted table.",
        reference_platform="UiPath.Core.Activities.OutputDataTable",
        upstream_pattern="datatable.export.serialize",
        inputs=[
            {"name": "data_table", "type": "datatable", "description": "DataTable to serialize"},
        ],
        outputs=[
            {"name": "csv_text", "type": "string", "description": "Serialized CSV formatted text"},
            {"name": "json_string", "type": "string", "description": "Serialized JSON array string"},
        ],
        properties=[
            PropertyFieldSpec(name="output_format", label="Output Format", type="select", options=[{"label": "CSV (Comma Delimited)", "value": "CSV"}, {"label": "JSON Array", "value": "JSON"}, {"label": "TSV (Tab Delimited)", "value": "TSV"}, {"label": "Markdown Table", "value": "MARKDOWN"}], default_value="CSV"),
            PropertyFieldSpec(name="include_headers", label="Include Column Headers", type="boolean", default_value=True),
        ],
        governance_tags=["datatable", "export", "csv", "json"],
    ),

    # -------------------------------------------------------------------------
    # 14. MICROSOFT OFFICE (OUTLOOK, EXCEL, WORD, POWERPOINT, ONENOTE)
    # -------------------------------------------------------------------------
    # Outlook
    ActivityContract(
        id="MSO_OUTLOOK_SEND_MAIL",
        name="Send Outlook Mail",
        category="Microsoft Office",
        icon="Mail",
        description="Send an email message via local Outlook desktop client or Microsoft 365 Exchange with attachments.",
        reference_platform="UiPath.Mail.Outlook.Activities.SendOutlookMail",
        upstream_pattern="office365.outlook.send_mail",
        inputs=[
            {"name": "to", "type": "string", "description": "Primary recipients (semicolon separated)"},
            {"name": "subject", "type": "string", "description": "Email subject line"},
            {"name": "body", "type": "string", "description": "Email message body"},
            {"name": "attachments", "type": "array", "description": "List of file paths to attach"},
        ],
        outputs=[
            {"name": "message_id", "type": "string", "description": "Outlook generated message ID"},
            {"name": "sent_status", "type": "string", "description": "Delivery status (SENT/QUEUED)"},
        ],
        properties=[
            PropertyFieldSpec(name="to", label="To Recipient(s)", type="string", default_value="finance@enterprise.com", required=True),
            PropertyFieldSpec(name="cc", label="CC Recipient(s)", type="string", default_value=""),
            PropertyFieldSpec(name="subject", label="Subject", type="string", default_value="Monthly Adjudication Summary Report", required=True),
            PropertyFieldSpec(name="body", label="Message Body", type="textarea", default_value="Hello Team,\n\nPlease find the attached claims adjudication report.\n\nBest regards,\nArchitectIQ Bot", required=True),
            PropertyFieldSpec(name="is_body_html", label="Is HTML Body", type="boolean", default_value=False),
            PropertyFieldSpec(name="importance", label="Importance Level", type="select", options=[{"label": "Normal", "value": "NORMAL"}, {"label": "High", "value": "HIGH"}, {"label": "Low", "value": "LOW"}], default_value="NORMAL"),
            PropertyFieldSpec(name="account", label="Outlook Account / Mailbox", type="string", default_value=""),
        ],
        governance_tags=["msoffice", "outlook", "email", "communication"],
    ),
    ActivityContract(
        id="MSO_OUTLOOK_GET_MESSAGES",
        name="Get Outlook Messages",
        category="Microsoft Office",
        icon="Inbox",
        description="Retrieve incoming email messages from Outlook inbox or designated subfolder with filter criteria.",
        reference_platform="UiPath.Mail.Outlook.Activities.GetOutlookMailMessages",
        upstream_pattern="office365.outlook.get_messages",
        inputs=[
            {"name": "folder_name", "type": "string", "description": "Mailbox folder to read"},
        ],
        outputs=[
            {"name": "messages", "type": "array", "description": "List of Outlook Mail objects"},
            {"name": "message_count", "type": "number", "description": "Number of retrieved messages"},
        ],
        properties=[
            PropertyFieldSpec(name="folder_name", label="Mail Folder", type="string", default_value="Inbox", required=True),
            PropertyFieldSpec(name="filter_query", label="Filter (e.g. [Subject] = 'Claim')", type="string", default_value=""),
            PropertyFieldSpec(name="only_unread", label="Only Unread Messages", type="boolean", default_value=True),
            PropertyFieldSpec(name="mark_as_read", label="Mark Retrieved as Read", type="boolean", default_value=True),
            PropertyFieldSpec(name="top_count", label="Max Messages to Fetch", type="number", default_value=25),
        ],
        governance_tags=["msoffice", "outlook", "email", "inbound"],
    ),
    ActivityContract(
        id="MSO_OUTLOOK_SAVE_ATTACHMENTS",
        name="Save Mail Attachments",
        category="Microsoft Office",
        icon="Paperclip",
        description="Extract and download all file attachments from an Outlook message to a designated local folder.",
        reference_platform="UiPath.Mail.Activities.SaveMailAttachments",
        upstream_pattern="office365.outlook.save_attachments",
        inputs=[
            {"name": "message", "type": "object", "description": "Outlook Mail object"},
        ],
        outputs=[
            {"name": "saved_files", "type": "array", "description": "List of downloaded file paths"},
            {"name": "saved_count", "type": "number", "description": "Number of attachments saved"},
        ],
        properties=[
            PropertyFieldSpec(name="destination_folder", label="Destination Directory", type="string", default_value="C:/ArchitectIQ/InboundAttachments", required=True),
            PropertyFieldSpec(name="filter_extension", label="File Extension Filter (e.g. .pdf;.xlsx)", type="string", default_value=""),
            PropertyFieldSpec(name="overwrite", label="Overwrite Existing Files", type="boolean", default_value=True),
        ],
        governance_tags=["msoffice", "outlook", "attachment", "files"],
    ),
    ActivityContract(
        id="MSO_OUTLOOK_MOVE_MAIL",
        name="Move Outlook Mail",
        category="Microsoft Office",
        icon="FolderOutput",
        description="Move or archive processed email messages to a designated Outlook target folder.",
        reference_platform="UiPath.Mail.Outlook.Activities.MoveOutlookMessage",
        upstream_pattern="office365.outlook.move_message",
        inputs=[
            {"name": "message", "type": "object", "description": "Outlook message to move"},
        ],
        outputs=[
            {"name": "moved_status", "type": "string", "description": "Status (MOVED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="destination_folder", label="Destination Folder Name", type="string", default_value="Processed Claims", required=True),
        ],
        governance_tags=["msoffice", "outlook", "email", "archive"],
    ),

    # Excel
    ActivityContract(
        id="MSO_EXCEL_READ_RANGE",
        name="Excel Read Range",
        category="Microsoft Office",
        icon="FileSpreadsheet",
        description="Read cell data from an Excel workbook (.xlsx/.xls/.xlsm) sheet into an in-memory DataTable.",
        reference_platform="UiPath.Excel.Activities.ExcelReadRange",
        upstream_pattern="office365.excel.read_range",
        inputs=[
            {"name": "workbook_path", "type": "string", "description": "Path to Excel workbook"},
            {"name": "sheet_name", "type": "string", "description": "Target worksheet name"},
            {"name": "range", "type": "string", "description": "Cell range such as A1:D20"},
        ],
        outputs=[
            {"name": "data_table", "type": "datatable", "description": "Read DataTable containing sheet values"},
            {"name": "row_count", "type": "number", "description": "Number of rows read"},
        ],
        properties=[
            PropertyFieldSpec(name="workbook_path", label="Excel Workbook Path (.xlsx)", type="string", default_value="Financial_Report_2026.xlsx", required=True),
            PropertyFieldSpec(name="sheet_name", label="Sheet Name", type="string", default_value="Sheet1", required=True),
            PropertyFieldSpec(name="range", label="Cell Range (Empty for all used cells)", type="string", default_value=""),
            PropertyFieldSpec(name="has_headers", label="First Row Contains Headers", type="boolean", default_value=True),
            PropertyFieldSpec(name="read_formulas", label="Read Formulas Instead of Values", type="boolean", default_value=False),
        ],
        governance_tags=["msoffice", "excel", "spreadsheet", "read_range"],
    ),
    ActivityContract(
        id="MSO_EXCEL_WRITE_RANGE",
        name="Excel Write Range",
        category="Microsoft Office",
        icon="FileSpreadsheet",
        description="Write tabular data from a DataTable or Array into an Excel worksheet starting at a cell reference.",
        reference_platform="UiPath.Excel.Activities.ExcelWriteRange",
        upstream_pattern="office365.excel.write_range",
        inputs=[
            {"name": "workbook_path", "type": "string", "description": "Path to Excel workbook"},
            {"name": "sheet_name", "type": "string", "description": "Worksheet name"},
            {"name": "starting_cell", "type": "string", "description": "Upper-left starting cell (e.g. A1)"},
            {"name": "data_table", "type": "datatable", "description": "DataTable to write"},
        ],
        outputs=[
            {"name": "rows_written", "type": "number", "description": "Total rows written"},
        ],
        properties=[
            PropertyFieldSpec(name="workbook_path", label="Workbook Path", type="string", default_value="Output_Claims.xlsx", required=True),
            PropertyFieldSpec(name="sheet_name", label="Sheet Name", type="string", default_value="Summary", required=True),
            PropertyFieldSpec(name="starting_cell", label="Starting Cell", type="string", default_value="A1", required=True),
            PropertyFieldSpec(name="include_headers", label="Write Column Headers", type="boolean", default_value=True),
        ],
        governance_tags=["msoffice", "excel", "spreadsheet", "write_range"],
    ),
    ActivityContract(
        id="MSO_EXCEL_APPEND_RANGE",
        name="Excel Append Range",
        category="Microsoft Office",
        icon="ListPlus",
        description="Append rows from a DataTable to the bottom of an existing Excel worksheet table without overwriting.",
        reference_platform="UiPath.Excel.Activities.ExcelAppendRange",
        upstream_pattern="office365.excel.append_range",
        inputs=[
            {"name": "workbook_path", "type": "string", "description": "Workbook path"},
            {"name": "sheet_name", "type": "string", "description": "Sheet name"},
            {"name": "data_table", "type": "datatable", "description": "Rows to append"},
        ],
        outputs=[
            {"name": "rows_appended", "type": "number", "description": "Number of rows appended"},
        ],
        properties=[
            PropertyFieldSpec(name="workbook_path", label="Workbook Path", type="string", default_value="Audit_Log.xlsx", required=True),
            PropertyFieldSpec(name="sheet_name", label="Sheet Name", type="string", default_value="Sheet1", required=True),
        ],
        governance_tags=["msoffice", "excel", "spreadsheet", "append"],
    ),
    ActivityContract(
        id="MSO_EXCEL_GET_SET_CELL",
        name="Excel Get / Set Cell",
        category="Microsoft Office",
        icon="SquareDashedBottom",
        description="Read or write an individual cell value, formula, or comment in an Excel spreadsheet.",
        reference_platform="UiPath.Excel.Activities.GetCellValue",
        upstream_pattern="office365.excel.cell_op",
        inputs=[
            {"name": "workbook_path", "type": "string", "description": "Workbook path"},
            {"name": "cell_reference", "type": "string", "description": "Cell coordinate e.g. B12"},
        ],
        outputs=[
            {"name": "cell_value", "type": "any", "description": "Evaluated cell value"},
            {"name": "formula", "type": "string", "description": "Cell formula string"},
        ],
        properties=[
            PropertyFieldSpec(name="operation", label="Operation", type="select", options=[{"label": "Get Cell Value", "value": "GET"}, {"label": "Set Cell Value", "value": "SET_VAL"}, {"label": "Set Cell Formula", "value": "SET_FORMULA"}], default_value="GET"),
            PropertyFieldSpec(name="workbook_path", label="Workbook Path", type="string", default_value="Pricing.xlsx", required=True),
            PropertyFieldSpec(name="sheet_name", label="Sheet Name", type="string", default_value="Sheet1", required=True),
            PropertyFieldSpec(name="cell_reference", label="Cell Coordinate (e.g. C4)", type="string", default_value="C4", required=True),
            PropertyFieldSpec(name="cell_value", label="Value / Formula to Write", type="string", default_value=""),
        ],
        governance_tags=["msoffice", "excel", "cell"],
    ),
    ActivityContract(
        id="MSO_EXCEL_AUTOFIT_COLUMNS",
        name="Excel AutoFit & Format Range",
        category="Microsoft Office",
        icon="Maximize2",
        description="Auto-fit column widths, apply borders, color shading, and cell number formats across an Excel range.",
        reference_platform="UiPath.Excel.Activities.AutoFitX",
        upstream_pattern="office365.excel.autofit",
        inputs=[
            {"name": "workbook_path", "type": "string", "description": "Workbook path"},
        ],
        outputs=[
            {"name": "formatted", "type": "boolean", "description": "True if formatting applied"},
        ],
        properties=[
            PropertyFieldSpec(name="workbook_path", label="Workbook Path", type="string", default_value="Report.xlsx", required=True),
            PropertyFieldSpec(name="sheet_name", label="Sheet Name", type="string", default_value="Sheet1", required=True),
            PropertyFieldSpec(name="autofit_columns", label="AutoFit All Columns", type="boolean", default_value=True),
            PropertyFieldSpec(name="apply_header_style", label="Apply Corporate Header Style", type="boolean", default_value=True),
        ],
        governance_tags=["msoffice", "excel", "format"],
    ),
    ActivityContract(
        id="MSO_EXCEL_RUN_MACRO",
        name="Excel Run Macro / VBA",
        category="Microsoft Office",
        icon="Play",
        description="Execute a designated VBA Macro or Sub in an Excel Macro-Enabled workbook (.xlsm).",
        reference_platform="UiPath.Excel.Activities.ExecuteMacro",
        upstream_pattern="office365.excel.run_macro",
        inputs=[
            {"name": "workbook_path", "type": "string", "description": "Path to .xlsm workbook"},
            {"name": "macro_name", "type": "string", "description": "VBA Sub/Function name"},
            {"name": "macro_args", "type": "array", "description": "Arguments for macro invocation"},
        ],
        outputs=[
            {"name": "macro_result", "type": "any", "description": "Return value of VBA function"},
            {"name": "execution_time_ms", "type": "number", "description": "Macro run duration in milliseconds"},
        ],
        properties=[
            PropertyFieldSpec(name="workbook_path", label="Macro-Enabled Workbook (.xlsm)", type="string", default_value="Calculations.xlsm", required=True),
            PropertyFieldSpec(name="macro_name", label="Macro Procedure Name", type="string", default_value="CalculateUnderwritingRatio", required=True),
            PropertyFieldSpec(name="macro_arguments", label="Macro Arguments (Comma-separated)", type="string", default_value=""),
        ],
        governance_tags=["msoffice", "excel", "vba", "macro"],
    ),

    # Word
    ActivityContract(
        id="MSO_WORD_READ_DOC",
        name="Read Word Document",
        category="Microsoft Office",
        icon="FileText",
        description="Extract all plain text, paragraphs, headers, and table contents from a Microsoft Word document (.docx).",
        reference_platform="UiPath.Word.Activities.ReadText",
        upstream_pattern="office365.word.read_text",
        inputs=[
            {"name": "document_path", "type": "string", "description": "Path to Word document (.docx)"},
        ],
        outputs=[
            {"name": "document_text", "type": "string", "description": "Full extracted plain text"},
            {"name": "paragraph_count", "type": "number", "description": "Count of paragraphs"},
            {"name": "tables_count", "type": "number", "description": "Number of tables extracted"},
        ],
        properties=[
            PropertyFieldSpec(name="document_path", label="Word Document Path (.docx)", type="string", default_value="Contract_Template.docx", required=True),
            PropertyFieldSpec(name="extract_tables", label="Extract Tables as DataTables", type="boolean", default_value=True),
        ],
        governance_tags=["msoffice", "word", "document", "docx"],
    ),
    ActivityContract(
        id="MSO_WORD_REPLACE_TEXT",
        name="Replace Text in Word",
        category="Microsoft Office",
        icon="Replace",
        description="Find and replace placeholder strings, bookmark values, or regex tokens in a Word document template.",
        reference_platform="UiPath.Word.Activities.ReplaceText",
        upstream_pattern="office365.word.replace_text",
        inputs=[
            {"name": "document_path", "type": "string", "description": "Path to .docx file"},
            {"name": "search_text", "type": "string", "description": "Placeholder string (e.g. {{CUSTOMER_NAME}})"},
            {"name": "replace_text", "type": "string", "description": "Replacement value"},
        ],
        outputs=[
            {"name": "replacement_count", "type": "number", "description": "Number of occurrences replaced"},
        ],
        properties=[
            PropertyFieldSpec(name="document_path", label="Document Path (.docx)", type="string", default_value="Agreement_Draft.docx", required=True),
            PropertyFieldSpec(name="search_text", label="Find Text / Token", type="string", default_value="{{CLAIM_NUMBER}}", required=True),
            PropertyFieldSpec(name="replace_text", label="Replace With", type="string", default_value="CLM-982104-NY", required=True),
            PropertyFieldSpec(name="match_case", label="Match Case", type="boolean", default_value=True),
        ],
        governance_tags=["msoffice", "word", "template", "replace"],
    ),
    ActivityContract(
        id="MSO_WORD_APPEND_TEXT",
        name="Append Text to Word",
        category="Microsoft Office",
        icon="FilePlus",
        description="Append styled paragraphs, bullet lists, or headings to an existing Word document.",
        reference_platform="UiPath.Word.Activities.AppendText",
        upstream_pattern="office365.word.append_text",
        inputs=[
            {"name": "document_path", "type": "string", "description": "Path to .docx file"},
            {"name": "text_content", "type": "string", "description": "Text to append"},
        ],
        outputs=[
            {"name": "paragraphs_added", "type": "number", "description": "Number of paragraphs added"},
        ],
        properties=[
            PropertyFieldSpec(name="document_path", label="Document Path (.docx)", type="string", default_value="Audit_Findings.docx", required=True),
            PropertyFieldSpec(name="text_content", label="Text to Append", type="textarea", default_value="Section 4: Automated Adjudication Verified on 2026-11-20.", required=True),
            PropertyFieldSpec(name="style", label="Paragraph Style", type="select", options=[{"label": "Normal", "value": "Normal"}, {"label": "Heading 1", "value": "Heading 1"}, {"label": "Heading 2", "value": "Heading 2"}, {"label": "Bullet List", "value": "List Bullet"}], default_value="Normal"),
        ],
        governance_tags=["msoffice", "word", "append"],
    ),
    ActivityContract(
        id="MSO_WORD_EXPORT_PDF",
        name="Export Word to PDF",
        category="Microsoft Office",
        icon="FileDown",
        description="Convert and render a Microsoft Word document (.docx) to a PDF file.",
        reference_platform="UiPath.Word.Activities.ExportToPdf",
        upstream_pattern="office365.word.export_pdf",
        inputs=[
            {"name": "document_path", "type": "string", "description": "Path to input .docx file"},
            {"name": "output_pdf_path", "type": "string", "description": "Path for exported PDF"},
        ],
        outputs=[
            {"name": "pdf_path", "type": "string", "description": "Path to rendered PDF file"},
            {"name": "page_count", "type": "number", "description": "Total pages in rendered PDF"},
        ],
        properties=[
            PropertyFieldSpec(name="document_path", label="Input Word Document (.docx)", type="string", default_value="Final_Policy.docx", required=True),
            PropertyFieldSpec(name="output_pdf_path", label="Output PDF Path (.pdf)", type="string", default_value="Final_Policy.pdf", required=True),
        ],
        governance_tags=["msoffice", "word", "pdf", "export"],
    ),

    # PowerPoint
    ActivityContract(
        id="MSO_PPT_OPEN_PRES",
        name="Open Presentation",
        category="Microsoft Office",
        icon="Presentation",
        description="Open a PowerPoint presentation (.pptx), read slide metadata, layouts, and speaker notes.",
        reference_platform="UiPath.Presentations.Activities.PowerPointApplicationScope",
        upstream_pattern="office365.powerpoint.open",
        inputs=[
            {"name": "presentation_path", "type": "string", "description": "Path to .pptx presentation"},
        ],
        outputs=[
            {"name": "slide_count", "type": "number", "description": "Total slides in presentation"},
            {"name": "presentation_title", "type": "string", "description": "Title extracted from master slide"},
        ],
        properties=[
            PropertyFieldSpec(name="presentation_path", label="PowerPoint File (.pptx)", type="string", default_value="Quarterly_Executive_Deck.pptx", required=True),
        ],
        governance_tags=["msoffice", "powerpoint", "presentation"],
    ),
    ActivityContract(
        id="MSO_PPT_ADD_SLIDE",
        name="Add Slide to Presentation",
        category="Microsoft Office",
        icon="PlusSquare",
        description="Insert a new slide with a selected layout (Title, Title & Content, Blank) and populate slide content.",
        reference_platform="UiPath.Presentations.Activities.AddSlide",
        upstream_pattern="office365.powerpoint.add_slide",
        inputs=[
            {"name": "presentation_path", "type": "string", "description": "Presentation path"},
            {"name": "slide_title", "type": "string", "description": "Title text"},
            {"name": "content", "type": "string", "description": "Body text or bullet items"},
        ],
        outputs=[
            {"name": "slide_index", "type": "number", "description": "Index of newly created slide"},
        ],
        properties=[
            PropertyFieldSpec(name="presentation_path", label="Presentation (.pptx)", type="string", default_value="Executive_Deck.pptx", required=True),
            PropertyFieldSpec(name="slide_title", label="Slide Title", type="string", default_value="Underwriting Performance Metrics Q4", required=True),
            PropertyFieldSpec(name="content", label="Slide Body Content", type="textarea", default_value="• Total Processed Claims: 142,500\n• Straight-Through Processing: 98.4%\n• Mean Resolution Time: 1.2 hours"),
            PropertyFieldSpec(name="layout", label="Slide Layout", type="select", options=[{"label": "Title and Content", "value": "TITLE_AND_CONTENT"}, {"label": "Title Only", "value": "TITLE_ONLY"}, {"label": "Section Header", "value": "SECTION_HEADER"}, {"label": "Blank", "value": "BLANK"}], default_value="TITLE_AND_CONTENT"),
        ],
        governance_tags=["msoffice", "powerpoint", "slides"],
    ),
    ActivityContract(
        id="MSO_PPT_REPLACE_TEXT",
        name="Replace Text in Presentation",
        category="Microsoft Office",
        icon="Replace",
        description="Search and replace placeholder tokens or values across slides and shape text frames in PowerPoint.",
        reference_platform="UiPath.Presentations.Activities.ReplaceTextInPresentation",
        upstream_pattern="office365.powerpoint.replace_text",
        inputs=[
            {"name": "presentation_path", "type": "string", "description": "Presentation path"},
            {"name": "find_text", "type": "string", "description": "Token to find"},
            {"name": "replace_text", "type": "string", "description": "Replacement value"},
        ],
        outputs=[
            {"name": "slides_modified", "type": "number", "description": "Count of modified slides"},
        ],
        properties=[
            PropertyFieldSpec(name="presentation_path", label="Presentation (.pptx)", type="string", default_value="Deck_Template.pptx", required=True),
            PropertyFieldSpec(name="find_text", label="Find Text", type="string", default_value="{{QUARTER}}", required=True),
            PropertyFieldSpec(name="replace_text", label="Replace With", type="string", default_value="Q4 2026", required=True),
            PropertyFieldSpec(name="match_case", label="Match Case", type="boolean", default_value=True),
        ],
        governance_tags=["msoffice", "powerpoint", "replace"],
    ),
    ActivityContract(
        id="MSO_PPT_EXPORT_PDF",
        name="Export Presentation to PDF",
        category="Microsoft Office",
        icon="FileDown",
        description="Export all slides or designated range of a PowerPoint presentation into a publication-ready PDF.",
        reference_platform="UiPath.Presentations.Activities.ExportToPdf",
        upstream_pattern="office365.powerpoint.export_pdf",
        inputs=[
            {"name": "presentation_path", "type": "string", "description": "Input .pptx presentation"},
            {"name": "output_pdf_path", "type": "string", "description": "Target PDF file path"},
        ],
        outputs=[
            {"name": "pdf_path", "type": "string", "description": "Rendered PDF file path"},
        ],
        properties=[
            PropertyFieldSpec(name="presentation_path", label="Presentation (.pptx)", type="string", default_value="Deck.pptx", required=True),
            PropertyFieldSpec(name="output_pdf_path", label="Output PDF (.pdf)", type="string", default_value="Deck_Distribution.pdf", required=True),
        ],
        governance_tags=["msoffice", "powerpoint", "pdf", "export"],
    ),

    # OneNote
    ActivityContract(
        id="MSO_ONENOTE_GET_PAGES",
        name="Get OneNote Pages",
        category="Microsoft Office",
        icon="BookOpen",
        description="Query OneNote notebooks and sections to retrieve page titles, IDs, and last modified dates.",
        reference_platform="Microsoft.Graph.OneNote.GetPages",
        upstream_pattern="office365.onenote.get_pages",
        inputs=[
            {"name": "notebook_name", "type": "string", "description": "Notebook name"},
            {"name": "section_name", "type": "string", "description": "Section name"},
        ],
        outputs=[
            {"name": "pages", "type": "array", "description": "List of OneNote page summaries"},
            {"name": "page_count", "type": "number", "description": "Count of retrieved pages"},
        ],
        properties=[
            PropertyFieldSpec(name="notebook_name", label="Notebook Name", type="string", default_value="Operations Team Notebook", required=True),
            PropertyFieldSpec(name="section_name", label="Section Name", type="string", default_value="Runbooks", required=True),
        ],
        governance_tags=["msoffice", "onenote", "notebook"],
    ),
    ActivityContract(
        id="MSO_ONENOTE_CREATE_PAGE",
        name="Create OneNote Page",
        category="Microsoft Office",
        icon="BookPlus",
        description="Create a new rich-text page in a designated OneNote notebook and section.",
        reference_platform="Microsoft.Graph.OneNote.CreatePage",
        upstream_pattern="office365.onenote.create_page",
        inputs=[
            {"name": "page_title", "type": "string", "description": "Title of the page"},
            {"name": "content_html", "type": "string", "description": "HTML formatted page content"},
        ],
        outputs=[
            {"name": "page_id", "type": "string", "description": "Unique OneNote page identifier"},
            {"name": "created_at", "type": "datetime", "description": "Creation timestamp"},
        ],
        properties=[
            PropertyFieldSpec(name="notebook_name", label="Notebook Name", type="string", default_value="Operations Team Notebook", required=True),
            PropertyFieldSpec(name="section_name", label="Section Name", type="string", default_value="Release Notes", required=True),
            PropertyFieldSpec(name="page_title", label="Page Title", type="string", default_value="Release Checklist v4.4", required=True),
            PropertyFieldSpec(name="content_html", label="Content (HTML)", type="textarea", default_value="<h1>Release Checklist v4.4</h1><p>Status: Pre-deployment checks passed.</p>", required=True),
        ],
        governance_tags=["msoffice", "onenote", "page", "create"],
    ),
    ActivityContract(
        id="MSO_ONENOTE_APPEND_NOTE",
        name="Append to OneNote Page",
        category="Microsoft Office",
        icon="Edit",
        description="Append design notes, execution logs, or incident updates to an existing OneNote page.",
        reference_platform="Microsoft.Graph.OneNote.AppendContent",
        upstream_pattern="office365.onenote.append_content",
        inputs=[
            {"name": "page_id", "type": "string", "description": "OneNote Page ID"},
            {"name": "content_text", "type": "string", "description": "Text to append"},
        ],
        outputs=[
            {"name": "updated_status", "type": "string", "description": "Update status (SUCCESS/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="page_id", label="Page ID / Title", type="string", default_value="page-release-checklist", required=True),
            PropertyFieldSpec(name="content_text", label="Note Content", type="textarea", default_value="2026-11-20 21:00: Verified database migrations on DEV cluster.", required=True),
        ],
        governance_tags=["msoffice", "onenote", "append"],
    ),

    # -------------------------------------------------------------------------
    # 15. FILE OPERATIONS (TEXT FILES READ, WRITE, EDIT, DELETE)
    # -------------------------------------------------------------------------
    ActivityContract(
        id="FILE_READ_TEXT",
        name="Read Text File",
        category="File Operations",
        icon="FileText",
        description="Read all contents of a text file (.txt, .json, .csv, .log, .xml, .yaml) into a string variable.",
        reference_platform="UiPath.Core.Activities.ReadTextFile",
        upstream_pattern="filesystem.file.read_text",
        inputs=[
            {"name": "file_path", "type": "string", "description": "Full path to the text file"},
        ],
        outputs=[
            {"name": "file_content", "type": "string", "description": "Raw string contents of the file"},
            {"name": "file_size_bytes", "type": "number", "description": "Size in bytes"},
            {"name": "line_count", "type": "number", "description": "Number of text lines"},
        ],
        properties=[
            PropertyFieldSpec(name="file_path", label="File Path", type="string", default_value="C:/Data/inbound_claims.json", required=True),
            PropertyFieldSpec(name="encoding", label="Encoding", type="select", options=[{"label": "UTF-8", "value": "utf-8"}, {"label": "ASCII", "value": "ascii"}, {"label": "UTF-16", "value": "utf-16"}, {"label": "ISO-8859-1", "value": "iso-8859-1"}], default_value="utf-8"),
        ],
        governance_tags=["filesystem", "text_file", "read", "io"],
    ),
    ActivityContract(
        id="FILE_WRITE_TEXT",
        name="Write Text File",
        category="File Operations",
        icon="FileEdit",
        description="Write text string content to a file, creating the file if it does not exist or overwriting existing.",
        reference_platform="UiPath.Core.Activities.WriteTextFile",
        upstream_pattern="filesystem.file.write_text",
        inputs=[
            {"name": "file_path", "type": "string", "description": "Target file path"},
            {"name": "text_content", "type": "string", "description": "Text to write"},
        ],
        outputs=[
            {"name": "bytes_written", "type": "number", "description": "Bytes written to disk"},
            {"name": "file_path", "type": "string", "description": "Written file path"},
        ],
        properties=[
            PropertyFieldSpec(name="file_path", label="File Path", type="string", default_value="C:/Data/adjudication_output.txt", required=True),
            PropertyFieldSpec(name="text_content", label="Text Content", type="textarea", default_value="Status=APPROVED\nClaimID=CLM-99120\nTimestamp=2026-11-20T21:00:00Z", required=True),
            PropertyFieldSpec(name="overwrite", label="Overwrite Existing File", type="boolean", default_value=True),
            PropertyFieldSpec(name="encoding", label="Encoding", type="select", options=[{"label": "UTF-8", "value": "utf-8"}, {"label": "ASCII", "value": "ascii"}, {"label": "UTF-16", "value": "utf-16"}], default_value="utf-8"),
        ],
        governance_tags=["filesystem", "text_file", "write", "io"],
    ),
    ActivityContract(
        id="FILE_APPEND_TEXT",
        name="Append to Text File",
        category="File Operations",
        icon="FilePlus",
        description="Append text to the end of a file (ideal for audit logs, ledger traces, and daily operational logs).",
        reference_platform="UiPath.Core.Activities.AppendLine",
        upstream_pattern="filesystem.file.append_text",
        inputs=[
            {"name": "file_path", "type": "string", "description": "Target file path"},
            {"name": "text_to_append", "type": "string", "description": "Text line to append"},
        ],
        outputs=[
            {"name": "bytes_appended", "type": "number", "description": "Number of bytes appended"},
        ],
        properties=[
            PropertyFieldSpec(name="file_path", label="Log File Path", type="string", default_value="C:/Data/audit.log", required=True),
            PropertyFieldSpec(name="text_to_append", label="Text to Append", type="textarea", default_value="[INFO] [2026-11-20 21:00:00] Batch processed successfully.", required=True),
            PropertyFieldSpec(name="add_newline", label="Add Newline Character", type="boolean", default_value=True),
        ],
        governance_tags=["filesystem", "text_file", "append", "logging"],
    ),
    ActivityContract(
        id="FILE_REPLACE_TEXT",
        name="Replace Text in File",
        category="File Operations",
        icon="Replace",
        description="Search and replace string patterns or regular expressions directly within an existing text file.",
        reference_platform="UiPath.Core.Activities.ReplaceInFile",
        upstream_pattern="filesystem.file.replace_text",
        inputs=[
            {"name": "file_path", "type": "string", "description": "Target file path"},
            {"name": "search_pattern", "type": "string", "description": "Pattern or token to search"},
            {"name": "replacement", "type": "string", "description": "Replacement string"},
        ],
        outputs=[
            {"name": "matches_replaced", "type": "number", "description": "Total replacements performed"},
        ],
        properties=[
            PropertyFieldSpec(name="file_path", label="File Path", type="string", default_value="config.env", required=True),
            PropertyFieldSpec(name="search_pattern", label="Search String / Regex", type="string", default_value="ENV=STAGING", required=True),
            PropertyFieldSpec(name="replacement", label="Replacement Text", type="string", default_value="ENV=PRODUCTION", required=True),
            PropertyFieldSpec(name="use_regex", label="Use Regular Expression", type="boolean", default_value=False),
        ],
        governance_tags=["filesystem", "text_file", "replace", "edit"],
    ),
    ActivityContract(
        id="FILE_EXISTS",
        name="File Exists",
        category="File Operations",
        icon="FileCheck",
        description="Check if a specified file exists on the filesystem and return a boolean flag.",
        reference_platform="UiPath.Core.Activities.PathExists",
        upstream_pattern="filesystem.file.exists",
        inputs=[
            {"name": "file_path", "type": "string", "description": "File path to verify"},
        ],
        outputs=[
            {"name": "exists", "type": "boolean", "description": "True if file exists on disk"},
            {"name": "file_size", "type": "number", "description": "Size in bytes if existing"},
        ],
        properties=[
            PropertyFieldSpec(name="file_path", label="File Path to Check", type="string", default_value="C:/Data/lockfile.pid", required=True),
        ],
        governance_tags=["filesystem", "check", "file_exists"],
    ),
    ActivityContract(
        id="FILE_DELETE",
        name="Delete File",
        category="File Operations",
        icon="Trash2",
        description="Permanently delete a file from the filesystem with configurable failure policy if missing.",
        reference_platform="UiPath.Core.Activities.DeleteFile",
        upstream_pattern="filesystem.file.delete",
        inputs=[
            {"name": "file_path", "type": "string", "description": "Path of file to delete"},
        ],
        outputs=[
            {"name": "deleted", "type": "boolean", "description": "True if file was deleted"},
        ],
        properties=[
            PropertyFieldSpec(name="file_path", label="File Path to Delete", type="string", default_value="temp_batch.csv", required=True),
            PropertyFieldSpec(name="ignore_missing", label="Ignore If File Does Not Exist", type="boolean", default_value=True),
        ],
        governance_tags=["filesystem", "delete", "cleanup"],
    ),

    # -------------------------------------------------------------------------
    # 16. FOLDER OPERATIONS (DIRECTORY MANAGEMENT & SCANNING)
    # -------------------------------------------------------------------------
    ActivityContract(
        id="FOLDER_CREATE",
        name="Create Folder",
        category="Folder Operations",
        icon="FolderPlus",
        description="Create a directory at the specified path, automatically constructing all parent directories.",
        reference_platform="UiPath.Core.Activities.CreateDirectory",
        upstream_pattern="filesystem.folder.create",
        inputs=[
            {"name": "folder_path", "type": "string", "description": "Directory path to create"},
        ],
        outputs=[
            {"name": "folder_path", "type": "string", "description": "Created folder absolute path"},
            {"name": "created", "type": "boolean", "description": "True if created, False if existed"},
        ],
        properties=[
            PropertyFieldSpec(name="folder_path", label="Folder Path", type="string", default_value="C:/ArchitectIQ/Exports/2026", required=True),
            PropertyFieldSpec(name="fail_if_exists", label="Fail If Directory Already Exists", type="boolean", default_value=False),
        ],
        governance_tags=["filesystem", "folder", "directory", "create"],
    ),
    ActivityContract(
        id="FOLDER_DELETE",
        name="Delete Folder",
        category="Folder Operations",
        icon="FolderMinus",
        description="Delete a directory, with optional recursive deletion of all nested files and subdirectories.",
        reference_platform="UiPath.Core.Activities.DeleteFolder",
        upstream_pattern="filesystem.folder.delete",
        inputs=[
            {"name": "folder_path", "type": "string", "description": "Directory path to delete"},
        ],
        outputs=[
            {"name": "deleted", "type": "boolean", "description": "True if directory deleted"},
        ],
        properties=[
            PropertyFieldSpec(name="folder_path", label="Folder Path to Delete", type="string", default_value="C:/ArchitectIQ/TempStaging", required=True),
            PropertyFieldSpec(name="recursive", label="Recursive (Delete all contents)", type="boolean", default_value=True),
        ],
        governance_tags=["filesystem", "folder", "delete", "cleanup"],
    ),
    ActivityContract(
        id="FOLDER_MOVE_RENAME",
        name="Move / Rename Folder",
        category="Folder Operations",
        icon="FolderSync",
        description="Move a folder to a new destination directory or rename the folder path on the filesystem.",
        reference_platform="UiPath.Core.Activities.MoveFolder",
        upstream_pattern="filesystem.folder.move",
        inputs=[
            {"name": "source_folder", "type": "string", "description": "Original directory path"},
            {"name": "destination_folder", "type": "string", "description": "Target directory path"},
        ],
        outputs=[
            {"name": "new_folder_path", "type": "string", "description": "Resulting folder path"},
        ],
        properties=[
            PropertyFieldSpec(name="source_folder", label="Source Folder Path", type="string", default_value="C:/Inbound/Processing", required=True),
            PropertyFieldSpec(name="destination_folder", label="Destination Folder Path", type="string", default_value="C:/Inbound/Archive", required=True),
            PropertyFieldSpec(name="overwrite", label="Overwrite Existing Target", type="boolean", default_value=False),
        ],
        governance_tags=["filesystem", "folder", "move", "rename"],
    ),
    ActivityContract(
        id="FOLDER_EXISTS",
        name="Folder Exists",
        category="Folder Operations",
        icon="FolderCheck",
        description="Check if a specified directory exists on the filesystem and return a boolean flag.",
        reference_platform="UiPath.Core.Activities.FolderExists",
        upstream_pattern="filesystem.folder.exists",
        inputs=[
            {"name": "folder_path", "type": "string", "description": "Directory path to check"},
        ],
        outputs=[
            {"name": "exists", "type": "boolean", "description": "True if directory exists"},
        ],
        properties=[
            PropertyFieldSpec(name="folder_path", label="Folder Path to Verify", type="string", default_value="C:/ArchitectIQ/Reports", required=True),
        ],
        governance_tags=["filesystem", "folder", "exists"],
    ),
    ActivityContract(
        id="FOLDER_GET_FILES",
        name="Get Files in Folder",
        category="Folder Operations",
        icon="FolderSearch",
        description="List all files within a directory matching a search filter (e.g. *.csv, *.pdf) with recursive option.",
        reference_platform="UiPath.Core.Activities.GetFiles",
        upstream_pattern="filesystem.folder.list_files",
        inputs=[
            {"name": "folder_path", "type": "string", "description": "Directory to inspect"},
        ],
        outputs=[
            {"name": "files_list", "type": "array", "description": "Array of file paths matching criteria"},
            {"name": "file_count", "type": "number", "description": "Total files found"},
        ],
        properties=[
            PropertyFieldSpec(name="folder_path", label="Folder Path", type="string", default_value="C:/InboundClaims", required=True),
            PropertyFieldSpec(name="search_pattern", label="Search Pattern", type="string", default_value="*.csv"),
            PropertyFieldSpec(name="include_subdirectories", label="Include Subdirectories (Recursive)", type="boolean", default_value=False),
        ],
        governance_tags=["filesystem", "folder", "list_files", "scan"],
    ),
    ActivityContract(
        id="FOLDER_GET_SUBFOLDERS",
        name="Get Subfolders",
        category="Folder Operations",
        icon="FolderTree",
        description="Retrieve a list of all child subdirectories inside a parent folder path.",
        reference_platform="UiPath.Core.Activities.GetDirectories",
        upstream_pattern="filesystem.folder.list_subfolders",
        inputs=[
            {"name": "folder_path", "type": "string", "description": "Parent directory path"},
        ],
        outputs=[
            {"name": "subfolders_list", "type": "array", "description": "Array of child directory paths"},
            {"name": "folder_count", "type": "number", "description": "Number of subfolders found"},
        ],
        properties=[
            PropertyFieldSpec(name="folder_path", label="Parent Folder Path", type="string", default_value="C:/Batches", required=True),
        ],
        governance_tags=["filesystem", "folder", "list_subfolders"],
    ),
    ActivityContract(
        id="FOLDER_COPY",
        name="Copy Folder",
        category="Folder Operations",
        icon="Copy",
        description="Copy an entire directory tree and all its nested files to a target destination directory.",
        reference_platform="UiPath.Core.Activities.CopyFolder",
        upstream_pattern="filesystem.folder.copy",
        inputs=[
            {"name": "source_folder", "type": "string", "description": "Source folder path"},
            {"name": "target_folder", "type": "string", "description": "Destination folder path"},
        ],
        outputs=[
            {"name": "target_folder_path", "type": "string", "description": "Resulting folder path"},
            {"name": "files_copied_count", "type": "number", "description": "Total files copied"},
        ],
        properties=[
            PropertyFieldSpec(name="source_folder", label="Source Folder", type="string", default_value="C:/Staging/Current", required=True),
            PropertyFieldSpec(name="target_folder", label="Target Folder", type="string", default_value="C:/Backup/Current", required=True),
            PropertyFieldSpec(name="overwrite_files", label="Overwrite Existing Files", type="boolean", default_value=True),
        ],
        governance_tags=["filesystem", "folder", "copy"],
    ),

    # -------------------------------------------------------------------------
    # 17. FTP & SFTP SECURE TRANSFER
    # -------------------------------------------------------------------------
    ActivityContract(
        id="SFTP_CONNECT",
        name="SFTP Connect Session",
        category="FTP & SFTP Transfer",
        icon="Network",
        description="Establish an authenticated SSH/SFTP connection session using password or private key credential.",
        reference_platform="UiPath.FTP.Activities.WithFtpSession",
        upstream_pattern="sftp.client.connect",
        inputs=[
            {"name": "host", "type": "string", "description": "SFTP server host or IP"},
            {"name": "port", "type": "number", "description": "Port number (default 22)"},
            {"name": "username", "type": "string", "description": "Username"},
            {"name": "private_key", "type": "secret", "description": "SSH Private Key string or path"},
        ],
        outputs=[
            {"name": "session_id", "type": "string", "description": "Unique active SFTP session ID"},
            {"name": "connected", "type": "boolean", "description": "True if connected successfully"},
        ],
        properties=[
            PropertyFieldSpec(name="host", label="Server Host", type="string", default_value="sftp.partnerbank.com", required=True),
            PropertyFieldSpec(name="port", label="Port", type="number", default_value=22, required=True),
            PropertyFieldSpec(name="username", label="Username", type="string", default_value="sftp_svc_acct", required=True),
            PropertyFieldSpec(name="auth_type", label="Authentication Mode", type="select", options=[{"label": "SSH Private Key", "value": "KEY"}, {"label": "Password Credential", "value": "PASSWORD"}], default_value="KEY"),
            PropertyFieldSpec(name="private_key_path", label="Private Key File Path / Vault URI", type="string", default_value="vault://credentials/sftp_key"),
            PropertyFieldSpec(name="timeout_seconds", label="Connection Timeout (s)", type="number", default_value=60),
        ],
        governance_tags=["sftp", "ssh", "network", "connect"],
    ),
    ActivityContract(
        id="SFTP_UPLOAD",
        name="SFTP Upload File",
        category="FTP & SFTP Transfer",
        icon="Upload",
        description="Upload a local file to a remote SFTP server path with integrity check and resume support.",
        reference_platform="UiPath.FTP.Activities.UploadFiles",
        upstream_pattern="sftp.transfer.upload",
        inputs=[
            {"name": "local_file_path", "type": "string", "description": "Local file path"},
            {"name": "remote_destination_path", "type": "string", "description": "Remote path on server"},
        ],
        outputs=[
            {"name": "bytes_transferred", "type": "number", "description": "Total bytes transferred"},
            {"name": "remote_path", "type": "string", "description": "Destination remote file path"},
            {"name": "status", "type": "string", "description": "Status (COMPLETED/FAILED)"},
        ],
        properties=[
            PropertyFieldSpec(name="local_file_path", label="Local File Path", type="string", default_value="C:/Outbound/claims_837.dat", required=True),
            PropertyFieldSpec(name="remote_destination_path", label="Remote Path (/inbound/claims.dat)", type="string", default_value="/inbound/claims_837.dat", required=True),
            PropertyFieldSpec(name="overwrite", label="Overwrite Existing Remote File", type="boolean", default_value=True),
        ],
        governance_tags=["sftp", "upload", "transfer"],
    ),
    ActivityContract(
        id="SFTP_DOWNLOAD",
        name="SFTP Download File",
        category="FTP & SFTP Transfer",
        icon="Download",
        description="Download a remote file from an SFTP server to a designated local directory path.",
        reference_platform="UiPath.FTP.Activities.DownloadFiles",
        upstream_pattern="sftp.transfer.download",
        inputs=[
            {"name": "remote_file_path", "type": "string", "description": "Remote file path to download"},
            {"name": "local_destination_path", "type": "string", "description": "Local target destination"},
        ],
        outputs=[
            {"name": "bytes_received", "type": "number", "description": "Bytes downloaded"},
            {"name": "local_path", "type": "string", "description": "Local downloaded file path"},
        ],
        properties=[
            PropertyFieldSpec(name="remote_file_path", label="Remote File Path", type="string", default_value="/outbound/remittance_835.dat", required=True),
            PropertyFieldSpec(name="local_destination_path", label="Local File Path", type="string", default_value="C:/Inbound/remittance_835.dat", required=True),
            PropertyFieldSpec(name="overwrite", label="Overwrite Local File If Present", type="boolean", default_value=True),
        ],
        governance_tags=["sftp", "download", "transfer"],
    ),
    ActivityContract(
        id="SFTP_LIST_DIRECTORY",
        name="SFTP List Directory",
        category="FTP & SFTP Transfer",
        icon="ListFilter",
        description="List files, directory names, file sizes, and modification timestamps on a remote SFTP server.",
        reference_platform="UiPath.FTP.Activities.EnumerateObjects",
        upstream_pattern="sftp.directory.list",
        inputs=[
            {"name": "remote_directory", "type": "string", "description": "Remote directory path"},
        ],
        outputs=[
            {"name": "remote_files", "type": "array", "description": "Array of remote file descriptor objects"},
            {"name": "file_count", "type": "number", "description": "Total items found"},
        ],
        properties=[
            PropertyFieldSpec(name="remote_directory", label="Remote Directory", type="string", default_value="/outbound/pending", required=True),
            PropertyFieldSpec(name="search_pattern", label="Filename Pattern Filter", type="string", default_value="*.dat"),
        ],
        governance_tags=["sftp", "list_directory", "remote_fs"],
    ),
    ActivityContract(
        id="SFTP_DELETE_FILE",
        name="SFTP Delete Remote File",
        category="FTP & SFTP Transfer",
        icon="Trash2",
        description="Remove or delete a remote file from an SFTP server path upon successful downstream processing.",
        reference_platform="UiPath.FTP.Activities.Delete",
        upstream_pattern="sftp.file.delete",
        inputs=[
            {"name": "remote_file_path", "type": "string", "description": "Remote file to remove"},
        ],
        outputs=[
            {"name": "deleted", "type": "boolean", "description": "True if remote file deleted"},
        ],
        properties=[
            PropertyFieldSpec(name="remote_file_path", label="Remote File Path to Delete", type="string", default_value="/inbound/processed.dat", required=True),
        ],
        governance_tags=["sftp", "delete", "cleanup"],
    ),
    ActivityContract(
        id="SFTP_DISCONNECT",
        name="SFTP Disconnect Session",
        category="FTP & SFTP Transfer",
        icon="Unplug",
        description="Gracefully close an active SFTP/SSH connection session and release socket pool resources.",
        reference_platform="UiPath.FTP.Activities.Disconnect",
        upstream_pattern="sftp.client.disconnect",
        inputs=[
            {"name": "session_id", "type": "string", "description": "SFTP session ID to close"},
        ],
        outputs=[
            {"name": "disconnected", "type": "boolean", "description": "True if session terminated cleanly"},
        ],
        properties=[],
        governance_tags=["sftp", "disconnect", "session"],
    ),
    ActivityContract(
        id="FTP_UPLOAD",
        name="FTP Upload File",
        category="FTP & SFTP Transfer",
        icon="UploadCloud",
        description="Upload a file to an FTP/FTPS server using standard or explicit TLS secure transfer.",
        reference_platform="UiPath.FTP.Activities.UploadFiles",
        upstream_pattern="ftp.transfer.upload",
        inputs=[
            {"name": "host", "type": "string", "description": "FTP Host name"},
            {"name": "local_file", "type": "string", "description": "Local file path"},
            {"name": "remote_path", "type": "string", "description": "Remote path"},
        ],
        outputs=[
            {"name": "status", "type": "string", "description": "Status (COMPLETED/FAILED)"},
            {"name": "bytes_transferred", "type": "number", "description": "Bytes transferred"},
        ],
        properties=[
            PropertyFieldSpec(name="host", label="FTP Server Host", type="string", default_value="ftp.vendorportal.com", required=True),
            PropertyFieldSpec(name="port", label="Port", type="number", default_value=21, required=True),
            PropertyFieldSpec(name="use_ssl", label="Use FTPS (Explicit TLS/SSL)", type="boolean", default_value=True),
            PropertyFieldSpec(name="local_file", label="Local File Path", type="string", default_value="C:/Exports/catalog.xml", required=True),
            PropertyFieldSpec(name="remote_path", label="Remote Path", type="string", default_value="/public/catalog.xml", required=True),
        ],
        governance_tags=["ftp", "ftps", "upload"],
    ),
    ActivityContract(
        id="FTP_DOWNLOAD",
        name="FTP Download File",
        category="FTP & SFTP Transfer",
        icon="DownloadCloud",
        description="Download a file from an FTP/FTPS server to local disk storage.",
        reference_platform="UiPath.FTP.Activities.DownloadFiles",
        upstream_pattern="ftp.transfer.download",
        inputs=[
            {"name": "host", "type": "string", "description": "FTP Host name"},
            {"name": "remote_path", "type": "string", "description": "Remote path"},
            {"name": "local_destination", "type": "string", "description": "Local destination file"},
        ],
        outputs=[
            {"name": "local_path", "type": "string", "description": "Downloaded local file path"},
            {"name": "bytes_downloaded", "type": "number", "description": "Bytes received"},
        ],
        properties=[
            PropertyFieldSpec(name="host", label="FTP Server Host", type="string", default_value="ftp.vendorportal.com", required=True),
            PropertyFieldSpec(name="port", label="Port", type="number", default_value=21, required=True),
            PropertyFieldSpec(name="use_ssl", label="Use FTPS (Explicit TLS/SSL)", type="boolean", default_value=True),
            PropertyFieldSpec(name="remote_path", label="Remote Path to Download", type="string", default_value="/reports/daily.xml", required=True),
            PropertyFieldSpec(name="local_destination", label="Local Destination File", type="string", default_value="C:/Inbound/daily.xml", required=True),
        ],
        governance_tags=["ftp", "ftps", "download"],
    ),
'''

def apply_new_activities():
    with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
        content = f.read()

    # Find the closing bracket of ACTIVITIES_CATALOG
    marker = 'ACTIVITIES_CATALOG: List[ActivityContract] = ['
    idx = content.find(marker)
    if idx == -1:
        print("Could not find ACTIVITIES_CATALOG")
        return

    # Find the end of ACTIVITIES_CATALOG before get_activities_by_category
    end_marker = re.search(r'\n\]\n\ndef get_activities_by_category', content)
    if not end_marker:
        print("Could not find closing bracket for ACTIVITIES_CATALOG")
        return

    insert_pos = end_marker.start()
    updated = content[:insert_pos] + NEW_ACTIVITIES + content[insert_pos:]

    with open('apps/api/activity_registry.py', 'w', encoding='utf-8') as f:
        f.write(updated)
    print("Successfully updated apps/api/activity_registry.py with new activities!")

if __name__ == '__main__':
    apply_new_activities()
