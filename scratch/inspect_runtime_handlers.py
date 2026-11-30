import sys, os, inspect

sys.path.insert(0, os.path.abspath('apps/api'))

# Set required dummy env vars for settings.py
os.environ['DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['APP_DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['IAM_DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'
os.environ['AUDIT_DATABASE_URL'] = 'postgresql+psycopg://architectiq:Mad%407878@127.0.0.1:5433/architectiq_test'

import activity_registry
import activity_sdk
import capture_activity_catalog
import multi_studio_catalog

print("=== Registry Counts ===")
print("ACTIVITIES_CATALOG count:", len(activity_registry.ACTIVITIES_CATALOG))
capture_acts = capture_activity_catalog.build_capture_contracts()
print("Capture contracts count:", len(capture_acts))
multi_acts = multi_studio_catalog.build_multi_studio_contracts()
print("Multi-studio contracts count:", len(multi_acts))
print("ENHANCED_ACTIVITY_REGISTRY count:", len(activity_sdk.ENHANCED_ACTIVITY_REGISTRY))

# Check studio breakdown in ENHANCED_ACTIVITY_REGISTRY
studio_breakdown = {}
for aid, act in activity_sdk.ENHANCED_ACTIVITY_REGISTRY.items():
    s = getattr(act, 'studio', 'unknown') or 'unknown'
    studio_breakdown[s] = studio_breakdown.get(s, 0) + 1
print("Studio breakdown in ENHANCED_ACTIVITY_REGISTRY:", studio_breakdown)

# Now check execution engine and runtime handlers
print("\n=== Execution Engine & Runtime Handlers ===")
import execution_engine
print("Checking execution_engine.py...")
ee_members = [m for m in dir(execution_engine) if not m.startswith('__')]
print("Key attributes/functions in execution_engine:", [m for m in ee_members if 'run' in m.lower() or 'exec' in m.lower() or 'step' in m.lower() or 'act' in m.lower() or 'handl' in m.lower()])

# Check for activity handlers in execution_engine
if hasattr(execution_engine, 'ACTIVITY_HANDLERS'):
    ah = getattr(execution_engine, 'ACTIVITY_HANDLERS')
    print("execution_engine.ACTIVITY_HANDLERS:", type(ah), len(ah) if isinstance(ah, dict) else ah)
    if isinstance(ah, dict):
        print("  Keys:", list(ah.keys()))

# Check flow_studio_v4.py
try:
    import flow_studio_v4
    print("Checking flow_studio_v4.py...")
    fsv4_members = [m for m in dir(flow_studio_v4) if 'exec' in m.lower() or 'run' in m.lower() or 'step' in m.lower() or 'activity' in m.lower()]
    print("flow_studio_v4 execution-related:", fsv4_members)
except Exception as e:
    print("Error importing flow_studio_v4:", e)

# Check temporal orchestrator
try:
    import temporal_orchestrator
    print("Checking temporal_orchestrator.py...")
    to_members = [m for m in dir(temporal_orchestrator) if 'exec' in m.lower() or 'run' in m.lower() or 'step' in m.lower() or 'activity' in m.lower()]
    print("temporal_orchestrator execution-related:", to_members)
except Exception as e:
    print("Error importing temporal_orchestrator:", e)

# Check event_gateway.py
try:
    import event_gateway
    print("Checking event_gateway.py...")
    eg_members = [m for m in dir(event_gateway) if not m.startswith('__')]
    print("event_gateway members:", eg_members[:25])
except Exception as e:
    print("Error importing event_gateway:", e)
