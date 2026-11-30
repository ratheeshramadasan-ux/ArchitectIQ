import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import React from 'react'
import { UniversalHttpSoapWorkbench } from './components/designer-framework/UniversalHttpSoapWorkbench'

describe('UniversalHttpSoapWorkbench — Postman-Style Test Console & Network Diagnostics', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('renders HTTP Request Workbench with Method, URL bar, Send button, and Request Tabs', () => {
    render(
      <UniversalHttpSoapWorkbench
        activityType="INT_HTTP_REQUEST"
        activityLabel="Adjudicate Claims API"
        nodeId="HTTP_1"
        initialConfig={{
          method: 'POST',
          endpoint: 'https://api.enterprise.internal/v1/claims',
        }}
      />
    )

    expect(screen.getByTestId('universal-http-soap-workbench')).toBeInTheDocument()
    expect(screen.getByLabelText('HTTP Method')).toHaveValue('POST')
    expect(screen.getByLabelText('Request URL')).toHaveValue('https://api.enterprise.internal/v1/claims')
    expect(screen.getByLabelText('Send Request')).toBeInTheDocument()
    expect(screen.getByText(/Guided/i)).toBeInTheDocument()
    expect(screen.getByText(/Advanced/i)).toBeInTheDocument()
    expect(screen.getByText(/Params/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Headers \(2\)/i })).toBeInTheDocument()
    expect(screen.getByText(/Body/i)).toBeInTheDocument()
    expect(screen.getByText(/Auth/i)).toBeInTheDocument()
    expect(screen.getByText(/Data Transformation/i)).toBeInTheDocument()
    expect(screen.getByText(/PII Protection/i)).toBeInTheDocument()
    expect(screen.getByText(/Reliability & Circuit Breaker/i)).toBeInTheDocument()
    expect(screen.getByText(/Assertions/i)).toBeInTheDocument()
  })

  it('switches to SOAP mode and renders WSDL discovery, SOAP 1.1/1.2, and WS-Security controls', async () => {
    // Mock fetch for discover WSDL
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: any) => {
      if (String(url).includes('/wsdl/discover')) {
        return {
          ok: true,
          json: async () => ({
            service_name: 'ClaimService',
            target_namespace: 'http://enterprise.internal/claims',
            operations: ['AdjudicateClaim', 'GetClaimStatus', 'CancelClaim'],
          }),
        } as any
      }
      return { ok: true, json: async () => ({}) } as any
    })

    render(
      <UniversalHttpSoapWorkbench
        activityType="INT_SOAP_REQUEST"
        activityLabel="Claim SOAP WebService"
        nodeId="SOAP_1"
        initialConfig={{
          endpoint: 'https://soap.enterprise.internal/ws/claims/ClaimService?wsdl',
          soap_version: '1.2',
          operation_name: 'AdjudicateClaim',
        }}
      />
    )

    expect(screen.getByText('SOAP')).toBeInTheDocument()
    expect(screen.getByLabelText('SOAP Version')).toHaveValue('1.2')
    const discoverBtn = screen.getByRole('button', { name: /Discover WSDL/i })
    expect(discoverBtn).toBeInTheDocument()

    // Click Discover WSDL
    fireEvent.click(discoverBtn)

    await waitFor(() => {
      expect(screen.getByText(/Discovered 3 operations across 1 service/i)).toBeInTheDocument()
    })

    expect(screen.getByLabelText('SOAP Operation')).toBeInTheDocument()

    // Switch to Auth tab to verify WS-Security
    fireEvent.click(screen.getByText(/Auth/i))
    expect(screen.getByText(/WS-Security/i)).toBeInTheDocument()
    expect(screen.getByText(/PasswordText/i)).toBeInTheDocument()
    expect(screen.getByText(/Include WSSE Timestamp/i)).toBeInTheDocument()
  })

  it('executes Send request, renders Response Status, DataTable, Network Waterfall, and PII Audit', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url: any) => {
      if (String(url).includes('/designer/http/test')) {
        return {
          ok: true,
          json: async () => ({
            status_code: 200,
            headers: { 'content-type': 'application/json', 'x-request-id': 'test-req-123' },
            body: {
              adjudicationId: 'ADJ-1001',
              status: 'APPROVED',
              claims: [
                { claimId: 'CLM-1', ssn: '***-**-1111', amount: 450.0 },
                { claimId: 'CLM-2', ssn: '***-**-2222', amount: 890.0 },
              ],
            },
            timing: {
              dns_ms: 3,
              connect_ms: 12,
              tls_ms: 16,
              ttfb_ms: 45,
              download_ms: 8,
              total_ms: 84,
            },
            pii_audit: [
              {
                entity_type: 'SSN',
                original_sample: '***',
                masked_value: '***-**-1111',
                action: 'MASK',
                path: '$.claims[0].ssn',
              },
            ],
            assertions: [
              { id: '1', passed: true, message: "Assertion 'status_code equals 200' PASSED" },
            ],
            data_table: {
              columns: ['claimId', 'ssn', 'amount'],
              rows: [
                { claimId: 'CLM-1', ssn: '***-**-1111', amount: 450.0 },
                { claimId: 'CLM-2', ssn: '***-**-2222', amount: 890.0 },
              ],
            },
          }),
        } as any
      }
      return { ok: true, json: async () => ({}) } as any
    })

    render(
      <UniversalHttpSoapWorkbench
        activityType="INT_HTTP_REQUEST"
        activityLabel="Test HTTP Request"
        nodeId="HTTP_2"
      />
    )

    // Click Send
    const sendBtn = screen.getByLabelText('Send Request')
    fireEvent.click(sendBtn)

    await waitFor(() => {
      expect(screen.getByText('200 OK')).toBeInTheDocument()
    })

    expect(screen.getByText(/84 ms/i)).toBeInTheDocument()
    expect(screen.getByText(/1 PII Shielded/i)).toBeInTheDocument()

    // 1. Check Pretty view
    expect(screen.getByText(/ADJ-1001/i)).toBeInTheDocument()

    // 2. Check DataTable Preview
    const dtTab = screen.getByRole('button', { name: /DataTable Preview/i })
    fireEvent.click(dtTab)
    expect(screen.getByText('CLM-1')).toBeInTheDocument()
    expect(screen.getByText('CLM-2')).toBeInTheDocument()
    expect(screen.getByText('Export CSV')).toBeInTheDocument()

    // 3. Check Network Timeline Waterfall
    const waterfallTab = screen.getByRole('button', { name: /Network Timeline/i })
    fireEvent.click(waterfallTab)
    expect(screen.getByText(/DNS Lookup/i)).toBeInTheDocument()
    expect(screen.getByText(/TLS Handshake/i)).toBeInTheDocument()
    expect(screen.getByText(/Server Processing \(TTFB\)/i)).toBeInTheDocument()
    expect(screen.getByText(/Total Roundtrip: 84 ms/i)).toBeInTheDocument()

    // 4. Check PII Audit
    const piiTab = screen.getByRole('button', { name: /PII Audit/i })
    fireEvent.click(piiTab)
    expect(screen.getByText('$.claims[0].ssn')).toBeInTheDocument()

    // 5. Check Assertions
    const assertTab = screen.getByRole('button', { name: /Test Results/i })
    fireEvent.click(assertTab)
    expect(screen.getByText(/Assertion 'status_code equals 200' PASSED/i)).toBeInTheDocument()
  })

  it('triggers onApplyConfig with canonical contract when clicking Apply to Activity', () => {
    const handleApply = vi.fn()
    render(
      <UniversalHttpSoapWorkbench
        activityType="INT_HTTP_REQUEST"
        activityLabel="Apply Test Activity"
        nodeId="HTTP_APPLY"
        initialConfig={{
          method: 'PATCH',
          endpoint: 'https://api.enterprise.internal/v1/update',
        }}
        onApplyConfig={handleApply}
      />
    )

    const applyBtn = screen.getByRole('button', { name: /Apply to Activity/i })
    fireEvent.click(applyBtn)

    expect(handleApply).toHaveBeenCalledTimes(1)
    const appliedPayload = handleApply.mock.calls[0][0]
    expect(appliedPayload.method).toBe('PATCH')
    expect(appliedPayload.endpoint).toBe('https://api.enterprise.internal/v1/update')
    expect(appliedPayload.protocol).toBe('HTTP')
    expect(appliedPayload.pii_protection.enabled).toBe(true)
    expect(appliedPayload.circuit_breaker.enabled).toBe(true)
  })
})
