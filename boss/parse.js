// Shared by the extension and the offline importer. Prefer structured values.
function enrich(row){
 const out={...row}
 const text=String(row.j||'').replace(/\r/g,'')
 const lines=text.split(/[\n\t]+/).map(v=>v.trim()).filter(Boolean)
 const full=lines.length===8&&lines[4]==='['&&lines[6]===']'&&/人/.test(lines[2])
 const mini=lines.length===4&&(row.t===lines[0]||row.t===lines[2])&&/^(?:面议|\d+.*(?:K|元))/i.test(lines[3])
 if(full||mini){
  out.t=lines[full?3:2]
  if(!out.c||out.c==='?'||out.c===lines[0])out.c=lines[1]
  if(!out.r||out.r==='?')out.r=lines[0].match(/^(.{1,5}?(?:先生|女士))/)?.[1]||lines[0].replace(/(?:招聘.*|人事.*|人力资源.*|资深招聘.*|高级招聘.*|行政主管|经理|董事|咨询工程师|CM|KAM|HR.*)$/i,'')||lines[0]
  if(full){
   out.l=lines[5]
   const industry=lines[2].replace(/(?:不需要融资|已上市|未上市|未融资|[A-H]轮(?:及以上)?)?\d+(?:-\d+)?人(?:以上)?$/,'')
   if(industry&&(!out.b||out.b==='?'))out.b='行业：'+industry
  }
 }
 const empty=v=>!v||/^(?:[?？]|未知|未识别|暂无|未提供|不限|-)$/i.test(String(v).trim())
 const put=(key,value)=>{if(empty(out[key])&&!empty(value))out[key]=String(value).trim()}
 function label(keys){
  const re=new RegExp('^(?:'+keys+')\\s*[:：]\\s*(.*)$')
  for(const [i,line] of lines.entries()){
   const match=line.match(re)
   if(match)return match[1]||lines[i+1]
  }
 }
 put('c',label('公司名称|公司名|公司|企业名称|品牌名称'))
 put('l',label('工作地点|工作城市|城市|工作地址|地点'))
 put('r',label('招聘者|招聘人|联系人|招聘负责人|HR|BOSS'))
 put('b',label('主营业务|主营|主营产品|业务范围|经营范围|公司主营'))
 const cities='贵阳|重庆|昆明|成都|南宁|长沙|遵义|安顺|毕节|六盘水|铜仁|都匀|凯里|兴义|北京|上海|广州|深圳|杭州|苏州|南京|武汉|西安|天津|郑州|合肥|福州|厦门|珠海|东莞|佛山|无锡|宁波|青岛|济南|大连|沈阳|南昌|太原|石家庄|兰州|海口|贵安新区'
 const city=new RegExp('(?:^|[【\\[（(\\s])(?:贵州省|四川省|云南省|湖南省|广东省)?('+cities+')(?:市)?(?=$|[·•\\s\\]】)）/区-])')
 for(const line of lines){
  if(line!==out.c)put('l',line.match(city)?.[1]||line.match(/^([\u4e00-\u9fff]{2,6})[·•][\u4e00-\u9fff]{2,12}(?:区|县|市|镇)(?:[·•]|$)/)?.[1])
  const recruiter=line.match(/(?:^|\s)([\u4e00-\u9fff]{1,4}(?:先生|女士|经理|总监|老师|主管|小姐|总))(?=$|[\s·•|])/)
  if(recruiter&&line!==out.t)put('r',recruiter[1])
  const role=line.match(/^([\u4e00-\u9fffA-Za-z]{2,12})\s*[·•|]\s*(?:HR|人力|招聘|人事|创始人|CEO|总经理|部门负责人|运营总监)/i)
  if(role)put('r',role[1])
 }
 const size=String(row.size||'')+'\n'+(full?lines[2]:'')
 const range=size.match(/(?:^|[^\d.])(\d{1,7})\s*[-~—–至～]\s*\d{1,7}\s*人(?:规模)?(?=$|[\s·，,。|/）)])/m)
 const lower=size.match(/(?:^|[^\d.])(\d{2,7})\s*人以上/)
 const exact=String(row.size||label('公司规模|公司人数|企业规模|员工人数')||'').match(/^(\d+)\s*人?$/)
 put('num',range?.[1]||lower?.[1]||exact?.[1])
 const salary=String(row.baseSalary||'')+'\n'+text.replace(/(底薪\d+(?:\.\d+)?[kK])-(?=[\u4e00-\u9fff])/g,'$1，')
 const fixed=salary.match(/(?:^|[\s，,；;。|])(?:税前)?(?:月固定底薪|固定月薪|固定底薪|无责底薪|无责任底薪|月固定工资|固定工资|底薪)[ \t:：]*(\d+(?:\.\d+)?)[ \t]*([kK千万元]?)(?:元)?(?:\/月)?(?=[ \t]*(?:$|[\n，,；;。+＋|]))/m)
 if(fixed){
  const amount=Number(fixed[1])*({'万':10000,'千':1000,k:1000,K:1000}[fixed[2]]||1)
  if(Number.isInteger(amount)&&amount>=1000)put('p',amount)
 }
 return out
}

