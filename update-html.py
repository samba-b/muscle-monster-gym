from pathlib import Path
import re
path = Path('muscle-monster-gym.html')
text = path.read_text()
text, n1 = re.subn(r'<style>.*?</style>', '<link rel="stylesheet" href="styles.css">', text, flags=re.S)
text, n2 = re.subn(r'<script>.*?</script>\s*</body>', '<script defer src="app.js"></script>\n</body>', text, flags=re.S)
replacements = [
    ("onclick=\"showPage('dashboard',this)\"", "data-page=\"dashboard\" onclick=\"showPage('dashboard',this)\""),
    ("onclick=\"showPage('members',this)\"", "data-page=\"members\" onclick=\"showPage('members',this)\""),
    ("onclick=\"showPage('add-member',this)\"", "data-page=\"add-member\" onclick=\"showPage('add-member',this)\""),
    ("onclick=\"showPage('fitness',this)\"", "data-page=\"fitness\" onclick=\"showPage('fitness',this)\""),
    ("onclick=\"showPage('memberships',this)\"", "data-page=\"memberships\" onclick=\"showPage('memberships',this)\""),
    ("onclick=\"showPage('import-export',this)\"", "data-page=\"import-export\" onclick=\"showPage('import-export',this)\""),
    ("onclick=\"showPage('messaging',this)\"", "data-page=\"messaging\" onclick=\"showPage('messaging',this)\""),
]
for old, new in replacements:
    text = text.replace(old, new)
path.write_text(text)
print('style replacements:', n1, 'script replacements:', n2)
