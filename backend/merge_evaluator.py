
import ast
from pathlib import Path

current_file = Path("evaluator.py")
old_file = Path("evaluator_main_backup.py")

current = current_file.read_text(encoding="utf-8")
old = old_file.read_text(encoding="utf-8")

# Parse both files
current_tree = ast.parse(current)
old_tree = ast.parse(old)

# Functions needed from the old evaluator
required_functions = [
    "load_rubric",
    "flatten_rubric",
    "calculate_score",
    "build_session_evidence",
    "evaluate_session",
]

# Extract the original function source code
old_lines = old.splitlines(keepends=True)
extracted = []

for node in old_tree.body:
    if isinstance(node, ast.FunctionDef) and node.name in required_functions:
        function_code = "".join(
            old_lines[node.lineno - 1:node.end_lineno]
        )
        extracted.append(function_code)

found = {
    node.name
    for node in old_tree.body
    if isinstance(node, ast.FunctionDef)
}

missing = [
    name for name in required_functions
    if name not in found
]

if missing:
    raise ValueError(f"Missing functions in old evaluator: {missing}")

# Avoid inserting duplicate functions
current_functions = {
    node.name
    for node in current_tree.body
    if isinstance(node, ast.FunctionDef)
}

duplicates = [
    name for name in required_functions
    if name in current_functions
]

if duplicates:
    raise ValueError(f"These functions already exist: {duplicates}")

# Add Path import if needed
if "from pathlib import import Path" not in current:
    current = "from pathlib import Path\n" + current

# Insert functions before the terminal test
marker = "# TERMINAL TEST"

if marker not in current:
    raise ValueError("Could not find TERMINAL TEST marker.")

merged_functions = "\n\n\n".join(extracted)

current = current.replace(
    marker,
    merged_functions + "\n\n\n" + marker,
    1
)

# Validate before saving
ast.parse(current)

current_file.write_text(current, encoding="utf-8")

print("SUCCESS: Evaluator functions merged.")
print("Added:", ", ".join(required_functions))
print("New case-generation code preserved.")
