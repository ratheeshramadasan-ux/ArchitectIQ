from database import SessionLocal
from sqlalchemy import text

tenant_ids = ['242c817b-d701-4583-8e29-c22c99b381e6', '6b0db258-a561-46ae-9772-baa50cc0732a']
with SessionLocal() as db:
    org_rows = db.execute(text('''
        SELECT t.id as tenant_id, o.id as org_id, o.name as org_name
        FROM public.tenants t
        JOIN public.organizations o ON t.organization_id = o.id
        WHERE t.id = ANY(CAST(:tenant_ids AS uuid[]))
    '''), {'tenant_ids': tenant_ids}).all()
    organization_by_tenant = {str(row.tenant_id): row for row in org_rows}
    print("Resolved orgs for tenants:")
    for tid in tenant_ids:
        r = organization_by_tenant.get(tid)
        print(f"Tenant {tid} -> Org {r.org_id} ({r.org_name})")
