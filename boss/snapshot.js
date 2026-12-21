function snapshot(){
 if(!/^(www\.)?zhipin\.com$/.test(location.hostname)||location.protocol!=='https:')throw Error('请打开 BOSS 网页')
 const rows=new Map()
 for(const link of document.querySelectorAll('a[href*="/job_detail/"]')){
  const url=new URL(link.href)
  if(url.origin!==location.origin||!/^\/job_detail\/[\w-]+\.html$/.test(url.pathname))continue
  let card=link.closest('li,.job-card-wrapper,.job-card-box,.job-item,.job-card,.job-list-item,.job-card-wrap,.job-card-container,.job-collect-item,.collect-item')||link
  const companySelector='.company-name,.company-info .name,.company-title,.brand-name,.company-text,.company-info h3,.company-info h4,.companyName,.brandName,[class*="company-name"],[class*="brand-name"],[data-company-name],a[href*="/gongsi/"],a[href*="/gongsir/"],a[href*="/company/"]'
  // A job link may wrap only the title. Stop before crossing into another job.
  for(let parent=card.parentElement,depth=0;parent&&depth<4&&!card.querySelector(companySelector);depth++,parent=parent.parentElement){
   if(parent.matches('body,main,ul,ol')||[...parent.querySelectorAll('a[href*="/job_detail/"]')].some(a=>a.pathname!==url.pathname))break
   if(parent.querySelector(companySelector)){card=parent;break}
  }
  if(!card.innerText.trim()||card.querySelectorAll('a[href*="/job_detail/"]').length>3)continue
  const read=s=>card.querySelector(s)?.innerText.trim()||'?'
  const t=read('.job-name,.job-title-text,.job-title,.job-info .name')
  const names=[...card.querySelectorAll(companySelector)].flatMap(el=>[
   el.dataset.companyName,el.getAttribute('title'),el.querySelector('img')?.alt,el.innerText?.split('\n')[0]
  ]).map(v=>v?.trim()).filter(v=>v&&v!==t&&v.length<=60&&!/^(?:公司|查看公司|公司详情|公司主页|公司介绍|公司信息|logo|\?)$|\d+人|立即沟通|取消收藏/i.test(v))
  const c=names[0]||'?'
  const l=read('.job-area,.job-location,.job-address,.area,.location,.job-city,.city-name,.job-area-wrapper,[class*="job-area"],[class*="job-location"]')
  const r=read('.boss-name,.recruiter-name,.boss-info .name,.boss-info .nick-name,.boss-nickname,.bossName,.hr-name,.boss-title,[class*="boss-name"]')!=='?'?read('.boss-name,.recruiter-name,.boss-info .name,.boss-info .nick-name,.boss-nickname,.bossName,.hr-name,.boss-title,[class*="boss-name"]'):read('.info-public,.boss-info,.recruiter-info').split(/[·•|\n]/)[0].trim()
  const size=read('.company-size,.company-scale,.brand-scale,.company-people,.company-info .scale')
  const b=read('.main-business,.company-business,.business-scope,.brand-business')
  if(c!=='?'||!rows.has(url.pathname))rows.set(url.pathname,{url:url.origin+url.pathname,t:t==='?'?link.innerText.split('\n')[0]:t,c,l,r,size,b,j:card.innerText})
 }
 return [...rows.values()]
}

