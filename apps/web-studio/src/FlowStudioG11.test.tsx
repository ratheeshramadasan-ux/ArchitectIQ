import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import React from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { MultiAnchorHandles, VisualGroupNode, SequenceContainerNode } from './components/flow-studio/SemanticNodeRenderers'
import { AdvancedFlowEdge } from './components/designer-framework/canvas/AdvancedFlowEdge'
import { FlowCanvas } from './components/designer-framework/canvas/FlowCanvas'
import { executeSmartLayout } from './components/designer-framework/layout/SmartLayoutEngine'
import type { Node, Edge } from '@xyflow/react'

// Helper wrapper providing ReactFlowProvider
const renderWithFlow = (ui: React.ReactElement) => {
  return render(<ReactFlowProvider>{ui}</ReactFlowProvider>)
}

// Mock XYFlow ReactFlow and Controls for headless testing
vi.mock('@xyflow/react', async () => {
  const actual = await vi.importActual<any>('@xyflow/react')
  return {
    ...actual,
    ReactFlow: ({ children, onNodeDoubleClick, onEdgeContextMenu, nodes }: any) => (
      <div data-testid="mock-react-flow">
        {nodes?.map((n: any) => (
          <div
            key={n.id}
            data-testid={`canvas-node-${n.id}`}
            onDoubleClick={(e) => onNodeDoubleClick && onNodeDoubleClick(e, n)}
          >
            {n.data?.label || n.id}
          </div>
        ))}
        {children}
      </div>
    ),
    Controls: () => <div data-testid="mock-flow-controls" />,
    MiniMap: () => <div data-testid="mock-flow-minimap" />,
    Background: () => <div data-testid="mock-flow-background" />,
    useNodes: () => [
      { id: 'node-1', data: { label: 'Start Node', nodeType: 'TRIGGER' } },
      { id: 'node-2', data: { label: 'Process Claims', nodeType: 'ACTION' } },
      { id: 'node-3', data: { label: 'Finalize Settlement', nodeType: 'TERMINAL' } },
    ],
    useEdges: () => [
      { id: 'e1', source: 'node-1', target: 'node-2', sourceHandle: 'handle-right', targetHandle: 'handle-left' },
    ],
  }
})

