import json
from generate_74_activities import pdf_activities, terminal_activities, json_activities, xml_activities, crypto_activities, async_sync_activities

all_activities = pdf_activities + terminal_activities + json_activities + xml_activities + crypto_activities + async_sync_activities

def format_activity(act):
    props_str = []
    for p in act.get("properties", []):
        opts_arg = f', options={p["options"]}' if "options" in p else ""
        def_arg = f', default_value={repr(p.get("default_value"))}' if "default_value" in p else ""
        req_arg = f', required={p.get("required", False)}'
        desc_arg = f', description={repr(p.get("description"))}' if "description" in p else ""
        props_str.append(
            f'            PropertyFieldSpec(name="{p["name"]}", label="{p["label"]}", type="{p.get("type", "string")}"{def_arg}{req_arg}{opts_arg}{desc_arg})'
        )
    props_block = ",\n".join(props_str)
    
    code = f'''    # {act["category"].upper()}: {act["name"]}
    ActivityContract(
        id="{act["id"]}",
        name="{act["name"]}",
        category="{act["category"]}",
        studio="flow",
        icon="{act["icon"]}",
        description="{act["description"]}",
        reference_platform="{act["reference_platform"]}",
        upstream_pattern="{act["upstream_pattern"]}",
        inputs={json.dumps(act.get("inputs", []))},
        outputs={json.dumps(act.get("outputs", []))},
        properties=[
{props_block}
        ],
        governance_tags={json.dumps(act.get("governance_tags", []))},
    ),
'''
    return code

with open('apps/api/activity_registry.py', 'r', encoding='utf-8') as f:
    text = f.read()

# Check if any activity is already present
new_to_insert = []
for a in all_activities:
    if f'id="{a["id"]}"' not in text:
        new_to_insert.append(a)

print(f"Activities to insert: {len(new_to_insert)}")

inserted_code = "".join(format_activity(a) for a in new_to_insert)

# Insert before '\n]\n\ndef get_activities_by_category'
target_pattern = '\n]\n\ndef get_activities_by_category'
if target_pattern in text:
    new_text = text.replace(target_pattern, f'\n{inserted_code}\n]\n\ndef get_activities_by_category')
    with open('apps/api/activity_registry.py', 'w', encoding='utf-8') as f:
        f.write(new_text)
    print("Successfully updated apps/api/activity_registry.py!")
else:
    print("Target pattern not found!")
