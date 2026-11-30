import re

NEW_ACTIVITIES = '''
    # -------------------------------------------------------------------------
    # 18. SYSTEM & SHELL (SERVICES, CMD, PROCESSES)
    # -------------------------------------------------------------------------
    ActivityContract(
        id="SYS_SERVICE_CONTROL",
        name="Start / Control Windows Service",
        category="System & Shell",
        icon="Cpu",
        description="Start, stop, restart, or query the status of a specific Windows service or Linux systemd daemon.",
        reference_platform="UiPath.Core.Activities.Service / System.ServiceProcess",
        upstream_pattern="system.service.control",
        inputs=[
            {"name": "service_name", "type": "string", "description": "Name of the system service (e.g. Spooler, W32Time)"},
            {"name": "action", "type": "string", "description": "Action (START, STOP, RESTART, QUERY_STATUS)"},
        ],
        outputs=[
            {"name": "service_status", "type": "string", "description": "Current status (RUNNING, STOPPED, START_PENDING)"},
            {"name": "is_running", "type": "boolean", "description": "True if service is running"},
            {"name": "message", "type": "string", "description": "Status message or error detail"},
        ],
        properties=[
            PropertyFieldSpec(name="service_name", label="Service Name", type="string", default_value="ArchitectIQWorkerService", required=True),
            PropertyFieldSpec(name="action", label="Service Action", type="select", options=[{"label": "Start Service", "value": "START"}, {"label": "Stop Service", "value": "STOP"}, {"label": "Restart Service", "value": "RESTART"}, {"label": "Query Status", "value": "QUERY_STATUS"}], default_value="START"),
            PropertyFieldSpec(name="startup_type", label="Startup Type", type="select", options=[{"label": "Automatic", "value": "Automatic"}, {"label": "Manual", "value": "Manual"}, {"label": "Disabled", "value": "Disabled"}], default_value="Automatic"),
            PropertyFieldSpec(name="wait_timeout_seconds", label="Wait Timeout (s)", type="number", default_value=30),
        ],
        governance_tags=["system", "service", "windows", "daemon"],
    ),
    ActivityContract(
        id="SYS_CMD_EXECUTE",
        name="Execute CMD / Shell Command",
        category="System & Shell",
        icon="Terminal",
        description="Execute a Windows CMD command, batch script (.bat/.cmd), or shell process with arguments and output redirection.",
        reference_platform="UiPath.Core.Activities.ExecuteCommand / cmd.exe",
        upstream_pattern="system.process.cmd",
        inputs=[
            {"name": "command", "type": "string", "description": "Command line executable or internal shell command"},
            {"name": "arguments", "type": "array", "description": "Command line argument string or array"},
        ],
        outputs=[
            {"name": "stdout", "type": "string", "description": "Standard output capture"},
            {"name": "stderr", "type": "string", "description": "Standard error capture"},
            {"name": "exit_code", "type": "number", "description": "Process exit status code (0 = success)"},
            {"name": "execution_time_ms", "type": "number", "description": "Execution duration in milliseconds"},
        ],
        properties=[
            PropertyFieldSpec(name="command", label="Command / Executable", type="string", default_value="cmd.exe /c echo Processing Batch...", required=True),
            PropertyFieldSpec(name="arguments", label="Arguments", type="string", default_value=""),
            PropertyFieldSpec(name="working_directory", label="Working Directory", type="string", default_value="C:/ArchitectIQ/Workspace"),
            PropertyFieldSpec(name="timeout_seconds", label="Timeout (s)", type="number", default_value=60),
            PropertyFieldSpec(name="run_as_administrator", label="Run As Administrator", type="boolean", default_value=False),
        ],
        governance_tags=["system", "cmd", "shell", "process"],
    ),
    ActivityContract(
        id="SYS_PROCESS_KILL",
        name="Kill System Process",
        category="System & Shell",
        icon="ZapOff",
        description="Terminate an active system process or application by process name or PID.",
        reference_platform="UiPath.Core.Activities.KillProcess",
        upstream_pattern="system.process.kill",
        inputs=[
            {"name": "process_name", "type": "string", "description": "Process image name (e.g. EXCEL.EXE)"},
        ],
        outputs=[
            {"name": "killed", "type": "boolean", "description": "True if process terminated"},
        ],
        properties=[
            PropertyFieldSpec(name="process_name", label="Process Name (e.g. excel, outlook)", type="string", default_value="excel", required=True),
            PropertyFieldSpec(name="force", label="Force Terminate", type="boolean", default_value=True),
        ],
        governance_tags=["system", "process", "kill"],
    ),

    # -------------------------------------------------------------------------
    # 19. SCRIPTING & CODE ASSISTANCE (VBSCRIPT, JAVASCRIPT, POWERSHELL)
    # -------------------------------------------------------------------------
    ActivityContract(
        id="SCRIPT_VBSCRIPT_EXECUTE",
        name="Invoke VBScript Function",
        category="Scripting & Code Assistance",
        icon="FileCode",
        description="Execute VBScript (.vbs) subroutine or function with typed parameter passing, COM automation, and code assistance.",
        reference_platform="UiPath.Core.Activities.InvokeVBScript",
        upstream_pattern="scripting.vbscript.invoke",
        inputs=[
            {"name": "parameters", "type": "object", "description": "Key-value dictionary or array of arguments passed into function"},
            {"name": "script_code", "type": "string", "description": "VBScript code body"},
        ],
        outputs=[
            {"name": "return_value", "type": "any", "description": "Value returned by the VBScript function"},
            {"name": "output_parameters", "type": "object", "description": "ByRef updated output parameters"},
            {"name": "stdout", "type": "string", "description": "WScript.Echo captured output"},
            {"name": "exit_code", "type": "number", "description": "Script exit code"},
            {"name": "execution_time_ms", "type": "number", "description": "Execution time in milliseconds"},
        ],
        properties=[
            PropertyFieldSpec(name="function_name", label="Function / Sub Name", type="string", default_value="TransformClaimRecord", required=True),
            PropertyFieldSpec(name="script_source", label="Script Source", type="select", options=[{"label": "Inline Code", "value": "INLINE"}, {"label": "Script File (.vbs)", "value": "FILE"}], default_value="INLINE"),
            PropertyFieldSpec(name="script_file_path", label="Script File Path", type="string", default_value=""),
            PropertyFieldSpec(name="script_code", label="VBScript Code", type="textarea", default_value="Function TransformClaimRecord(claimId, amountUSD)\\n  Dim taxRate, total\\n  taxRate = 0.0825\\n  total = CDbl(amountUSD) + (CDbl(amountUSD) * taxRate)\\n  TransformClaimRecord = total\\nEnd Function", required=True),
            PropertyFieldSpec(name="parameters", label="Parameters (JSON Object or Array)", type="textarea", default_value='{"claimId": "CLM-9092", "amountUSD": 1425.50}', required=True),
            PropertyFieldSpec(name="code_assistance_template", label="Code Assistance Template", type="select", options=[{"label": "Custom Parameterized Function", "value": "CUSTOM"}, {"label": "Excel COM Automation", "value": "EXCEL_COM"}, {"label": "FileSystemObject File Utilities", "value": "FSO"}, {"label": "WScript.Shell Registry & Environment", "value": "SHELL"}], default_value="CUSTOM"),
        ],
        governance_tags=["scripting", "vbscript", "code_assistance", "parameters"],
    ),
    ActivityContract(
        id="SCRIPT_JAVASCRIPT_EXECUTE",
        name="Invoke JavaScript Function",
        category="Scripting & Code Assistance",
        icon="Code2",
        description="Execute modern JavaScript / ECMAScript function with typed parameter passing, async execution, and code assistance.",
        reference_platform="UiPath.Core.Activities.InvokeJavaScript / Node.js V8",
        upstream_pattern="scripting.javascript.invoke",
        inputs=[
            {"name": "parameters", "type": "object", "description": "Parameters object passed as the first argument to function"},
            {"name": "script_code", "type": "string", "description": "JavaScript function implementation"},
        ],
        outputs=[
            {"name": "result", "type": "any", "description": "Return value of the JavaScript function"},
            {"name": "logs", "type": "array", "description": "Console.log output lines"},
            {"name": "execution_time_ms", "type": "number", "description": "Execution duration in milliseconds"},
        ],
        properties=[
            PropertyFieldSpec(name="function_name", label="Entry Function Name", type="string", default_value="main", required=True),
            PropertyFieldSpec(name="script_code", label="JavaScript Code", type="textarea", default_value="function main(params, context) {\\n  // Extract passed parameters\\n  const { claimId, amount } = params;\\n  const tax = Number(amount) * 0.0825;\\n  const total = Number(amount) + tax;\\n  \\n  return {\\n    claimId,\\n    originalAmount: amount,\\n    taxCalculated: Number(tax.toFixed(2)),\\n    totalAmount: Number(total.toFixed(2)),\\n    adjudicatedAt: new Date().toISOString()\\n  };\\n}", required=True),
            PropertyFieldSpec(name="parameters", label="Parameters (JSON Object)", type="textarea", default_value='{"claimId": "CLM-9092", "amount": 1425.50}', required=True),
            PropertyFieldSpec(name="code_assistance_template", label="Code Assistance Template", type="select", options=[{"label": "Custom JavaScript Function", "value": "CUSTOM"}, {"label": "Data Transformation & Clean", "value": "DATA_TRANSFORM"}, {"label": "Regex Extraction & Parsing", "value": "REGEX_EXTRACT"}, {"label": "Date & Time Calculations", "value": "DATETIME_CALC"}, {"label": "JWT Token Decode & Verify", "value": "JWT_DECODE"}], default_value="CUSTOM"),
        ],
        governance_tags=["scripting", "javascript", "code_assistance", "parameters", "v8"],
    ),
    ActivityContract(
        id="SCRIPT_POWERSHELL_EXECUTE",
        name="Invoke PowerShell Script",
        category="Scripting & Code Assistance",
        icon="Terminal",
        description="Execute PowerShell (.ps1) script or cmdlet pipeline with parameter dictionary and structured PSObject output.",
        reference_platform="UiPath.Core.Activities.InvokePowerShell",
        upstream_pattern="scripting.powershell.invoke",
        inputs=[
            {"name": "parameters", "type": "object", "description": "Parameters dictionary"},
            {"name": "script_code", "type": "string", "description": "PowerShell command or script"},
        ],
        outputs=[
            {"name": "output_objects", "type": "array", "description": "PSObject structured records"},
            {"name": "error_records", "type": "array", "description": "Errors encountered"},
        ],
        properties=[
            PropertyFieldSpec(name="script_code", label="PowerShell Script / Cmdlet", type="textarea", default_value="param($Path, $Filter)\\nGet-ChildItem -Path $Path -Filter $Filter | Select-Object Name, Length, LastWriteTime", required=True),
            PropertyFieldSpec(name="parameters", label="Parameters", type="textarea", default_value='{"Path": "C:/ArchitectIQ", "Filter": "*.csv"}'),
        ],
        governance_tags=["scripting", "powershell", "code_assistance"],
    ),

    # Additional PowerPoint Activities
    ActivityContract(
        id="MSO_PPT_INSERT_IMAGE",
        name="Insert Image to Slide",
        category="Microsoft Office",
        icon="Image",
        description="Insert an image, diagram, or chart into a PowerPoint slide at specified coordinate offsets.",
        reference_platform="UiPath.Presentations.Activities.AddPicture",
        upstream_pattern="office365.powerpoint.add_image",
        inputs=[
            {"name": "presentation_path", "type": "string", "description": "Presentation path"},
            {"name": "image_path", "type": "string", "description": "Image file path"},
        ],
        outputs=[
            {"name": "inserted", "type": "boolean", "description": "True if image inserted"},
        ],
        properties=[
            PropertyFieldSpec(name="presentation_path", label="Presentation (.pptx)", type="string", default_value="Deck.pptx", required=True),
            PropertyFieldSpec(name="slide_index", label="Slide Index", type="number", default_value=1, required=True),
            PropertyFieldSpec(name="image_path", label="Image File Path", type="string", default_value="C:/Assets/charts.png", required=True),
        ],
        governance_tags=["msoffice", "powerpoint", "image"],
    ),
    ActivityContract(
        id="MSO_PPT_RUN_SLIDESHOW",
        name="Run Slide Show",
        category="Microsoft Office",
        icon="PlayCircle",
        description="Launch and present a PowerPoint presentation in full-screen slide show mode.",
        reference_platform="UiPath.Presentations.Activities.RunSlideShow",
        upstream_pattern="office365.powerpoint.run_slideshow",
        inputs=[
            {"name": "presentation_path", "type": "string", "description": "Presentation path"},
        ],
        outputs=[
            {"name": "status", "type": "string", "description": "Status (STARTED/COMPLETED)"},
        ],
        properties=[
            PropertyFieldSpec(name="presentation_path", label="Presentation (.pptx)", type="string", default_value="Deck.pptx", required=True),
            PropertyFieldSpec(name="start_slide", label="Starting Slide Index", type="number", default_value=1),
        ],
        governance_tags=["msoffice", "powerpoint", "slideshow"],
    ),
'''

def apply_script_and_service_activities():
    with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
        content = f.read()

    # Find the end of ACTIVITIES_CATALOG before get_activities_by_category
    end_marker = re.search(r'\n\]\n\ndef get_activities_by_category', content)
    if not end_marker:
        print("Could not find closing bracket for ACTIVITIES_CATALOG")
        return

    insert_pos = end_marker.start()
    updated = content[:insert_pos] + NEW_ACTIVITIES + content[insert_pos:]

    with open('apps/api/activity_registry.py', 'w', encoding='utf-8') as f:
        f.write(updated)
    print("Successfully updated apps/api/activity_registry.py with service, cmd, and script activities!")

if __name__ == '__main__':
    apply_script_and_service_activities()
