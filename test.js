'use strict';
const {analyze,report}=require('./dist/engine.js')
const sample=require('./dist/sample.js')
let count=0
function expect(ok,label){ if(!ok) throw Error(label); count++ }
const base=analyze(sample)
expect(base.map(c=>c.rank).join()==='0,1,1,1,1,1,2,2','sample')
expect(base[6].p.ticket==='ERROR','ticket independent')
expect(report(sample,base.slice(5),'subset').exceptions.length===1,'export')
function run(change){
  const b=JSON.parse(JSON.stringify(sample))
  change(b.promises[7],b.refunds[7],b.warehouse[6],b)
  const a=analyze(b)
  for(const k of ['promises','refunds','warehouse']) b[k].reverse()
  expect(JSON.stringify(a)===JSON.stringify(analyze(b)),'permutation')
  return a.find(c=>c.p.caseId==='C-1048')
}
for(const f of [
 (p,r,w)=>w.status='UNKNOWN',(p,r,w)=>w.source='TICKET',
 (p,r,w)=>w.observedAt='2026-12-30T15:00:00Z',
 (p,r,w)=>w.order='OTHER',(p,r,w,b)=>b.warehouse.push({...w,status:'SHIPPED'}),
 (p,r,w,b)=>b.warehouse.push({...w,fulfillment:'EXTRA'}),
 p=>p.expected.push('ABSENT'),p=>p.expected.push('WH-501'),
 (p,r,w,b)=>b.refunds.push({...r,id:'MORE'}),
 (p,r,w,b)=>b.refunds.push({...r,id:'RF-610'}),
 (p,r,w,b)=>b.refunds.push({...r,id:'ALT',payment:'PAY-830'}),
 (p,r,w,b)=>b.refunds.push({...r,id:'ALT',status:'FAILED'}),
 p=>p.amount++,p=>p.currency='EUR',p=>p.route='BANK',
 p=>p.payment='PAY-830',p=>p.order='ORD-7214'
]) expect(run(f).rank<2,String(f))
expect(run((p,r,w,b)=>{b.warehouse.push({...w}); b.refunds.push({...r,id:'SPLIT',amount:100});p.amount+=100}).rank===2,'split and repeats')
for(const f of [p=>p.amount=1.2,p=>p.amount=2**53,p=>p.expected=[],(p,r)=>r.type='SALE',(p,r,w)=>w.eventAt='2027-01-01T00:00:00Z',(p,r,w,b)=>b.cutoff='yesterday']){
  let failed=false
  try{run(f)}catch(e){failed=/invalid/.test(e.message)}
  expect(failed,String(f))
}
// Exercise the actual page script without a browser dependency.
const html=require('node:fs').readFileSync('dist/index.html','utf8')
function element(){
  return {children:[],append(n){this.children.push(n)},replaceChildren(){this.children=[]},
    setAttribute(k,v){this[k]=v},focus(){}}
}
const nodes=new Map()
const document={createElement:element,querySelector(s){
  if(!nodes.has(s))nodes.set(s,element())
  return nodes.get(s)
}}
const page=html.split('<script>')[1].split('</script>')[0]
const ui=Function('document','Closeout','sample','innerWidth',page+'\nreturn {$,openBatch,get:()=>Closeout.report(batch,view,filter)}')(document,require('./dist/engine.js'),sample,1200)
expect(ui.$('#queue').children.length===8,'initial queue')
expect(ui.$('article').children[0].children[0].textContent.includes('1041'),'urgent selected')
ui.$('#filters').children[4].onclick()
expect(ui.get().exceptions.length===5,'closed gaps')
ui.$('#filters').children[3].onclick()
expect(ui.$('#export').disabled,'matched export disabled')
ui.openBatch(JSON.parse(JSON.stringify(sample)))
expect(ui.$('#mode').textContent==='Imported snapshot','import mode')
console.log(count+' checks passed')
