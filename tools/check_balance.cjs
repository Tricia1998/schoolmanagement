const fs = require('fs');
const path = 'src/App.tsx';
const text = fs.readFileSync(path,'utf8');
const lines = text.split(/\r?\n/);
let paren=0, brace=0, sq=0;
let inSingle=false,inDouble=false,inBack=false,inLineComment=false,inBlockComment=false;
for(let i=0;i<lines.length;i++){
  const line = lines[i];
  for(let j=0;j<line.length;j++){
    const ch = line[j];
    const next = line[j+1];
    if(inLineComment){ break; }
    if(inBlockComment){ if(ch==='*' && next==='/' ){ inBlockComment=false; j++; continue;} else continue; }
    if(!inSingle && !inDouble && !inBack){
      if(ch==='/' && next==='/' ){ inLineComment=true; j++; continue; }
      if(ch==='/' && next==='*'){ inBlockComment=true; j++; continue; }
    }
    if(ch==='\\' ){ j++; continue; }
    if(!inSingle && !inBack && ch==='"'){ inDouble=!inDouble; continue; }
    if(!inDouble && !inBack && ch==="'"){ inSingle=!inSingle; continue; }
    if(!inSingle && !inDouble && ch==='`'){ inBack=!inBack; continue; }
    if(inSingle||inDouble||inBack) continue;
    if(ch==='(') paren++;
    else if(ch===')') paren--;
    else if(ch==='{' ) brace++;
    else if(ch==='}') brace--;
    else if(ch==='[') sq++;
    else if(ch===']') sq--;
    if(paren<0 || brace<0 || sq<0){
      console.log('Negative at', i+1, 'line:', line.trim());
      console.log('counts', {paren, brace, sq});
      process.exit(0);
    }
  }
  inLineComment=false;
}
console.log('final counts', {paren, brace, sq});
