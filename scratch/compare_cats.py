import json

with open('scratch/v30_audit_summary.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

acts = data['activities']

def list_cat(cat_name):
    print(f"\n=== Category: {cat_name} ===")
    for a in acts:
        if a['category'] == cat_name:
            print(f"  * {a['id']}: {a['name']}")

list_cat('Documents')
list_cat('PDF & Documents')
list_cat('File Operations')
list_cat('Folder Operations')
list_cat('Integrations')
list_cat('Async & Sync Orchestration')
list_cat('Control Flow')
list_cat('Triggers & Events')

list_cat('Screenshot & Screen Capture')
list_cat('Data & Mapping')
list_cat('DataTable Management')
list_cat('JSON Data Processing')

list_cat('Desktop & Browser')
list_cat('Keyboard & Mouse')
list_cat('Microsoft Office')
list_cat('Reliability & Security')
list_cat('IBM Terminal & Mainframe')
list_cat('Cryptography & Security')
list_cat('Human Tasks')
list_cat('Development & Testing')
list_cat('FTP & SFTP Transfer')
list_cat('Reusable Modules')
list_cat('Scripting & Code Assistance')
list_cat('System & Shell')
list_cat('Security & Identity')
