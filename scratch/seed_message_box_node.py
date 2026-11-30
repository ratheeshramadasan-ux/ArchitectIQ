import psycopg
import json

conn = psycopg.connect('postgresql://architectiq:Mad%407878@postgres:5432/architectiq_test')
cur = conn.cursor()

cur.execute("SELECT id, definition FROM workflow_versions WHERE workflow_id = '91664fdd-7ea2-4082-9902-279f52ab3be4' ORDER BY version DESC LIMIT 1")
row = cur.fetchone()
ver_id = row[0]
g = row[1]
if isinstance(g, str):
    g = json.loads(g)

# Keep Start node
start_node = next((n for n in g.get('nodes', []) if 'Start' in (n.get('data', {}).get('label') or '')), None)
if not start_node:
    start_node = {
        "id": "node-start",
        "data": {"label": "Start", "nodeType": "FLOW_START", "config": {}},
        "type": "triggerNode",
        "position": {"x": 160, "y": 120}
    }

mb_node = {
    "id": "node-message-box",
    "data": {
        "label": "Message Box",
        "name": "Message Box",
        "nodeType": "MESSAGE_BOX",
        "config": {
            "title": "Notification",
            "message": "Workflow execution step completed.",
            "buttons": "OK",
            "icon_type": "INFO",
            "output_variable": "message_box_result",
            "timeout_seconds": 0,
            "error_policy": {
                "failure_action": "STOP_FLOW",
                "max_retries": 2,
                "log_failure": True,
                "capture_screenshot": False,
                "screenshot_folder": "${Global.ScreenshotFolder}",
                "capture_timing": "FINAL_ATTEMPT"
            }
        }
    },
    "type": "actionNode",
    "position": {"x": 400, "y": 120}
}

edge = {
    "id": f"edge-{start_node['id']}-{mb_node['id']}",
    "source": start_node['id'],
    "target": mb_node['id'],
    "sourceHandle": "handle-right",
    "targetHandle": "handle-left",
    "type": "advancedEdge",
    "data": {"direction": "ONE_WAY", "syncAsync": "SYNC"}
}

new_graph = {
    "nodes": [start_node, mb_node],
    "edges": [edge]
}

cur.execute("UPDATE workflow_versions SET definition = %s WHERE id = %s", (json.dumps(new_graph), ver_id))
conn.commit()
print("Updated workflow definition with Start and Message Box cleanly aligned!")
conn.close()
