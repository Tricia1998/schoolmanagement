from pathlib import Path
text = Path('src/App.tsx').read_text(encoding='utf8')
start=4363-1
end=4907-1
segment = text.splitlines()[start:end+1]
stack=[]
state='normal'
quote=None
for line_no, line in enumerate(segment, start=start+1):
    i=0
    while i < len(line):
        ch=line[i]
        prev=line[i-1] if i>0 else ''
        if state == 'comment_line':
            break
        if state == 'comment_block':
            if prev == '*' and ch == '/':
                state='normal'
            i+=1
            continue
        if state in ('single','double','template'):
            if ch == '\\':
                i += 2
                continue
            if (state=='single' and ch=="'") or (state=='double' and ch=='"') or (state=='template' and ch=='`'):
                state='normal'
            i+=1
            continue
        if prev == '/' and ch == '/':
            state='comment_line'
            i+=1
            continue
        if prev == '/' and ch == '*':
            state='comment_block'
            i+=1
            continue
        if ch == "'":
            state='single'
        elif ch == '"':
            state='double'
        elif ch == '`':
            state='template'
        elif ch in '({':
            stack.append((ch,line_no,i+1,line))
        elif ch in ')}':
            if not stack:
                print('unmatched closing', ch, 'at', line_no, i+1)
                raise SystemExit(1)
            top, tline, tcol, _ = stack.pop()
            if {')':'(', '}':'{'}[ch] != top:
                print('mismatch', top, 'at', tline, tcol, 'with', ch, 'at', line_no, i+1)
                raise SystemExit(1)
        i += 1
    state = 'normal' if state=='comment_line' else state
print('done, stack len', len(stack))
print('top stack', stack[-5:])
