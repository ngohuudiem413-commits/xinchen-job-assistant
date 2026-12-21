const el=id=>document.getElementById(id)
let rows=[],busy=false
async function refresh(){
 const state=await chrome.storage.session.get(null)
 const pages=state.pages||{},numbers=Object.keys(pages)
 rows=[...new Map(Object.values(pages).flat().map(x=>[x.url,x])).values()]
 busy=!!state.busy
 el('message').textContent=state.message||'打开收藏列表后开始。'
 el('summary').textContent='已收集 '+numbers.length+(state.total?' / '+state.total:'')+' 页 · 去重后 '+rows.length+' 个岗位 · '+rows.filter(x=>!x.c||x.c==='?').length+' 个公司名待核对'
 el('pages').textContent=numbers.map(n=>'第 '+n+' 页 '+pages[n].length+' 条').join(' · ')
 el('pages').textContent+=' · 详情已处理 '+rows.filter(x=>x.detail).length+' / '+rows.length
 for(const name of ['auto','append','clear','total','load'])el(name).disabled=busy
 el('details').disabled=busy||!rows.length
 el('stop').disabled=!busy
 el('export').disabled=busy||!rows.length
}
el('load').onchange=async e=>{
 try{
  const data=JSON.parse(await e.target.files[0].text())
  if(data.format!=='xc1')throw Error()
  if(rows.length&&!confirm('替换当前暂存？请先导出需要保留的记录。'))return
  await chrome.runtime.sendMessage({mode:'load',rows:data.rows})
 }catch{el('message').textContent='无法读取，请选择收藏 JSON。'}
 finally{e.target.value=''}
}
for(const mode of ['auto','append','stop','clear','details']){
 el(mode).onclick=async()=>{
  if(mode==='details'&&!confirm('将在当前 BOSS 标签页逐个打开未处理的岗位。是否开始？'))return
  if(rows.length&&['auto','clear'].includes(mode)&&!confirm('将清空本次暂存的岗位，已导出的文件不受影响。继续吗？'))return
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true})
  await chrome.runtime.sendMessage({mode,id:tab.id,total:el('total').valueAsNumber})
 }
}
el('export').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'xc1',rows})],{type:'application/json'}))
 a.download='BOSS收藏-'+Date.now()+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
}
chrome.storage.onChanged.addListener(refresh)
refresh()
