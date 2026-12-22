// Read offline JSON, generate only display-reference coefficients and validation statistics.
// Usage: node tools/power-calibration-report.mjs /tmp/power-audit.json
import fs from 'node:fs';
const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
const training=input.rows.filter(r=>r.split==='train'), held=input.rows.filter(r=>r.split==='held');
const stages=JSON.parse(fs.readFileSync(new URL('../config/stages.json',import.meta.url),'utf8')).stages;
const median=xs=>{const a=[...xs].sort((x,y)=>x-y);return a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2};
const group=(rows,key)=>Object.groupBy(rows,key);
const win=r=>r.wins/r.count;
const crosses={};
for(const st of stages){
  const data=training.filter(r=>r.id===st.id);
  const cs=[];
  for(const rows of Object.values(group(data,r=>r.profile))){
    const ordered=rows.sort((a,b)=>a.bondRatio-b.bondRatio);
    // A measured bracket only: neither the always-win floor nor the always-lose ceiling
    // is fabricated as a 50% crossing. First upward bracket, with later dips documented separately.
    for(let i=1;i<ordered.length;i++){
      const a=ordered[i-1],b=ordered[i];
      if(win(a)<.5&&win(b)>=.5){
        cs.push(a.bondRatio+(b.bondRatio-a.bondRatio)*(.5-win(a))/(win(b)-win(a)));break;
      }
    }
  }
  crosses[st.id]=cs;
}
const refs={};
for(const st of stages){
  const rows=training.filter(r=>r.id===st.id);
  const cs=crosses[st.id], chapter=stages.filter(s=>s.chapter===st.chapter&&crosses[s.id].length>=2).flatMap(s=>crosses[s.id]);
  const source=cs.length>=2?'stage':chapter.length>=2?'chapter':'raw';
  const factor=source==='stage'?median(cs):source==='chapter'?median(chapter):1;
  refs[st.id]={factor:Math.round(factor*1000)/1000,source,crossings:cs.length,enemyPower:rows[0].enemyPower,
    enemies:st.enemies,level:st.enemyLevel,growth:st.enemyGrowthLevel??null};
}
const score={old:r=>r.raw,bond:r=>r.bondRatio,calibrated:r=>r.context/Math.round(r.enemyPower*refs[r.id].factor),probe:r=>r.probe/16};
function auc(rows,fn){
  const sorted=[...rows].sort((a,b)=>fn(a)-fn(b));let below=0,good=0,totalW=0,totalL=0;
  for(let i=0;i<sorted.length;){
    let j=i,W=0,L=0;
    while(j<sorted.length&&fn(sorted[j])===fn(sorted[i])){W+=sorted[j].wins;L+=sorted[j].count-sorted[j].wins;j++;}
    good+=W*(below+L/2);below+=L;totalW+=W;totalL+=L;i=j;
  }
  return totalW&&totalL?good/(totalW*totalL):null;
}
const bounds=[0,.75,1,1.25,1.5,1.75,2,Infinity];
function bins(rows,fn){
  return bounds.slice(0,-1).map((lo,i)=>{
    const hi=bounds[i+1],rs=rows.filter(r=>fn(r)>=lo&&fn(r)<hi);
    return {lo,hi:Number.isFinite(hi)?hi:null,cases:rs.length,wins:rs.reduce((n,r)=>n+r.wins,0),trials:rs.reduce((n,r)=>n+r.count,0)};
  });
}
function report(rows,fn){
  let pairs=0,adjacentDrops=0,comparisons=0,reversed=0,tied=0;
  for(const rs of Object.values(group(rows,r=>r.id+':'+r.profile))){
    rs.sort((a,b)=>a.level-b.level);
    for(let i=1;i<rs.length;i++){pairs++; if(win(rs[i-1])-win(rs[i])>.05)adjacentDrops++;}
  }
  for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
    const a=rows[i],b=rows[j],dw=win(a)-win(b);
    if(Math.abs(dw)<.2)continue;
    comparisons++;const ds=fn(a)-fn(b);
    if(ds*dw<0)reversed++;
    else if(ds===0)tied++;
  }
  return {auc:auc(rows,fn),pairs,adjacentDrops,comparisons,reversed,tied,
    highWrong:rows.filter(r=>fn(r)>=1.25&&win(r)<=.25).length,
    lowWrong:rows.filter(r=>fn(r)<.75&&win(r)>=.75).length,bins:bins(rows,fn)};
}
const summary=Object.fromEntries(['old','bond','calibrated','probe'].map(k=>[k,report(held,score[k])]));
const byChapter=Object.fromEntries([...new Set(held.map(r=>r.chapter))].map(ch=>{
  const rows=held.filter(r=>r.chapter===ch);
  return [ch,Object.fromEntries(['old','bond','calibrated','probe'].map(k=>[k,report(rows,score[k])]))];
}));
const probeBands=['hard','contest','dominant'].map((label,i)=>{
  const rows=held.filter(r=>i===0?r.probe<=4:i===1?r.probe>4&&r.probe<12:r.probe>=12);
  return {label,cases:rows.length,wins:rows.reduce((n,r)=>n+r.wins,0),trials:rows.reduce((n,r)=>n+r.count,0),
    falseStrong:rows.filter(r=>label==='dominant'&&win(r)<=.25).length,
    falseHard:rows.filter(r=>label==='hard'&&win(r)>=.75).length};
});
const result={refs,summary,byChapter,probeBands,counts:{training:training.length,held:held.length,arena:input.arenaRows.length},
  arena:{old:report(input.arenaRows,score.old),bond:report(input.arenaRows,score.bond),probe:report(input.arenaRows,score.probe)}};
console.log(JSON.stringify(result,null,2));
