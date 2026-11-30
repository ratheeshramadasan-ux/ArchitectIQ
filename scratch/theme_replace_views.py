def theme_replace(file_path):
    with open(file_path, 'r', encoding='utf-8') as f:
        text = f.read()

    replacements = [
        # Blue accents to product accent
        ('#2563eb', 'var(--accent)'),
        ('rgba(37, 99, 235, 0.1)', 'color-mix(in srgb, var(--accent) 15%, transparent)'),
        ('rgba(37, 99, 235, 0.08)', 'color-mix(in srgb, var(--accent) 15%, transparent)'),
        ('rgba(37, 99, 235, 0.05)', 'color-mix(in srgb, var(--accent) 10%, transparent)'),
        ('rgba(37, 99, 235, 0.02)', 'color-mix(in srgb, var(--accent) 5%, transparent)'),
        ('rgba(37,99,235,0.08)', 'color-mix(in srgb, var(--accent) 15%, transparent)'),
        ('rgba(37,99,235,0.25)', 'color-mix(in srgb, var(--accent) 30%, transparent)'),

        # Dark Slate text to product foreground
        ('#1e293b', 'var(--foreground)'),
        ('#0f172a', 'var(--foreground)'),
        ('#334155', 'var(--foreground)'),
        ('#475569', 'var(--muted-foreground)'),

        # Cold Slate muted text to product muted-foreground
        ('#64748b', 'var(--muted-foreground)'),
        ('#94a3b8', 'var(--muted-foreground)'),

        # Cold Slate backgrounds to product background/card mix
        ('#f8fafc', 'color-mix(in srgb, var(--background) 50%, var(--card))'),
        ('#fafafa', 'color-mix(in srgb, var(--background) 40%, var(--card))'),
        ('#f1f5f9', 'color-mix(in srgb, var(--background) 60%, var(--card))'),

        # Cold Slate borders to product border
        ('#e2e8f0', 'var(--border)'),
        ('#cbd5e1', 'var(--border)'),
        ('rgba(0,0,0,0.12)', 'var(--border)'),
        ('rgba(0,0,0,0.1)', 'var(--border)'),
        ('rgba(0,0,0,0.08)', 'color-mix(in srgb, var(--border) 60%, transparent)'),
        ('rgba(0,0,0,0.06)', 'color-mix(in srgb, var(--border) 50%, transparent)'),
        ('rgba(0,0,0,0.04)', 'color-mix(in srgb, var(--border) 30%, transparent)'),
        ('rgba(0,0,0,0.02)', 'transparent'),

        # Backgrounds:
        ("background: '#fff'", "background: 'var(--card)'"),
        ('background: "#fff"', 'background: "var(--card)"'),
        ("background: '#ffffff'", "background: 'var(--card)'"),
        ('background: "#ffffff"', 'background: "var(--card)"'),
    ]

    for old, new in replacements:
        text = text.replace(old, new)

    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(text)

    print(f'Theme tokens applied to {file_path}')

theme_replace(r'apps\web-studio\src\components\dashboard\RuntimeCapacityDashboardView.tsx')
theme_replace(r'apps\web-studio\src\components\dashboard\ProcessDashboardView.tsx')
theme_replace(r'apps\web-studio\src\components\dashboard\ReportingCenterView.tsx')
