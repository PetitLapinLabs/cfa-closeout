const sample=(()=>{
  const cutoff='2026-12-30T16:00:00Z', promises=[],refunds=[],warehouse=[]
  ;[14800,7200,3499,9600,5100,20900,8300,4200].forEach((amount,i)=>{
    const caseId='C-'+(1041+i),payment='PAY-'+(830+i), fulfillment='WH-'+(501+i)
    const order={merchant:'Linden',order:'ORD-'+(7214+i)}
    const p={caseId,...order,payment,amount,currency:'USD',route:'CARD',expected:[fulfillment],ticket:i===6?'ERROR':i===2?'OPEN':'CLOSED',promisedAt:'2026-12-30T10:00:00Z'}
    promises.push(p)
    const r={id:'RF-'+(610+i),type:'REFUND',caseId,...order,observedAt:cutoff,payment,method:i===3?'STORE_CREDIT':'CARD',amount,currency:'USD',status:i===1?'PENDING':'SUCCESS'}
    if(i!==4) refunds.push(r)
    if(i===5) refunds.push({...r,amount:1000})
    if(i===7) refunds.push({...r})
    if(i!==4) warehouse.push({fulfillment,...order,observedAt:cutoff,source:'WAREHOUSE',status:i===0?'SHIPPED':i===2?'REQUESTED':'STOPPED',eventAt:'2026-12-30T13:45:00Z'})
  })
  return {cutoff,scope:'WHOLE_ORDER_FULL_REFUND',promises,refunds,warehouse}
})()
if(typeof module!=='undefined') module.exports=sample
