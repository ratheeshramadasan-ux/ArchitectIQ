with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'r', encoding='utf-8') as f:
    lines = f.readlines()

start = None
end = None
for i, l in enumerate(lines):
    if 'const _handleSaveSchedule = async () => {' in l:
        start = i
    if start is not None and 'const handleToggleSchedule = async (' in l:
        end = i
        break

if start is not None and end is not None:
    lines = lines[:start] + lines[end:]
    with open('apps/web-studio/src/ManageFoldersStudio.tsx', 'w', encoding='utf-8') as f:
        f.writelines(lines)
    print(f'Removed _handleSaveSchedule from line {start} to {end}!')
else:
    print('Indices not found!')
