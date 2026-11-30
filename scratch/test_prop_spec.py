import sys
import os
sys.path.insert(0, os.path.abspath('apps/api'))
from dotenv import load_dotenv
load_dotenv('apps/api/.env')

from activity_registry import PropertyFieldSpec, ActivityContract

p = PropertyFieldSpec(
    name="test",
    label="Test",
    type="string",
    help_text="Detailed contextual help text",
    allowed_values="Any valid alphanumeric string",
    examples=["Example 1", "Example 2"],
    inheritance="Inherits from Canvas"
)
print("PropertyFieldSpec test passed:", p.model_dump())
