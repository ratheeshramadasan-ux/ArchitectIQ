import uuid
from uuid import UUID
from universal_designer import (
    SessionLocal,
    Tenant,
    Folder,
    Project,
    CredentialReference,
    Connector,
)

def seed_banking_assets():
    db = SessionLocal()
    try:
        tenant_id = UUID('242c817b-d701-4583-8e29-c22c99b381e6') # Banking Operations
        project_id = UUID('dbc3495d-d1de-4a87-a5be-dbdb37b41fa1') # Claims Automation Project
        folder_id = UUID('7b9cc1b7-6b6d-497d-82c1-2ba40805fb96') # API Integrations

        tenant = db.query(Tenant).filter(Tenant.id == tenant_id).first()
        if not tenant:
            print("Banking Operations tenant not found!")
            return

        print(f"Seeding genuine assets for Tenant '{tenant.name}', Project 'Claims Automation Project'...")

        # 1. Credentials
        creds_to_create = [
            {
                "id": uuid.uuid4(),
                "tenant_id": tenant_id,
                "name": "CORE_BANKING_API_TOKEN",
                "vault_provider": "CYBERARK",
                "vault_path": "secret/data/banking/claims_api_token",
                "secret_key": "claims_service_account_token",
                "environment": "DEV",
                "masked_preview": "CYB****9021",
                "status": "ACTIVE",
            },
            {
                "id": uuid.uuid4(),
                "tenant_id": tenant_id,
                "name": "HEALTHCARE_CLEARINGHOUSE_KEY",
                "vault_provider": "VAULT",
                "vault_path": "kv/data/claims/edi_gateway_key",
                "secret_key": "clearinghouse_edi_key",
                "environment": "DEV",
                "masked_preview": "HV****4412",
                "status": "ACTIVE",
            },
            {
                "id": uuid.uuid4(),
                "tenant_id": tenant_id,
                "name": "SOAP_DISBURSEMENT_WSSE_SECRET",
                "vault_provider": "AWS_SECRETS_MANAGER",
                "vault_path": "aws/claims/disbursement_wsse",
                "secret_key": "disbursement_wsse_password",
                "environment": "DEV",
                "masked_preview": "AWS****8810",
                "status": "ACTIVE",
            },
        ]

        created_creds = {}
        for c_data in creds_to_create:
            existing = db.query(CredentialReference).filter(
                CredentialReference.tenant_id == tenant_id,
                CredentialReference.name == c_data["name"]
            ).first()
            if not existing:
                cred = CredentialReference(**c_data)
                db.add(cred)
                db.flush()
                created_creds[c_data["name"]] = cred.id
                print(f"Created Credential: {c_data['name']} ({cred.id})")
            else:
                created_creds[c_data["name"]] = existing.id
                print(f"Credential already exists: {c_data['name']} ({existing.id})")

        # 2. Connectors
        conns_to_create = [
            {
                "id": uuid.uuid4(),
                "tenant_id": tenant_id,
                "project_id": project_id,
                "credential_id": created_creds.get("CORE_BANKING_API_TOKEN"),
                "name": "Claims Adjudication REST API",
                "slug": "claims-adjudication-rest",
                "connector_type": "REST",
                "base_url": "https://api.corebanking.internal/v1",
                "auth_type": "BEARER_TOKEN",
                "headers_template": {"Accept": "application/json", "X-Service-Name": "ArchitectIQ-Claims"},
                "timeout_seconds": 30,
                "status": "ACTIVE",
            },
            {
                "id": uuid.uuid4(),
                "tenant_id": tenant_id,
                "project_id": project_id,
                "credential_id": created_creds.get("HEALTHCARE_CLEARINGHOUSE_KEY"),
                "name": "Clearinghouse EDI Service",
                "slug": "clearinghouse-edi",
                "connector_type": "REST",
                "base_url": "https://edi.clearinghouse.internal/v2",
                "auth_type": "API_KEY",
                "headers_template": {"Accept": "application/json"},
                "timeout_seconds": 30,
                "status": "ACTIVE",
            },
            {
                "id": uuid.uuid4(),
                "tenant_id": tenant_id,
                "project_id": project_id,
                "credential_id": created_creds.get("SOAP_DISBURSEMENT_WSSE_SECRET"),
                "name": "Disbursement SOAP Gateway",
                "slug": "disbursement-soap-gw",
                "connector_type": "REST",
                "base_url": "https://api.corebanking.internal/soap/v1/ClaimService",
                "auth_type": "VAULT_REFERENCE",
                "headers_template": {"SOAPAction": "http://corebanking.internal/claims/Disburse"},
                "timeout_seconds": 45,
                "status": "ACTIVE",
            },
        ]

        for cn_data in conns_to_create:
            existing = db.query(Connector).filter(
                Connector.tenant_id == tenant_id,
                Connector.name == cn_data["name"]
            ).first()
            if not existing:
                conn = Connector(**cn_data)
                db.add(conn)
                db.flush()
                print(f"Created Connector: {cn_data['name']} ({conn.id})")
            else:
                print(f"Connector already exists: {cn_data['name']} ({existing.id})")

        db.commit()
        print("Successfully committed enterprise credentials and connectors to PostgreSQL!")
    except Exception as e:
        db.rollback()
        print(f"Error seeding assets: {e}")
        raise
    finally:
        db.close()

if __name__ == "__main__":
    seed_banking_assets()
