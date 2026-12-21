importScripts('snapshot.js','parse.js','detail.js')
const cache=chrome.storage.session
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
let running=false,stop=false
function pageURL(href){
 const url=new URL(href)
 if(!/^https:\/\/(www\.)?zhipin\.com$/.test(url.origin))throw Error('请在 BOSS 收藏列表打开扩展。')
 return url
}
function signature(rows){return rows.map(x=>x.url).sort().join('|')}
async function collectPage(id,url,previous){
 let last='',stable=0
 for(let tries=0;tries<22;tries++){
  await delay(750)
  if(stop)throw Error('已停止，已收集的岗位保留。')
  const tab=await chrome.tabs.get(id)
  if(tab.status!=='complete')continue
  if(tab.url!==url.href)throw Error('页面地址改变，请检查登录状态或手动追加当前页。')
  const [frame]=await chrome.scripting.executeScript({target:{tabId:id},func:snapshot})
  const rows=frame?.result||[],key=signature(rows)
  if(!key||previous.has(key)){stable=0;continue}
  stable=last===key?stable+1:0
  last=key
  if(stable>=2)return rows.map(enrich)
 }
 throw Error('页面未加载出新岗位或与前页重复，请手动检查后追加。')
}
function jobPath(link){
 const url=pageURL(link)
 if(!/^\/job_detail\/[\w-]+\.html$/.test(url.pathname))throw Error('岗位链接不正确，请检查快照。')
 return url.pathname
}
async function details(id,url){
 const pages=(await cache.get('pages')).pages||{}
 const groups=new Map()
 for(const row of Object.values(pages).flat()){
  const path=jobPath(row.url)
  if(!groups.has(path))groups.set(path,[])
  groups.get(path).push(row)
 }
 let current=url.pathname,done=0
 for(const [path,group] of groups){
  done++
  if(group.every(row=>row.detail))continue
  if(stop)throw Error('已停止，可继续补全。')
  if(pageURL((await chrome.tabs.get(id)).url).pathname!==current)throw Error('页面已改变，请确认后继续。')
  await cache.set({message:'读取详情 '+done+' / '+groups.size+'，请保持此标签页打开。'})
  if(stop)throw Error('已停止，可继续补全。')
  if(current!==path)await chrome.tabs.update(id,{url:url.origin+path})
  current=path
  let detail
  for(let n=0;n<16;n++){
   await delay(1000)
   if(stop)throw Error('已停止，可继续补全。')
   const tab=await chrome.tabs.get(id)
   if(tab.status!=='complete')continue
   if(pageURL(tab.url).pathname!==path)throw Error('页面发生跳转，请核实登录或验证后继续。')
   const [frame]=await chrome.scripting.executeScript({target:{tabId:id},func:readDetail})
   detail=frame?.result
   if(detail?.paused)throw Error('遇到登录或安全验证，已暂停。请本人处理后再继续。')
   if(detail)break
  }
  if(!detail)throw Error('未识别职位描述，已暂停。可导出已完成部分，或检查当前岗位页。')
  for(const row of group){
   if(detail.closed){row.detail='已下线';continue}
   const extra=enrich(detail)
   for(const field of ['t','c','l','r','num','p','b']){
    if(extra[field]&&extra[field]!=='?'&&(!row[field]||row[field]==='?'||field==='b'||field==='c'&&/\.\.\.|…/.test(row.c)))row[field]=extra[field]
   }
   row.j+='\n职位详情\n'+detail.j
   row.detail='已读取'
  }
  await cache.set({pages})
  await chrome.action.setBadgeText({text:String(done)})
  await delay(2500)
 }
 await cache.set({message:'详情读取完成，请合并导出。未披露的待遇仍需核实。'})
}
async function run({id,total,mode,rows}){
 if(mode==='load'){
  if(!Array.isArray(rows)||!rows.length||rows.some(x=>!jobPath(x.url)||typeof x.j!=='string'))throw Error('请使用收藏快照。')
  await cache.set({pages:{1:rows.map(enrich)},message:'文件已载入。请在 BOSS 标签页点击补全详情。',total:1})
  return
 }
 const url=pageURL((await chrome.tabs.get(id)).url)
 if(mode==='details')return details(id,url)
 const auto=mode==='auto'
 if(auto&&(url.pathname!=='/web/geek/recommend'||url.searchParams.get('tab')!=='4'||url.searchParams.get('sub')!=='1'))
  throw Error('未识别此收藏分页地址，请使用「追加当前页」。')
 if(!Number.isInteger(total)||total<1||total>50)throw Error('请填写 1 至 50 的页数。')
 const pages=auto?{}:(await cache.get('pages')).pages||{}
 const seen=new Set()
 let current=url.href
 for(let n=1;n<=(auto?total:1);n++){
  if(stop)throw Error('已停止，已收集的岗位保留。')
  if(auto)url.searchParams.set('page',String(n))
  const page=auto?n:Number(url.searchParams.get('page'))||1
  await cache.set({message:'正在读取第 '+page+' 页…',pages,total:auto?total:0})
  if(auto&&current!==url.href){
   const tab=await chrome.tabs.get(id)
   if(stop||tab.url!==current)throw Error('已暂停，页面发生变化。')
   await chrome.tabs.update(id,{url:url.href})
   current=url.href
  }
  const rows=await collectPage(id,url,seen)
  seen.add(signature(rows))
  pages[page]=rows
  await cache.set({pages})
  await chrome.action.setBadgeText({text:String(Object.keys(pages).length)})
 }
 await cache.set({message:'收集完成，请核对页数后导出。'})
}
chrome.runtime.onMessage.addListener((msg,sender,respond)=>{
 if(msg.mode==='stop'){stop=true;respond(true);return}
 if(running){respond(false);return}
 running=true;stop=false
 const task=msg.mode==='clear'?cache.clear().then(()=>chrome.action.setBadgeText({text:''})):cache.set({busy:true}).then(()=>run(msg))
 task.catch(e=>cache.set({message:e.message})).finally(async()=>{
  running=false
  await cache.set({busy:false})
 })
 respond(true)
})
chrome.runtime.onStartup.addListener(()=>chrome.action.setBadgeText({text:''}))

