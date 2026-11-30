import re

with open('apps/api/workflow_designer.py', 'r', encoding='utf-8') as f:
    content = f.read()

old_node = """class WorkflowNode(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    type: str = Field(..., description="Canonical node type")
    label: str = Field(..., min_length=1, max_length=200)
    config: dict[str, Any] = Field(default_factory=dict)
    position: NodePosition = Field(default_factory=lambda: NodePosition(x=100.0, y=100.0))
    inputs: list[str] = Field(default_factory=list)
    outputs: list[str] = Field(default_factory=list)"""

new_node = """class WorkflowNode(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    type: str = Field(..., description="Canonical node type")
    label: str = Field(..., min_length=1, max_length=200)
    config: dict[str, Any] = Field(default_factory=dict)
    position: NodePosition = Field(default_factory=lambda: NodePosition(x=100.0, y=100.0))
    inputs: list[str] = Field(default_factory=list)
    outputs: list[str] = Field(default_factory=list)
    comments: list[dict[str, Any]] = Field(default_factory=list)
    comment: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)
    model_config = {"extra": "allow"}"""

old_edge = """class WorkflowEdge(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    source: str = Field(..., description="Source node ID")
    target: str = Field(..., description="Target node ID")
    sourceHandle: str | None = None
    targetHandle: str | None = None
    label: str | None = None"""

new_edge = """class WorkflowEdge(BaseModel):
    id: str = Field(..., min_length=1, max_length=100)
    source: str = Field(..., description="Source node ID")
    target: str = Field(..., description="Target node ID")
    sourceHandle: str | None = None
    targetHandle: str | None = None
    label: str | None = None
    data: dict[str, Any] = Field(default_factory=dict)
    model_config = {"extra": "allow"}"""

old_schema = """class WorkflowDefinitionSchema(BaseModel):
    nodes: list[WorkflowNode] = Field(default_factory=list)
    edges: list[WorkflowEdge] = Field(default_factory=list)
    variables: list[WorkflowVariable] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)"""

new_schema = """class WorkflowDefinitionSchema(BaseModel):
    nodes: list[WorkflowNode] = Field(default_factory=list)
    edges: list[WorkflowEdge] = Field(default_factory=list)
    variables: list[WorkflowVariable] = Field(default_factory=list)
    comments: list[dict[str, Any]] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)
    model_config = {"extra": "allow"}"""

content = content.replace(old_node.replace('\r\n', '\n'), new_node.replace('\r\n', '\n'))
content = content.replace(old_edge.replace('\r\n', '\n'), new_edge.replace('\r\n', '\n'))
content = content.replace(old_schema.replace('\r\n', '\n'), new_schema.replace('\r\n', '\n'))

with open('apps/api/workflow_designer.py', 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated workflow_designer.py successfully.")