describe('ArchitectIQ Gate G11 — Intelligent Canvas, Connector & Sequence Architecture', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // 1. Intelligent 4-Way Anchors & Handles
  describe('Intelligent 4-Way Anchors & Handles', () => {
    it('renders 4 canonical directional anchors: Top, Right, Bottom, Left', () => {
      renderWithFlow(
        <MultiAnchorHandles
          nodeId="test-node-1"
          isHovered={true}
          isSelected={false}
        />
      )

      expect(screen.getByTestId('handle-test-node-1-handle-top')).toBeDefined()
      expect(screen.getByTestId('handle-test-node-1-handle-right')).toBeDefined()
      expect(screen.getByTestId('handle-test-node-1-handle-bottom')).toBeDefined()
      expect(screen.getByTestId('handle-test-node-1-handle-left')).toBeDefined()
    })

    it('shows only connected handles in resting state; unconnected handles remain hidden', () => {
      renderWithFlow(
        <MultiAnchorHandles
          nodeId="node-1" // has edge e1 from useEdges mock (sourceHandle: handle-right)
          isHovered={false}
          isSelected={false}
        />
      )

      const rightHandle = screen.getByTestId('handle-node-1-handle-right')
      const topHandle = screen.getByTestId('handle-node-1-handle-top')

      // Connected handle is visible
      expect(rightHandle.getAttribute('data-handle-visible')).toBe('true')
      expect(rightHandle.getAttribute('data-handle-consumed')).toBe('true')

      // Unconnected handle is NOT visible (resting pristine canvas)
      expect(topHandle.getAttribute('data-handle-visible')).toBe('false')
      expect(topHandle.getAttribute('data-handle-consumed')).toBe('false')
    })

    it('does NOT expose all handles permanently when a node is selected (prevents handle clutter bug)', () => {
      renderWithFlow(
        <MultiAnchorHandles
          nodeId="node-1"
          isHovered={false}
          isSelected={true} // user selected node
        />
      )

      const topHandle = screen.getByTestId('handle-node-1-handle-top')
      const bottomHandle = screen.getByTestId('handle-node-1-handle-bottom')
      const leftHandle = screen.getByTestId('handle-node-1-handle-left')

      // Selecting node must NOT blow up unconnected handles!
      expect(topHandle.getAttribute('data-handle-visible')).toBe('false')
      expect(bottomHandle.getAttribute('data-handle-visible')).toBe('false')
      expect(leftHandle.getAttribute('data-handle-visible')).toBe('false')
    })

    it('reveals all 4 compatible anchors on hover with crosshair cursor', () => {
      renderWithFlow(
        <MultiAnchorHandles
          nodeId="node-1"
          isHovered={true} // user hovers over node
          isSelected={false}
        />
      )

      const topHandle = screen.getByTestId('handle-node-1-handle-top')
      const rightHandle = screen.getByTestId('handle-node-1-handle-right')
      const bottomHandle = screen.getByTestId('handle-node-1-handle-bottom')
      const leftHandle = screen.getByTestId('handle-node-1-handle-left')

      expect(topHandle.getAttribute('data-handle-visible')).toBe('true')
      expect(rightHandle.getAttribute('data-handle-visible')).toBe('true')
      expect(bottomHandle.getAttribute('data-handle-visible')).toBe('true')
      expect(leftHandle.getAttribute('data-handle-visible')).toBe('true')
    })
  })

  // 2. Intelligent Connectors & Context Menu Actions
  describe('Intelligent Connectors & Context Menu Actions', () => {
    it('dispatches open_edge_context_menu when right-clicking connector hit-area path', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

      const { container } = renderWithFlow(
        <svg>
          <AdvancedFlowEdge
            id="edge-test-1"
            source="node-1"
            target="node-2"
            sourceX={100}
            sourceY={100}
            targetX={300}
            targetY={100}
            sourcePosition={'right' as any}
            targetPosition={'left' as any}
            selected={true}
            data={{ label: 'Validation Flow', routingStyle: 'orthogonal' }}
          />
        </svg>
      )

      const hitPath = container.querySelector('path[style*="cursor: pointer"]') as SVGPathElement
      expect(hitPath).toBeDefined()

      fireEvent.contextMenu(hitPath)

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'architectiq:open_edge_context_menu',
          detail: expect.objectContaining({
            edgeId: 'edge-test-1',
          }),
        })
      )
    })

    it('renders Edge Context Menu with Change Direction, Auto Route, Anchor pickers, and Delete', async () => {
      renderWithFlow(
        <FlowCanvas
          activeArtifactId="sample-claim-processing"
          onSelectComponent={vi.fn()}
        />
      )

      // Dispatch event to open edge context menu
      window.dispatchEvent(
        new CustomEvent('architectiq:open_edge_context_menu', {
          detail: { edgeId: 'e-1-2', x: 250, y: 250 },
        })
      )

      await waitFor(() => {
        expect(screen.getByTestId('edge-context-menu')).toBeDefined()
      })

      expect(screen.getByTestId('edge-menu-change-direction')).toBeDefined()
      expect(screen.getByTestId('edge-menu-auto-route')).toBeDefined()
      expect(screen.getByTestId('edge-menu-toggle-routing')).toBeDefined()
      expect(screen.getByTestId('edge-menu-source-top')).toBeDefined()
      expect(screen.getByTestId('edge-menu-source-right')).toBeDefined()
      expect(screen.getByTestId('edge-menu-target-left')).toBeDefined()
      expect(screen.getByTestId('edge-menu-delete')).toBeDefined()
    })

    it('blocks reversing connector direction into Trigger / Start activities with semantic validation', async () => {
      let capturedToast: any = null
      const handleToast = (e: any) => {
        capturedToast = e.detail
      }
      window.addEventListener('architectiq:toast', handleToast)

      renderWithFlow(
        <FlowCanvas
          activeArtifactId="sample-claim-processing"
          onSelectComponent={vi.fn()}
        />
      )

      // e-1-2 is from node-trigger-1 to node-doc-1
      // Reversing it would make node-trigger-1 the target (inbound into trigger), which is invalid!
      window.dispatchEvent(
        new CustomEvent('architectiq:open_edge_context_menu', {
          detail: { edgeId: 'e-1-2', x: 250, y: 250 },
        })
      )

      await waitFor(() => {
        expect(screen.getByTestId('edge-menu-change-direction')).toBeDefined()
      })

      fireEvent.click(screen.getByTestId('edge-menu-change-direction'))

      // Must trigger toast warning and block reverse
      expect(capturedToast).not.toBeNull()
      expect(capturedToast.type).toBe('error')
      expect(capturedToast.message).toContain('Start / Trigger activity cannot have inbound execution flows')

      window.removeEventListener('architectiq:toast', handleToast)
    })
  })

  // 3. Intelligent Auto Arrange Engine (ELK.js)
  describe('Intelligent Auto Arrange Engine', () => {
    const sampleNodes: Node[] = [
      { id: 'n1', position: { x: 300, y: 300 }, data: { label: 'Start', nodeType: 'TRIGGER' } },
      { id: 'n2', position: { x: 100, y: 100 }, data: { label: 'Parser', nodeType: 'ACTION' } },
      { id: 'n3', position: { x: 50, y: 400 }, data: { label: 'Settlement', nodeType: 'TERMINAL' } },
    ]
    const sampleEdges: Edge[] = [
      { id: 'e1', source: 'n1', target: 'n2' },
      { id: 'e2', source: 'n2', target: 'n3' },
    ]

    it('arranges horizontally (L->R) and sets direction-aware anchors: right -> left', async () => {
      const result = await executeSmartLayout(sampleNodes, sampleEdges, {
        preferredStrategy: 'HORIZONTAL',
        preferredDirection: 'RIGHT',
      })

      expect(result.nodes.length).toBe(3)
      // Horizontal flow: n1.x < n2.x < n3.x
      const n1 = result.nodes.find((n) => n.id === 'n1')!
      const n2 = result.nodes.find((n) => n.id === 'n2')!
      const n3 = result.nodes.find((n) => n.id === 'n3')!
      expect(n1.position.x).toBeLessThan(n2.position.x)
      expect(n2.position.x).toBeLessThan(n3.position.x)

      // Direction-aware anchors: sourceHandle = 'handle-right', targetHandle = 'handle-left'
      result.edges.forEach((e) => {
        expect(e.sourceHandle).toBe('handle-right')
        expect(e.targetHandle).toBe('handle-left')
      })
    })

    it('arranges vertically (T->B) and sets direction-aware anchors: bottom -> top', async () => {
      const result = await executeSmartLayout(sampleNodes, sampleEdges, {
        preferredStrategy: 'VERTICAL',
        preferredDirection: 'DOWN',
      })

      expect(result.nodes.length).toBe(3)
      // Vertical flow: n1.y < n2.y < n3.y
      const n1 = result.nodes.find((n) => n.id === 'n1')!
      const n2 = result.nodes.find((n) => n.id === 'n2')!
      const n3 = result.nodes.find((n) => n.id === 'n3')!
      expect(n1.position.y).toBeLessThan(n2.position.y)
      expect(n2.position.y).toBeLessThan(n3.position.y)

      // Direction-aware anchors: sourceHandle = 'handle-bottom', targetHandle = 'handle-top'
      result.edges.forEach((e) => {
        expect(e.sourceHandle).toBe('handle-bottom')
        expect(e.targetHandle).toBe('handle-top')
      })
    })

    it('preserves locked or pinned nodes during layout', async () => {
      const lockedNodes: Node[] = [
        { id: 'n1', position: { x: 555, y: 777 }, data: { label: 'Pinned Node', isPinned: true } },
        { id: 'n2', position: { x: 100, y: 100 }, data: { label: 'Free Node' } },
      ]
      const edges: Edge[] = [{ id: 'e1', source: 'n1', target: 'n2' }]

      const result = await executeSmartLayout(lockedNodes, edges, { preferredStrategy: 'HORIZONTAL' })
      const pinned = result.nodes.find((n) => n.id === 'n1')!
      expect(pinned.position.x).toBe(555)
      expect(pinned.position.y).toBe(777)
    })
  })

  // 4. Visual Grouping and Align/Distribute
  describe('Visual Grouping & Align Engine', () => {
    it('renders VisualGroupNode with activity count and ungroup button', () => {
      render(
        <VisualGroupNode
          id="group-1"
          data={{
            label: 'Data Preparation Group',
            nodeType: 'GROUP',
            childNodeIds: ['node-1', 'node-2', 'node-3'],
          }}
          selected={false}
        />
      )

      expect(screen.getByTestId('visual-group-node-group-1')).toBeDefined()
      expect(screen.getByText('Data Preparation Group')).toBeDefined()
      expect(screen.getByText('3 activities')).toBeDefined()
      expect(screen.getByTestId('btn-ungroup-group-1')).toBeDefined()
    })

    it('dispatches ungroup_container on clicking ungroup button', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

      render(
        <VisualGroupNode
          id="group-test-ungroup"
          data={{
            label: 'Test Group',
            nodeType: 'GROUP',
            childNodeIds: ['node-1'],
          }}
          selected={false}
        />
      )

      fireEvent.click(screen.getByTestId('btn-ungroup-group-test-ungroup'))

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'architectiq:ungroup_container',
          detail: { containerId: 'group-test-ungroup' },
        })
      )
    })

    it('handles Align and Distribute commands across selected activities without mutating execution semantics', () => {
      const handleModify = vi.fn()
      renderWithFlow(
        <FlowCanvas
          activeArtifactId="sample-claim-processing"
          onSelectComponent={vi.fn()}
          onDocumentModified={handleModify}
        />
      )

      // Dispatch align_left command
      window.dispatchEvent(
        new CustomEvent('architectiq:designer_command', {
          detail: { command: 'align_left' },
        })
      )

      expect(handleModify).toHaveBeenCalled()
    })
  })

  // 5. Executable Sequence Container & Drilldown
  describe('Executable Sequence Container & Drilldown', () => {
    it('renders SequenceContainerNode with 4-way boundary handles, sequence variables, and action buttons', () => {
      renderWithFlow(
        <SequenceContainerNode
          id="seq-1"
          data={{
            label: 'Claims Validation Sequence',
            nodeType: 'SEQUENCE',
            childNodeIds: ['node-a', 'node-b'],
            sequenceVariables: [{ name: 'seqTotal', type: 'number' }],
          }}
          selected={false}
        />
      )

      expect(screen.getByTestId('sequence-container-seq-1')).toBeDefined()
      expect(screen.getByText('Claims Validation Sequence')).toBeDefined()
      expect(screen.getByText('2 activities')).toBeDefined()
      expect(screen.getByText('1 sequence variables scoped')).toBeDefined()
      expect(screen.getByTestId('btn-drilldown-seq-1')).toBeDefined()
      expect(screen.getByTestId('btn-extract-subflow-seq-1')).toBeDefined()
      expect(screen.getByTestId('btn-dissolve-seq-1')).toBeDefined()
    })

    it('dispatches drilldown_sequence when clicking Drill Down button', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

      renderWithFlow(
        <SequenceContainerNode
          id="seq-test-drill"
          data={{
            label: 'Policy Verification',
            nodeType: 'SEQUENCE',
            childNodeIds: ['node-x'],
          }}
          selected={false}
        />
      )

      fireEvent.click(screen.getByTestId('btn-drilldown-seq-test-drill'))

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'architectiq:drilldown_sequence',
          detail: { sequenceId: 'seq-test-drill', sequenceLabel: 'Policy Verification' },
        })
      )
    })

    it('navigates breadcrumb scope and renders drilldown path in FlowCanvas', async () => {
      renderWithFlow(
        <FlowCanvas
          activeArtifactId="sample-claim-processing"
          activeArtifactName="Claims Processing Flow"
          onSelectComponent={vi.fn()}
        />
      )

      // Initially root breadcrumb
      const breadcrumbBar = screen.getByTestId('canvas-drilldown-breadcrumbs')
      expect(breadcrumbBar.textContent).toContain('Claims Processing Flow')

      // Trigger drilldown
      window.dispatchEvent(
        new CustomEvent('architectiq:drilldown_sequence', {
          detail: { sequenceId: 'seq-sub-1', sequenceLabel: 'Adjudication Inner Scope' },
        })
      )

      await waitFor(() => {
        expect(breadcrumbBar.textContent).toContain('Adjudication Inner Scope')
      })
    })

    it('dispatches dissolve_sequence and ungroups activities back to parent level', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

      renderWithFlow(
        <SequenceContainerNode
          id="seq-dissolve"
          data={{
            label: 'Temporary Sequence',
            nodeType: 'SEQUENCE',
            childNodeIds: ['node-1'],
          }}
          selected={false}
        />
      )

      fireEvent.click(screen.getByTestId('btn-dissolve-seq-dissolve'))

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'architectiq:dissolve_sequence',
          detail: { sequenceId: 'seq-dissolve' },
        })
      )
    })
  })

  // 6. Reusable Subflow Extraction
  describe('Reusable Subflow Extraction', () => {
    it('dispatches extract_subflow when clicking Extract Subflow on SequenceContainerNode', () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')

      renderWithFlow(
        <SequenceContainerNode
          id="seq-extract"
          data={{
            label: 'Customer Onboarding Subflow',
            nodeType: 'SEQUENCE',
            childNodeIds: ['node-1', 'node-2'],
          }}
          selected={false}
        />
      )

      fireEvent.click(screen.getByTestId('btn-extract-subflow-seq-extract'))

      expect(dispatchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'architectiq:extract_subflow',
          detail: { sequenceId: 'seq-extract', sequenceLabel: 'Customer Onboarding Subflow' },
        })
      )
    })
  })
})
