from pathlib import Path
from itertools import islice
text = Path('src/App.tsx').read_text(encoding='utf8')
lines = text.splitlines()
for i, line in enumerate(islice(lines, 4650-1, 4915), start=4650):
    print(f'{i}: {line}')
