import re

# 1. Patch FlowStudio.tsx
with open('apps/web-studio/src/FlowStudio.tsx', 'r', encoding='utf-8') as f:
    flow_studio = f.read()

# Replace loading
old_load = """        const def = data.definition || {}
        const loadedNodes: Node[] = (def.nodes || []).map((n: { id: string; type: string; label: string; config?: Record<string, unknown>; position?: { x: number; y: number } }) => ({
          id: n.id,
          type: 'architectNode',
          position: n.position || { x: 100, y: 100 },
          data: {
            label: n.label,
            nodeType: n.type,
            config: n.config || {},
          },
        }))"""

new_load = """        const def = data.definition || {}
        const topComments = Array.isArray(def.comments) ? def.comments : []
        const loadedNodes: Node[] = (def.nodes || []).map((n: any) => {
          const nodeData = n.data || {}
          const existingComments = Array.isArray(nodeData.comments)
            ? nodeData.comments
            : Array.isArray(n.comments)
            ? n.comments
            : []
          const matchingTop = topComments.filter((c: any) => c.objectId === n.id)
          const allComments = [...existingComments, ...matchingTop]
          const dedupedComments = Array.from(new Map(allComments.map((c: any) => [c.id, c])).values())
          return {
            id: n.id,
            type: 'architectNode',
            position: n.position || { x: 100, y: 100 },
            data: {
              ...nodeData,
              label: n.label || nodeData.label,
              nodeType: n.type || nodeData.nodeType,
              config: n.config || nodeData.config || {},
              comments: dedupedComments,
              comment: dedupedComments.length > 0 ? dedupedComments[0].text : (n.comment || nodeData.comment),
            },
          }
        })"""

# Replace serialization
old_ser = """  // Graph serialization helper
  const getSerializedDefinition = () => ({
    nodes: nodes.map((n) => ({
      id: n.id,
      type: (n.data as unknown as WorkflowNodeData).nodeType,
      label: (n.data as unknown as WorkflowNodeData).label,
      config: (n.data as unknown as WorkflowNodeData).config || {},
      position: n.position,
    })),
    edges: edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      label: typeof e.label === 'string' ? e.label : undefined,
    })),
    variables,
    metadata: {
      updated_at: new Date().toISOString(),
    },
  })"""

new_ser = """  // Graph serialization helper
  const getSerializedDefinition = () => {
    const nodeComments = nodes.flatMap((n: any) =>
      ((n.data as any)?.comments || []).map((c: any) => ({
        ...c,
        objectId: n.id,
        objectType: 'NODE',
        flowId: activeWorkflowId,
      }))
    )
    return {
      nodes: nodes.map((n) => {
        const d = (n.data || {}) as any
        return {
          id: n.id,
          type: d.nodeType || 'ACTION',
          label: d.label || 'Node',
          config: d.config || {},
          position: n.position,
          comments: d.comments || [],
          comment: d.comment || (d.comments && d.comments[0]?.text) || undefined,
          data: d,
        }
      }),
      edges: edges.map((e) => ({
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle,
        targetHandle: e.targetHandle,
        label: typeof e.label === 'string' ? e.label : undefined,
        data: e.data,
      })),
      variables,
      comments: nodeComments,
      metadata: {
        updated_at: new Date().toISOString(),
      },
    }
  }"""

# Add event listener
old_keydown = """    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedNode, handleUndo, handleRedo, handleDuplicateNode, configModalNode, commandPaletteOpen, setNodes])"""

new_keydown = """    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [selectedNode, handleUndo, handleRedo, handleDuplicateNode, configModalNode, commandPaletteOpen, setNodes])

  // Listen for canvas event updates (node comments, clear canvas, etc.)
  useEffect(() => {
    const handleUpdateNodeData = (e: any) => {
      const targetId = e.detail?.id || e.detail?.nodeId
      if (!targetId) return
      setNodes((nds) =>
        nds.map((n) => {
          if (n.id === targetId) {
            const currentData = (n.data || {}) as any
            const updatedComments = e.detail.comments !== undefined ? e.detail.comments : currentData.comments
            const updatedComment = e.detail.comment !== undefined ? e.detail.comment : currentData.comment
            return {
              ...n,
              data: {
                ...currentData,
                ...(e.detail.data || {}),
                label: e.detail.label || currentData.label,
                config: { ...(currentData.config || {}), ...(e.detail.config || {}) },
                comments: updatedComments,
                comment: updatedComment,
              },
            }
          }
          return n
        })
      )
    }

    const handleDeleteAllNodes = () => {
      setNodes([])
      setEdges([])
      setSelectedNode(null)
    }

    window.addEventListener('architectiq:update_node_data', handleUpdateNodeData)
    window.addEventListener('architectiq:delete_all_nodes', handleDeleteAllNodes)
    return () => {
      window.removeEventListener('architectiq:update_node_data', handleUpdateNodeData)
      window.removeEventListener('architectiq:delete_all_nodes', handleDeleteAllNodes)
    }
  }, [setNodes, setEdges])"""

flow_studio = flow_studio.replace(old_load.replace('\r\n', '\n'), new_load.replace('\r\n', '\n'))
flow_studio = flow_studio.replace(old_ser.replace('\r\n', '\n'), new_ser.replace('\r\n', '\n'))
flow_studio = flow_studio.replace(old_keydown.replace('\r\n', '\n'), new_keydown.replace('\r\n', '\n'))

with open('apps/web-studio/src/FlowStudio.tsx', 'w', encoding='utf-8') as f:
    f.write(flow_studio)

print("FlowStudio.tsx patched successfully.")

# 2. Patch FlowCanvas.tsx
with open('apps/web-studio/src/components/designer-framework/canvas/FlowCanvas.tsx', 'r', encoding='utf-8') as f:
    flow_canvas = f.read()

old_canvas_comp = """    const handleCompUpdate = (e: any) => {
      if (e.detail?.id) {
        setNodes((nds) => {
          const next = nds.map((n) =>
            n.id === e.detail.id
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    label: e.detail.label || (n.data as any)?.label,
                    config: { ...((n.data as any)?.config || {}), ...(e.detail.config || {}) },
                  },
                }
              : n
          )
          notifyGraphChange(next, edges)
          return next
        })
        onDocumentModified?.()
      }
    }"""

new_canvas_comp = """    const handleCompUpdate = (e: any) => {
      const targetId = e.detail?.id || e.detail?.nodeId
      if (targetId) {
        setNodes((nds) => {
          const next = nds.map((n) =>
            n.id === targetId
              ? {
                  ...n,
                  data: {
                    ...n.data,
                    label: e.detail.label || (n.data as any)?.label,
                    config: { ...((n.data as any)?.config || {}), ...(e.detail.config || {}) },
                    comments: e.detail.comments !== undefined ? e.detail.comments : (n.data as any)?.comments,
                    comment: e.detail.comment !== undefined ? e.detail.comment : (n.data as any)?.comment,
                    ...(e.detail.data || {}),
                  },
                }
              : n
          )
          notifyGraphChange(next, edges)
          return next
        })
        onDocumentModified?.()
      }
    }"""

flow_canvas = flow_canvas.replace(old_canvas_comp.replace('\r\n', '\n'), new_canvas_comp.replace('\r\n', '\n'))

with open('apps/web-studio/src/components/designer-framework/canvas/FlowCanvas.tsx', 'w', encoding='utf-8') as f:
    f.write(flow_canvas)

print("FlowCanvas.tsx patched successfully.")
