// Injected into the current visible tab only. Never interacts with page controls.
function readDetail(){
 const text=document.body?.innerText||''
 if(/安全验证|请完成验证|访问过于频繁|异常访问|请先登录|滑动验证/.test(text.slice(0,700)))return {paused:true}
 if(/职位已关闭|职位已下线|该职位已停止招聘|职位不存在/.test(text.slice(0,500)))return {closed:true}
 const read=selectors=>{
  for(const selector of selectors.split(',')){
   const value=document.querySelector(selector)?.innerText?.trim()
   if(value)return value
  }
  return ''
 }
 const description=read('.job-sec-text,.job-detail-section .job-detail-text,.job-detail .text,.job-description,[itemprop="description"]')
 if(!description)return null
 const info=read('.sider-company,.company-info-box,.company-profile')
 const size=read('.sider-company .company-scale,.company-size,.company-scale')||info.split('\n').find(s=>/\d+\s*(?:[-至]\s*\d+人|人以上)/.test(s))
 const business=read('.company-business,.main-business,.business-scope')||read('.company-desc,.company-intro,.company-profile .text').match(/(?:主营业务|公司主营|主要从事|专注于)[^。\n]{2,140}/)?.[0]
 const recruiter=read('.job-boss-info h2,.boss-info-attr .name,.job-boss-info .boss-name').split(/[\s·]/)[0]
 return {
  t:read('.job-banner h1,.job-primary h1,h1').split('\n')[0],
  c:read('.sider-company .company-info a,.sider-company h2 a,.company-info .company-name,.job-company a').split('\n')[0],
  l:read('.job-banner .text-city,.job-primary .text-city,.job-banner .job-location,.job-address'),
  r:recruiter,size,b:business,
  j:[description,read('.job-banner .job-tags,.job-tags,.job-benefit')].filter(Boolean).join('\n').slice(0,16000)
 }
}
