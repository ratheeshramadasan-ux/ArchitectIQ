import os

for root, dirs, files in os.walk('apps/api'):
    if '.venv' in root or '__pycache__' in root:
        continue
    for f in files:
        if f.endswith('.py'):
            p = os.path.join(root, f)
            with open(p, 'r', encoding='utf-8', errors='ignore') as fp:
                txt = fp.read()
                has_appr = 'ApprovalTask' in txt
                has_human = 'HumanTask' in txt
                if has_appr or has_human:
                    print(f"{p}: ApprovalTask={has_appr}, HumanTask={has_human}")
