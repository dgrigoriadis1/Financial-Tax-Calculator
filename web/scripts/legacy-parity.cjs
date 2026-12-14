// Usage (from web/): node scripts/legacy-parity.cjs ../index.html tests/fixtures/legacy-scenarios.json tests/fixtures/legacy-parity.json
// Runs the ORIGINAL calculate() from the legacy index.html with a stubbed DOM
// and records exact outputs as fixtures for the TypeScript port.
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const lines=html.split('\n');
const prov=lines.slice(1530,2072).join('\n').split('// CURRENT PROVINCE STATE')[0];
const engineStart=lines.findIndex(l=>l.startsWith('function federalTax'));
const calcEnd=lines.findIndex((l,i)=>i>engineStart&&l.includes('// ── DISPLAY RESULTS ──'));
let engine=lines.slice(engineStart,calcEnd).join('\n')+'\n  return {totalTax,fedTax,pTax,fedBalance,provBalance,combinedBalance,taxableIncome,totalIncome,effectiveRate,provRefundable};\n}';
const seFn=lines.slice(lines.findIndex(l=>l.startsWith('function calcSEExpensesTotal')),lines.findIndex(l=>l.startsWith('function updateSEExpenses'))).join('\n');
const factory=new Function('document',prov+'\nlet prov;function getP(){return prov;}\n'+seFn+'\n'+engine+'\nreturn {run(code){prov=PROVINCES[code];return calculate();}};');
const scenarios=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const idMap={seOtherExpenses:'seExpenses',pensionContrib:'pensionContrib'};
const out=scenarios.map(s=>{
  const vals={};
  for(const [k,v] of Object.entries(s.inputs)){ if(k==='provCredits'){for(const[c,x] of Object.entries(v))vals['prov_'+c]=x;} else vals[idMap[k]||k]=v; }
  const doc={getElementById:id=>({value: vals[id]!==undefined?String(vals[id]):''})};
  const r=factory(doc).run(s.inputs.province);
  return {name:s.name,inputs:s.inputs,expected:r};
});
fs.writeFileSync(process.argv[4],JSON.stringify(out,null,2)+'\n');
console.log(out.map(o=>o.name+': tax '+o.expected.totalTax.toFixed(2)).join('\n'));
