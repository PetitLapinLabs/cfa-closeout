'use strict';
const Closeout = (() => {
  const check = (ok,msg) => { if (!ok) throw Error(msg) }
  const id = x => typeof x==='string' && /^[A-Za-z0-9][A-Za-z0-9._:-]{0,79}$/.test(x)
  const money = x => Number.isSafeInteger(x) && x>0
  const currency = x => typeof x==='string' && /^[A-Z]{3}$/.test(x)
  const one = (...values) => x => values.includes(x)
  const route = one('CARD','STORE_CREDIT','BANK')
  const time = x => typeof x==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x) &&
    Number.isFinite(Date.parse(x)) && new Date(x).toISOString()===x.slice(0,-1)+'.000Z'
  function shape(row,schema,path){
    check(row && typeof row==='object' && !Array.isArray(row),path+' must be an object')
    for(const [k,test] of Object.entries(schema)) check(Object.hasOwn(row,k)&&test(row[k]),path+'.'+k+' missing or invalid')
    check(Object.keys(row).length===Object.keys(schema).length,path+' has unexpected fields')
  }
  function index(rows,key){
    const map=new Map()
    for(const row of rows){
      const k=key(row)
      if(!map.has(k)) map.set(k,[])
      map.get(k).push(row)
    }
    return map
  }
  const order = r => r.merchant+'/'+r.order
  const cmp=(a,b)=>a<b?-1:a>b?1:0
  function analyze(batch){
    shape(batch,{scope:one('WHOLE_ORDER_FULL_REFUND'),cutoff:time,promises:Array.isArray,refunds:Array.isArray,warehouse:Array.isArray},'batch')
    const current=x=>time(x)&&x<=batch.cutoff
    const common={merchant:id,order:id}
    const observed={...common,observedAt:current}
    function unique(name,schema){
      const rows=new Map()
      batch[name].forEach((r,i)=>{
        shape(r,schema,name+'['+i+']')
        const key=JSON.stringify(Object.keys(schema).map(k=>r[k]))
        rows.set(key,r)
      })
      return [...rows.keys()].sort().map(k=>rows.get(k))
    }
    const ps=unique('promises',{caseId:id,...common,payment:id,amount:money,currency,route,
      expected:x=>Array.isArray(x)&&x.length>0&&x.every(id)&&new Set(x).size===x.length,
      ticket:one('CLOSED','OPEN','ERROR'),promisedAt:current})
    check(ps.length,'At least one promise required')
    const rs=unique('refunds',{id,type:one('REFUND'),caseId:id,...observed,payment:id,method:route,amount:money,currency,status:one('SUCCESS','PENDING','FAILED','UNKNOWN')})
    const ws=unique('warehouse',{fulfillment:id,...observed,source:id,status:one('STOPPED','REQUESTED','SHIPPED','IN_TRANSIT','DELIVERED','UNKNOWN'),eventAt:current})
    const cases=index(ps,p=>p.caseId),orders=index(ps,order),payments=index(ps,p=>p.payment)
    for(const [key,group] of cases) check(group.length===1,'Conflicting promise '+key)
    const owners=index(ps.flatMap(p=>p.expected.map(f=>({f,p}))),x=>x.f)
    const tx=index(rs,r=>r.id), scans=index(ws,w=>w.fulfillment)
    const records=new Map(ps.map(p=>[p,{p,refunds:[],warehouse:[],issues:[],rank:2}]))
    function flag(p,lane,reason,action,urgent=false){
      const c=records.get(p)
      c.rank=Math.min(c.rank,urgent?0:1)
      c.issues.push({lane,reason,action})
    }
    for(const p of ps){
      if(orders.get(order(p)).length>1||payments.get(p.payment).length>1)
        flag(p,'Money','Shared order or payment','Finance · Separate competing claims before allocation.')
      for(const f of [...p.expected].sort()){
        if(owners.get(f).length>1) flag(p,'Dispatch',f+' claimed twice','Operations · Confirm exclusive fulfillment ownership.')
        if(!scans.has(f)) flag(p,'Dispatch',f+' missing','Warehouse · Obtain a current stop confirmation.')
      }
    }
    let links=0
    function limit(n){
      links+=n
      check(links<=50000,'Too many competing evidence links. Split or reconcile snapshot.')
    }
    for(const r of rs){
      limit(1+(orders.get(order(r))?.length||0)+(payments.get(r.payment)?.length||0))
      const linked=new Set([cases.get(r.caseId)?.[0],...(orders.get(order(r))||[]),...(payments.get(r.payment)||[])])
      linked.delete(undefined)
      check(linked.size,'Unlinked refund '+r.id)
      for(const p of linked){
        records.get(p).refunds.push(r)
        const issue=(why,what)=>flag(p,'Money',r.id+' · '+why,'Finance · '+what)
        if(tx.get(r.id).length!==1) issue('Conflicting transaction','Reconcile provider records by ID.')
        if(r.caseId!==p.caseId||order(r)!==order(p)||r.payment!==p.payment) issue('Binding conflict','Verify case, order and payment references.')
        if(r.observedAt!==batch.cutoff) issue('Stale snapshot','Refresh processor evidence.')
        if(r.method!==p.route||r.currency!==p.currency) issue('Route or currency differs','Verify the agreed destination and currency.')
        if(r.status!=='SUCCESS') issue('Refund '+r.status,'Check final status with the processor before any retry.')
      }
    }
    for(const w of ws){
      limit((orders.get(order(w))?.length||0)+(owners.get(w.fulfillment)?.length||0))
      check(w.eventAt<=w.observedAt,'Future event for '+w.fulfillment)
      const linked=new Set([...(orders.get(order(w))||[]),...(owners.get(w.fulfillment)||[]).map(o=>o.p)])
      check(linked.size,'Unlinked fulfillment '+w.fulfillment)
      for(const p of linked){
        records.get(p).warehouse.push(w)
        const issue=(why,what,urgent)=>flag(p,'Dispatch',w.fulfillment+' · '+why,what,urgent)
        if(['SHIPPED','IN_TRANSIT','DELIVERED'].includes(w.status))
          issue('Goods moved','Logistics · Check carrier interception or recovery now. Alert support.',true)
        else if(w.status!=='STOPPED') issue('Stop unconfirmed','Warehouse · Verify pick and pack halt.')
        if(scans.get(w.fulfillment).length!==1) issue('Conflicting observations','Warehouse · Reconcile all scans.')
        if(order(w)!==order(p)||!owners.get(w.fulfillment)?.some(o=>o.p===p)) issue('Manifest conflict','Operations · Verify order and dispatch ownership.')
        if(w.source!=='WAREHOUSE'||w.observedAt!==batch.cutoff) issue('Stale or unofficial evidence','Warehouse · Obtain a current warehouse snapshot.')
      }
    }
    const rows=[...records.values()]
    for(const c of rows){
      const {p,refunds}=c
      if(!refunds.length) flag(p,'Money','No refund evidence','Finance · Locate the provider refund by payment reference.')
      else if(!c.issues.some(i=>i.lane==='Money')){
        const sum=refunds.reduce((s,r)=>s+BigInt(r.amount),0n)
        if(sum!==BigInt(p.amount)) flag(p,'Money',sum>p.amount?'Over target':'Under target','Finance · Reconcile '+sum+' against '+p.amount+' minor units.')
      }
      c.status=['Urgent','Review','Matched'][c.rank]
    }
    return rows.sort((a,b)=>a.rank-b.rank||cmp(a.p.caseId,b.p.caseId))
  }
  function report(batch,rows,filter){
    return {cutoff:batch.cutoff,scope:batch.scope,filter,exceptions:rows.filter(c=>c.rank<2)}
  }
  return {analyze,report}
})()
if(typeof module!=='undefined') module.exports=Closeout
