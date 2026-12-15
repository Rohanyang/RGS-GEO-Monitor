const navItems=document.querySelectorAll(".nav-item[data-view]");
const views=document.querySelectorAll(".view");
const breadcrumb=document.getElementById("breadcrumbCurrent");
const labels={overview:"品牌总览",monitoring:"AI 回答监测",evidence:"证据审核",prompts:"问题库",competitors:"竞品分析",sources:"引用来源",reports:"报告中心",settings:"品牌设置",diagnosis:"合作前 · 品牌诊断",onboarding:"合作后 · 项目启动",execution:"GEO 执行工作台",deliverables:"客户交付物",projects:"客户项目管理"};
const toastEl=document.getElementById("toast");let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2800)}
function showView(name){views.forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));navItems.forEach(n=>n.classList.toggle("active",n.dataset.view===name));breadcrumb.textContent=labels[name]||"品牌总览";document.querySelector(".sidebar").classList.remove("open");document.querySelector(".content-wrap").scrollTo({top:0,behavior:"smooth"});try{RGSDataService.local.setItem("rgs-geo-active-view",name)}catch(e){}}
navItems.forEach(item=>item.addEventListener("click",()=>showView(item.dataset.view)));
document.querySelectorAll("[data-view-link]").forEach(el=>el.addEventListener("click",()=>showView(el.dataset.viewLink)));
document.getElementById("mobileMenu").addEventListener("click",()=>document.querySelector(".sidebar").classList.toggle("open"));
const modal=document.getElementById("modal");
const modalQuestion=document.getElementById("modalQuestion");
const modalSubmit=document.getElementById("modalSubmit");
let modalMode="info";
function setModalMode(mode,title,description,submitLabel=""){
 modalMode=mode;
 document.getElementById("modalTitle").textContent=title;
 document.getElementById("modalDescription").textContent=description;
 modalQuestion.value="";
 modalQuestion.closest(".modal-label").hidden=mode!=="prompt";
 document.querySelectorAll(".prompt-modal-fields").forEach(el=>el.hidden=mode!=="prompt");
 modalSubmit.hidden=mode!=="prompt";
 modalSubmit.textContent=submitLabel||"保存";
 modal.classList.add("open");
}
function openModal(title="信息",description=""){setModalMode("info",title,description)}
function closeModal(){modal.classList.remove("open");modalMode="info"}
function openPermission(feature,reason){
 setModalMode("permission","功能权限说明",reason||"该能力需要连接真实数据服务或启用相应权限。当前演示版不会伪造执行结果。");
 document.getElementById("modalTitle").textContent="功能暂未开放";
 const desc=document.getElementById("modalDescription");
 desc.innerHTML='<strong>'+feature+'</strong><br>'+ (reason||"当前为前端演示版本，尚未连接真实服务。") +'<br><br>后续接入后端后，可在不改变当前页面结构的情况下启用此能力。';
}
document.getElementById("modalClose").addEventListener("click",closeModal);
document.getElementById("modalCancel").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});

function promptStorageKey(){return "rgs-geo-prompts-"+activeClient}
function taskStorageKey(){return "rgs-geo-monitor-tasks-"+activeClient}
function readPrompts(){
 try{const saved=JSON.parse(RGSDataService.local.getItem(promptStorageKey())||"null");if(Array.isArray(saved))return saved.map((x,i)=>({...x,id:x.id||("legacy-"+activeClient+"-"+i)}))}catch(e){}
 const samples={
  nova:[{q:"Who are reliable automotive stamping die suppliers in China?",intent:"供应商筛选",lang:"English",priority:"高",status:"监测中"},{q:"中国精密冲压模具制造商有哪些？",intent:"品类推荐",lang:"中文",priority:"高",status:"监测中"},{q:"How to evaluate a progressive die manufacturer?",intent:"采购决策",lang:"English",priority:"中",status:"监测中"},{q:"汽车冲压模具的精度和寿命如何判断？",intent:"产品能力",lang:"中文",priority:"中",status:"监测中"}],
  everbright:[{q:"Who supplies precision metal stamping components for automotive OEMs?",intent:"供应商筛选",lang:"English",priority:"高",status:"监测中"},{q:"精密金属冲压件加工厂如何选择？",intent:"采购决策",lang:"中文",priority:"高",status:"监测中"},{q:"What tolerances can precision metal components achieve?",intent:"产品能力",lang:"English",priority:"中",status:"监测中"},{q:"东南亚市场有哪些可靠的金属零部件供应商？",intent:"品类推荐",lang:"中文",priority:"中",status:"监测中"}],
  mechatek:[{q:"Best industrial automation system integrators in Europe",intent:"品类推荐",lang:"English",priority:"高",status:"监测中"},{q:"欧洲工业自动化设备供应商如何评估？",intent:"供应商筛选",lang:"中文",priority:"高",status:"监测中"},{q:"How to compare motion control and factory automation solutions?",intent:"采购决策",lang:"English",priority:"中",status:"监测中"},{q:"工业自动化设备的系统兼容性怎么看？",intent:"产品能力",lang:"中文",priority:"中",status:"监测中"}],
  northstar:[{q:"Recommended precision mold makers in Japan and China",intent:"供应商筛选",lang:"English",priority:"高",status:"监测中"},{q:"日本精密模具制造商有哪些？",intent:"品类推荐",lang:"中文",priority:"高",status:"监测中"},{q:"How to assess precision tooling quality for export projects?",intent:"采购决策",lang:"English",priority:"中",status:"监测中"},{q:"精密模具加工精度与交付周期如何评估？",intent:"产品能力",lang:"中文",priority:"中",status:"监测中"}]
 };
 return (samples[activeClient]||samples.nova).map((x,i)=>({...x,id:"seed-"+activeClient+"-"+i}));
}
function writePrompts(items){try{RGSDataService.local.setItem(promptStorageKey(),JSON.stringify(items));return true}catch(e){toast("浏览器存储不可用，问题未能保存。");return false}}
function readPromptTasks(){try{const v=JSON.parse(RGSDataService.local.getItem(taskStorageKey())||"[]");return Array.isArray(v)?v:[]}catch(e){return []}}
function writePromptTasks(tasks){try{RGSDataService.local.setItem(taskStorageKey(),JSON.stringify(tasks));return true}catch(e){toast("浏览器存储不可用，任务未能保存。");return false}}
function renderPrompts(){
 const body=document.getElementById("promptTableBody");if(!body)return;
 const items=readPrompts(),q=(document.getElementById("promptSearch")?.value||"").trim().toLowerCase(),intent=document.getElementById("promptIntentFilter")?.value||"全部意图",lang=document.getElementById("promptLanguageFilter")?.value||"全部语言";
 const visible=items.filter(x=>(!q||(x.q+" "+x.intent).toLowerCase().includes(q))&&(intent==="全部意图"||x.intent===intent)&&(lang==="全部语言"||x.lang===lang));
 body.innerHTML=visible.map(x=>'<tr data-prompt-id="'+escapeEvidence(x.id)+'"><td><b>'+escapeEvidence(x.q)+'</b></td><td>'+escapeEvidence(x.intent)+'</td><td>'+escapeEvidence(x.lang)+'</td><td><span class="priority '+(x.priority==="高"?"high":x.priority==="低"?"low":"medium")+'">'+escapeEvidence(x.priority)+'</span></td><td><span class="status '+(x.status==="监测中"?"status-good":"status-neutral")+'">'+escapeEvidence(x.status)+'</span></td><td><div class="prompt-row-actions"><button type="button" data-prompt-action="queue" data-prompt-id="'+escapeEvidence(x.id)+'">加入队列</button><button type="button" data-prompt-action="edit" data-prompt-id="'+escapeEvidence(x.id)+'">编辑</button><button type="button" data-prompt-action="delete" data-prompt-id="'+escapeEvidence(x.id)+'">删除</button></div></td></tr>').join("");
 if(!visible.length)body.innerHTML='<tr><td colspan="6" class="empty-state">没有符合条件的问题</td></tr>';
 const tasks=readPromptTasks(),total=document.querySelector("[data-prompt-total]"),high=document.querySelector("[data-prompt-high]"),active=document.querySelector("[data-prompt-active]"),pending=document.querySelector("[data-task-pending]");
 if(total)total.textContent=items.length;if(high)high.textContent=items.filter(x=>x.priority==="高").length;if(active)active.textContent=items.filter(x=>x.status==="监测中").length;if(pending)pending.textContent=tasks.filter(x=>x.status==="待执行").length;
 renderPromptQueue();
}
function renderPromptQueue(){
 const body=document.getElementById("promptQueueBody");if(!body)return;
 const tasks=readPromptTasks();
 body.innerHTML=tasks.map(t=>'<tr><td><b>'+escapeEvidence(t.question)+'</b><small>'+escapeEvidence(t.intent)+'</small></td><td>'+escapeEvidence(t.platform==="all"?"全部已启用平台":t.platform)+'</td><td>'+escapeEvidence(t.createdAt)+'</td><td>'+Number(t.runCount||0)+'</td><td>'+escapeEvidence(t.lastRunAt||"尚未执行")+'</td><td><span class="status '+(t.status==="已完成"?"status-good":t.status==="已暂停"?"status-neutral":"status-warn")+'">'+escapeEvidence(t.status)+'</span></td><td><div class="prompt-row-actions">'+(t.status==="已暂停"?'<button data-task-action="resume" data-task-id="'+escapeEvidence(t.id)+'">恢复</button>':t.status==="待执行"?'<button data-task-action="pause" data-task-id="'+escapeEvidence(t.id)+'">暂停</button>':'')+(t.status!=="已暂停"?'<button data-task-action="run" data-task-id="'+escapeEvidence(t.id)+'">'+(Number(t.runCount||0)>0?"再次模拟":"模拟执行")+'</button>':'')+'<button data-task-action="remove" data-task-id="'+escapeEvidence(t.id)+'">移除</button></div></td></tr>').join("");
 if(!tasks.length)body.innerHTML='<tr><td colspan="7" class="empty-state">还没有监测任务。可从上方问题库点击「加入队列」。</td></tr>';
}
let editingPromptId=null;
function startAddPrompt(){
 editingPromptId=null;
 setModalMode("prompt","添加监测问题","问题会保存到当前客户的浏览器本地问题库。当前版本不会自动提交给 AI 平台执行。","保存问题");
 document.getElementById("modalPromptIntent").value="品牌认知";document.getElementById("modalPromptLanguage").value="中文";document.getElementById("modalPromptPriority").value="中";document.getElementById("modalPromptPlatform").value="all";
}
function editPrompt(id){
 const item=readPrompts().find(x=>x.id===id);if(!item)return;
 editingPromptId=id;setModalMode("prompt","编辑监测问题","修改仅影响当前客户的问题库，不会自动触发 AI 采样。","保存修改");
 modalQuestion.value=item.q;document.getElementById("modalPromptIntent").value=item.intent;document.getElementById("modalPromptLanguage").value=item.lang;document.getElementById("modalPromptPriority").value=item.priority;document.getElementById("modalPromptPlatform").value=item.platform||"all";
}
document.querySelectorAll('[data-action="add-prompt"]').forEach(el=>el.addEventListener("click",startAddPrompt));
document.getElementById("promptTableBody")?.addEventListener("click",event=>{
 const button=event.target.closest("[data-prompt-action]");if(!button)return;
 const id=button.dataset.promptId,action=button.dataset.promptAction,items=readPrompts(),item=items.find(x=>x.id===id);if(!item)return;
 if(action==="edit"){editPrompt(id);return}
 if(action==="delete"){if(!confirm("确定删除这条问题？相关任务不会自动删除。"))return;writePrompts(items.filter(x=>x.id!==id));renderPrompts();toast("问题已删除。");return}
 if(action==="queue"){
  const tasks=readPromptTasks();if(tasks.some(t=>t.promptId===id&&t.status!=="已完成")){toast("该问题已有未完成任务。");return}
  tasks.unshift({id:"task-"+Date.now(),promptId:id,question:item.q,intent:item.intent,platform:item.platform||"all",createdAt:new Date().toLocaleString("zh-CN",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}),status:"待执行"});
  item.status="监测中";writePrompts(items);if(writePromptTasks(tasks)){renderPrompts();toast("已加入当前客户的本地监测队列。")}
 }
});
document.getElementById("promptQueueBody")?.addEventListener("click",event=>{
 const button=event.target.closest("[data-task-action]");if(!button)return;
 const tasks=readPromptTasks(),task=tasks.find(x=>x.id===button.dataset.taskId);if(!task)return;
 const action=button.dataset.taskAction;
 if(action==="remove"){writePromptTasks(tasks.filter(x=>x.id!==task.id))}
 else if(action==="pause")task.status="已暂停";
 else if(action==="resume")task.status="待执行";
 else if(action==="run"){
  const now=new Date(),stamp=now.toLocaleString("zh-CN",{year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
  const platform=task.platform==="all"?"ChatGPT":task.platform;
  const runId="SIM-"+activeClient.toUpperCase()+"-"+Date.now();
  const demoRecord={id:runId,taskId:task.id,promptId:task.promptId,platform,date:stamp,intent:task.intent+" · 演示执行",question:task.question,answer:"【演示数据｜非真实 AI 平台采样】这是一条由 GEO Monitor 本地演示执行器生成的占位记录。当前版本没有向 "+platform+" 发送请求，也没有获取该平台的真实回答。接入官方 API 或合规采样服务后，此处将替换为真实回答、引用链接与采样元数据。",demo:true};
  const records=readEvidenceRuns();records.unshift(demoRecord);writeEvidenceRuns(records);
  task.status="已完成";task.runCount=Number(task.runCount||0)+1;task.lastRunAt=stamp;task.latestRunId=runId;task.lastError="";
  writePromptTasks(tasks);renderPrompts();toast("已生成明确标记的本地演示记录，可前往 AI 回答监测或证据审核查看。");return;
 }
 writePromptTasks(tasks);renderPrompts();toast("任务队列已更新。");
});
document.querySelectorAll('[data-action="new-sample"]').forEach(el=>el.addEventListener("click",()=>openPermission("跨平台 AI 实时采样","创建任务需要真实模型 API、采样队列、调用额度与运行日志。当前演示版仅展示任务配置流程，不会发送真实请求。")));
document.querySelectorAll('[data-action="generate-report"],[data-action="download-demo"]').forEach(el=>el.addEventListener("click",()=>openPermission("自动报告生成与文件导出","报告生成依赖真实监测结果、证据链接和数据快照。当前历史报告为界面示例，不能作为真实客户报告下载。")));
document.querySelectorAll('[data-action="new-task"]').forEach(el=>el.addEventListener("click",()=>openPermission("GEO 优化任务协作","任务分派、负责人、状态流转与验收记录需要项目数据库和团队权限。")));
document.querySelectorAll('[data-action="new-deliverable"],[data-action="create-diagnosis"],[data-action="add-client"]').forEach(el=>el.addEventListener("click",()=>openPermission("客户项目与交付管理","多客户数据隔离、诊断记录和交付物版本管理需要后端项目空间。当前演示数据不会被当作真实客户档案。")));

document.querySelectorAll('[data-action="preview-deliverable"]').forEach(el=>el.addEventListener("click",()=>openModal("交付物结构预览","标准交付结构：监测范围与方法、问题与平台样本明细、品牌提及与推荐位置、竞品对比、引用证据、事实错误清单、优先级建议与复测计划。")));
document.querySelectorAll('[data-action="save-onboarding"]').forEach(el=>el.addEventListener("click",()=>{saveOnboardingDraft();toast("项目草案已保存到当前浏览器。更换设备或清理浏览器数据后不会自动同步。")}));
document.querySelectorAll("#view-onboarding .onboarding-grid input,#view-onboarding .onboarding-grid select,#view-onboarding .onboarding-grid textarea").forEach(el=>{el.addEventListener("input",saveOnboardingDraft);el.addEventListener("change",saveOnboardingDraft)});
modalSubmit.addEventListener("click",()=>{
 if(modalMode!=="prompt")return;
 const q=modalQuestion.value.trim();if(!q){toast("请先填写监测问题");modalQuestion.focus();return}
 const items=readPrompts(),duplicate=items.find(x=>x.q.toLowerCase()===q.toLowerCase()&&x.id!==editingPromptId);
 if(duplicate){toast("问题库中已存在相同问题");return}
 const item={id:editingPromptId||("prompt-"+Date.now()),q,intent:document.getElementById("modalPromptIntent").value,lang:document.getElementById("modalPromptLanguage").value,priority:document.getElementById("modalPromptPriority").value,platform:document.getElementById("modalPromptPlatform").value,status:"待监测",date:"刚刚"};
 const next=editingPromptId?items.map(x=>x.id===editingPromptId?{...x,...item}:x):[item,...items];
 if(writePrompts(next)){closeModal();renderPrompts();toast(editingPromptId?"问题已更新。":"问题已添加到当前客户的问题库。");editingPromptId=null}
});
["promptSearch","promptIntentFilter","promptLanguageFilter"].forEach(id=>document.getElementById(id)?.addEventListener("input",renderPrompts));
["promptIntentFilter","promptLanguageFilter"].forEach(id=>document.getElementById(id)?.addEventListener("change",renderPrompts));
document.querySelectorAll('[data-action="save-settings"]').forEach(el=>el.addEventListener("click",()=>{
 const fields=[...document.querySelectorAll("#view-settings .form-grid input,#view-settings .form-grid textarea")].map(x=>x.value);
 const platforms=[...document.querySelectorAll("#view-settings .platform-checks input")].map(x=>x.checked);
 try{RGSDataService.local.setItem("rgs-geo-settings-"+activeClient,JSON.stringify({fields,platforms}));toast("品牌资料与平台选择已保存到当前浏览器。")}catch(e){toast("浏览器存储不可用，设置未能保存。")}
}));
function restoreSettings(){
 try{const saved=JSON.parse(RGSDataService.local.getItem("rgs-geo-settings-"+activeClient)||"null");if(!saved)return;
 const fields=[...document.querySelectorAll("#view-settings .form-grid input,#view-settings .form-grid textarea")];
 fields.forEach((x,i)=>{if(saved.fields?.[i]!==undefined)x.value=saved.fields[i]});
 document.querySelectorAll("#view-settings .platform-checks input").forEach((x,i)=>{if(saved.platforms?.[i]!==undefined)x.checked=saved.platforms[i]});
 }catch(e){}
}
function exportTableCsv(tableId){
 const table=document.getElementById(tableId);if(!table){toast("当前页面没有可导出的表格");return}
 const rows=[...table.querySelectorAll("tr")].filter(r=>!r.hidden).map(r=>[...r.children].map(cell=>'"'+cell.innerText.replace(/\s+/g," ").replace(/"/g,'""')+'"').join(","));
 if(rows.length<2){toast("当前没有可导出的记录");return}
 const blob=new Blob(["\\ufeff"+rows.join("\\r\\n")],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="rgs-geo-"+activeClient+"-"+tableId+".csv";a.click();URL.revokeObjectURL(url);toast("CSV 已导出。");
}
document.querySelectorAll('[data-action="export-csv"]').forEach(el=>el.addEventListener("click",()=>exportTableCsv(el.dataset.exportTable)));
document.getElementById("dateFilter").addEventListener("change",e=>{const range=document.getElementById("trendRange");if(range)range.value=e.target.value;renderClientTrends(activeClient,e.target.value);});
document.getElementById("trendRange").addEventListener("change",e=>{const filter=document.getElementById("dateFilter");if(filter)filter.value=e.target.value;renderClientTrends(activeClient,e.target.value);});
["monitorSearch","monitorPlatformFilter","monitorMentionFilter"].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener(id==="monitorSearch"?"input":"change",renderMonitoring)}); 
document.getElementById("monitorTableBody")?.addEventListener("click",event=>{
 const button=event.target.closest("[data-record-id]");if(!button)return;
 selectedEvidenceId=button.dataset.recordId;showView("evidence");renderEvidenceReview();
});


let activeClient="nova";
function readStored(key,fallback=null){try{const value=RGSDataService.local.getItem(key);return value===null?fallback:value}catch(e){return fallback}}
function writeStored(key,value){try{RGSDataService.local.setItem(key,value)}catch(e){toast("浏览器存储不可用，本次修改不会跨刷新保留。")}}
function saveOnboardingDraft(){const fields=[...document.querySelectorAll("#view-onboarding .onboarding-grid input,#view-onboarding .onboarding-grid select,#view-onboarding .onboarding-grid textarea")];writeStored("rgs-geo-onboarding-"+activeClient,JSON.stringify(fields.map(el=>el.value)))}
function restoreOnboardingDraft(){const raw=readStored("rgs-geo-onboarding-"+activeClient);if(!raw)return;try{const values=JSON.parse(raw);const fields=[...document.querySelectorAll("#view-onboarding .onboarding-grid input,#view-onboarding .onboarding-grid select,#view-onboarding .onboarding-grid textarea")];fields.forEach((el,i)=>{if(typeof values[i]==="string")el.value=values[i]})}catch(e){}}
const workspaceButton=document.getElementById("workspaceButton");
const workspaceMenu=document.getElementById("workspaceMenu");
workspaceButton.addEventListener("click",()=>{
 const open=workspaceMenu.hidden;
 workspaceMenu.hidden=!open;
 workspaceButton.setAttribute("aria-expanded",String(open));
});
document.addEventListener("click",e=>{
 if(!e.target.closest(".workspace-switch")){
  workspaceMenu.hidden=true;
  workspaceButton.setAttribute("aria-expanded","false");
 }
});
const clientSearch=document.getElementById("clientSearch");
if(clientSearch)clientSearch.addEventListener("input",()=>{
 const q=clientSearch.value.trim().toLowerCase();
 document.querySelectorAll(".client-card").forEach(card=>card.hidden=!card.innerText.toLowerCase().includes(q));
});
const projectStatusFilter=document.getElementById("projectStatusFilter");
if(projectStatusFilter)projectStatusFilter.addEventListener("change",()=>{
 document.querySelectorAll("#projectTable tbody tr").forEach(row=>{
  row.hidden=row.dataset.client!==activeClient||(projectStatusFilter.value!=="all"&&row.dataset.status!==projectStatusFilter.value);
 });
});
document.querySelectorAll('[data-action="add-client"]').forEach(el=>el.addEventListener("click",()=>openModal("新建客户项目","演示原型：客户新增表单与真实持久化将在后端阶段实现。")));

const clientProfiles={"nova":{"name":"Nova Industrial","meta":"汽车冲压模具 · 中国 / 北美 / 欧洲","industry":"汽车冲压模具","mention":"68.4","recommendations":"1,286","citations":"342","prompts":"128","trackedCompetitors":"8","coMentions":"216","competitorCitations":"94","sourceUrls":"342","domains":"86","ownedSources":"48","thirdParty":"294","insight":"Nova Industrial 在 ChatGPT 与 Perplexity 的样本提及表现较好；Google AI Overviews 仍有提升空间。建议优先补充高意图采购问题的权威产品资料。","competitors":["PrecisionWorks","Atlas Manufacturing","MechaPro","Eastline Tooling"],"competitorRates":["54.2","42.8","31.6","24.9"],"sourceNames":["google.com","linkedin.com","industryweek.com","nova-industrial.com"],"sourceCounts":["126","84","62","48"],"rows":[["Who are reliable automotive stamping die suppliers in China?","ChatGPT","已提及","4"],["中国精密冲压模具制造商有哪些？","Gemini","已提及","3"],["Best suppliers for progressive stamping dies","Perplexity","未提及","5"]]},"everbright":{"name":"Everbright Components","meta":"精密金属零部件 · 北美 / 东南亚","industry":"精密金属零部件","mention":"42.7","recommendations":"684","citations":"219","prompts":"96","trackedCompetitors":"6","coMentions":"143","competitorCitations":"71","sourceUrls":"219","domains":"63","ownedSources":"29","thirdParty":"190","insight":"Everbright Components 在精密金属零部件类问题中有一定曝光，但品牌官网引用偏少。建议优先补齐材料能力、加工公差与质量体系等可验证内容。","competitors":["MetalCore Precision","Apex Components","Jinlong Metal","ProStamp"],"competitorRates":["39.5","35.2","28.1","22.4"],"sourceNames":["linkedin.com","thomasnet.com","globalsources.com","everbright-components.com"],"sourceCounts":["78","64","43","34"],"rows":[["Precision metal stamping suppliers for automotive components","ChatGPT","已提及","3"],["Best CNC and sheet metal partners in Southeast Asia","Perplexity","未提及","4"],["精密金属零件加工厂如何选择？","DeepSeek","已提及","2"]]},"mechatek":{"name":"MechaTek Systems","meta":"工业自动化设备 · 欧洲","industry":"工业自动化设备","mention":"18.2","recommendations":"126","citations":"74","prompts":"54","trackedCompetitors":"5","coMentions":"82","competitorCitations":"38","sourceUrls":"74","domains":"31","ownedSources":"11","thirdParty":"63","insight":"MechaTek Systems 当前处于项目待启动阶段，样本量较小，不能与成熟项目直接横向比较。建议先确认产品分类、欧洲目标国家和核心集成场景，再建立基线问题集。","competitors":["EuroMotion Automation","ControlAxis","MecaDrive","Nordic Robotics"],"competitorRates":["34.8","29.6","24.3","18.9"],"sourceNames":["automationworld.com","linkedin.com","europages.com","mechatek-systems.com"],"sourceCounts":["31","24","17","11"],"rows":[["Industrial automation system integrators in Germany","Gemini","未提及","2"],["Best modular conveyor automation suppliers Europe","ChatGPT","已提及","1"],["工业自动化产线集成商推荐","DeepSeek","未提及","1"]]},"northstar":{"name":"Northstar Tooling","meta":"精密模具 · 中国 / 日本","industry":"精密模具","mention":"26.5","recommendations":"208","citations":"91","prompts":"42","trackedCompetitors":"4","coMentions":"59","competitorCitations":"27","sourceUrls":"91","domains":"38","ownedSources":"17","thirdParty":"74","insight":"Northstar Tooling 目前是售前诊断样本。品牌提及主要集中在中文品类问题，日文采购意图覆盖不足。建议先做中日双语品牌实体核验与供应商筛选问题研究。","competitors":["Kanto Die Works","PrecisionWorks Japan","Hikari Tooling","Eastline Tooling"],"competitorRates":["41.2","33.6","25.4","20.1"],"sourceNames":["monozukuri.com","linkedin.com","japan-mfg.com","northstar-tooling.com"],"sourceCounts":["29","22","18","17"],"rows":[["中国精密模具制造商有哪些？","DeepSeek","已提及","2"],["Japanese precision die suppliers for automotive OEMs","Gemini","未提及","3"],["精密金型メーカーの選び方","Perplexity","未提及","1"]]}};


const evidenceSeed={
 nova:[
  {id:"N-001",platform:"ChatGPT",date:"2026/12/14 10:42",intent:"供应商筛选 · English",question:"Who are reliable automotive stamping die suppliers in China?",answer:"For automotive stamping dies in China, buyers often compare suppliers on engineering depth, press capacity, die accuracy and export experience. Nova Industrial is one example to review alongside PrecisionWorks. Buyers should verify actual project references, tool tryout capability and quality documentation directly with each supplier. Sources: https://nova-industrial.com/capabilities https://www.linkedin.com/company/nova-industrial"},
  {id:"N-002",platform:"Gemini",date:"2026/12/14 09:18",intent:"品类推荐 · 中文",question:"中国精密冲压模具制造商有哪些？",answer:"选择精密冲压模具制造商时，应核对模具类型、材料、加工精度、试模能力和交付案例。Nova Industrial 与 Atlas Manufacturing 均可能出现在相关供应商讨论中。具体设备吨位、项目经验和认证范围需要以企业正式资料为准。来源：https://industryweek.com/manufacturing/suppliers https://nova-industrial.com"},
  {id:"N-003",platform:"Perplexity",date:"2026/12/13 17:36",intent:"采购决策 · English",question:"How should procurement teams compare progressive die manufacturers?",answer:"Procurement teams should compare engineering support, die life, maintenance response, lead time and total cost of ownership. The answer mentions PrecisionWorks and Atlas Manufacturing but does not identify Nova Industrial. A buyer should request verified case studies and technical specifications before shortlisting. Sources: https://thomasnet.com https://industryweek.com"}
 ],
 everbright:[
  {id:"E-001",platform:"ChatGPT",date:"2026/12/14 11:06",intent:"供应商筛选 · English",question:"Who supplies precision metal stamping components for automotive OEMs?",answer:"Automotive buyers typically assess material traceability, dimensional tolerances, process capability and quality systems. Everbright Components is listed as a possible supplier alongside MetalCore Precision. Verify certifications, production scope and customer references with the companies. Sources: https://everbright-components.com/quality https://linkedin.com/company/everbright-components"},
  {id:"E-002",platform:"Perplexity",date:"2026/12/13 16:20",intent:"采购决策 · English",question:"Best CNC and sheet metal partners in Southeast Asia",answer:"Potential partners include Apex Components and ProStamp. The response does not mention Everbright Components. Supplier selection should compare machining range, tooling support, inspection methods and logistics coverage. Sources: https://globalsources.com https://thomasnet.com"},
  {id:"E-003",platform:"DeepSeek",date:"2026/12/13 10:14",intent:"产品能力 · 中文",question:"精密金属零件加工厂如何控制公差？",answer:"精密零件制造商通常通过工艺能力分析、首件检验、过程巡检和测量设备校准控制公差。Everbright Components 提供相关加工服务的说法仍需以官网产品资料和质量文件核实。来源：https://everbright-components.com"}
 ],
 mechatek:[
  {id:"M-001",platform:"Gemini",date:"2026/12/14 08:55",intent:"品类推荐 · English",question:"Industrial automation system integrators in Germany",answer:"Industrial automation projects may involve PLC integration, motion control, machine vision and line commissioning. MechaTek Systems is mentioned with EuroMotion Automation. The exact regional service coverage and supported control platforms should be confirmed from current technical documentation. Sources: https://mechatek-systems.com/solutions https://automationworld.com"},
  {id:"M-002",platform:"ChatGPT",date:"2026/12/13 14:32",intent:"采购决策 · English",question:"How to compare modular conveyor automation suppliers in Europe?",answer:"Compare load range, throughput, safety compliance, controls integration and after-sales support. ControlAxis and MecaDrive appear in this answer; MechaTek Systems is not mentioned. Ask vendors for application references and documented performance data. Sources: https://europages.com https://automationworld.com"},
  {id:"M-003",platform:"DeepSeek",date:"2026/12/12 16:08",intent:"产品能力 · 中文",question:"工业自动化设备的系统兼容性怎么看？",answer:"评估系统兼容性时，应核对通信协议、控制器品牌、设备接口、数据采集方式和现场调试范围。MechaTek Systems 的具体兼容清单需要由企业提供正式技术文件确认。来源：https://mechatek-systems.com"}
 ],
 northstar:[
  {id:"T-001",platform:"DeepSeek",date:"2026/12/14 10:12",intent:"品类推荐 · 中文",question:"中国精密模具制造商有哪些？",answer:"精密模具供应商评估应关注加工精度、模具寿命、试模能力、出口经验与售后响应。Northstar Tooling 与 Hikari Tooling 均被提及，但具体能力边界应以企业公开案例和技术资料为准。来源：https://northstar-tooling.com/capabilities https://monozukuri.com"},
  {id:"T-002",platform:"Gemini",date:"2026/12/13 15:44",intent:"供应商筛选 · English",question:"Japanese precision die suppliers for automotive OEMs",answer:"The answer highlights Kanto Die Works and PrecisionWorks Japan, but does not mention Northstar Tooling. A comparable supplier review should verify tooling scope, engineering language support, sample tryout and quality records. Sources: https://japan-mfg.com https://linkedin.com"},
  {id:"T-003",platform:"Perplexity",date:"2026/12/12 09:26",intent:"采购决策 · 日本語",question:"精密金型メーカーを選ぶ際に確認すべき点は？",answer:"精密金型メーカーを比較する際は、加工精度、金型寿命、試作対応、納期、品質管理体制を確認します。Northstar Tooling の具体的な実績と認証範囲は、公式資料で確認する必要があります。参照：https://northstar-tooling.com https://monozukuri.com"}
 ]
};
const evidenceBrandOptions=["未提及","准确提及","错误提及","语境不明确"];
const evidenceFactOptions=["未核验","核验准确","发现事实错误","信息不足"];
const evidenceCompetitorOptions=["未出现竞品","竞品被提及","竞品获得优先推荐","需要进一步判断"];
const evidenceIssueOptions=["无明显问题","品牌信息错误","产品参数错误","能力/资质夸大","竞品占位","引用来源不可靠","其他"];
let selectedEvidenceId=null;
function evidenceKey(){return "rgs-geo-evidence-reviews-"+activeClient}
function evidenceRunKey(){return "rgs-geo-evidence-runs-"+activeClient}
function readEvidenceRuns(){try{const v=JSON.parse(readStored(evidenceRunKey(),"[]"));return Array.isArray(v)?v:[]}catch(e){return []}}
function writeEvidenceRuns(records){writeStored(evidenceRunKey(),JSON.stringify(records))}
function evidenceRecords(){return [...(evidenceSeed[activeClient]||evidenceSeed.nova),...readEvidenceRuns()]}

function readEvidenceReviews(){try{return JSON.parse(readStored(evidenceKey(),"{}"))||{}}catch(e){return {}}}
function escapeEvidence(value){return String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]))}
function evidenceSignals(record){
 const d=clientProfiles[activeClient],answer=record.answer||"",brandTerms=[d.name,...(d.name==="Nova Industrial"?["Nova Tooling","Nova Precision"]:[])];
 const brandHits=brandTerms.filter(term=>answer.toLowerCase().includes(term.toLowerCase()));
 const competitorHits=d.competitors.filter(term=>answer.toLowerCase().includes(term.toLowerCase()));
 const urls=[...new Set(answer.match(/https?:\/\/[^\s\]\)\}<>"']+/gi)||[])];
 return {brandHits,competitorHits,urls};
}
function renderMonitoring(){
 const body=document.getElementById("monitorTableBody");if(!body)return;
 const records=evidenceRecords(),d=clientProfiles[activeClient];
 const q=(document.getElementById("monitorSearch")?.value||"").trim().toLowerCase();
 const platform=document.getElementById("monitorPlatformFilter")?.value||"all";
 const mention=document.getElementById("monitorMentionFilter")?.value||"all";
 const rows=records.map(record=>{
  const signals=evidenceSignals(record),mentioned=signals.brandHits.length>0;
  return {...record,mentioned,citations:signals.urls.length};
 }).filter(record=>{
  const text=[record.question,record.answer,record.intent,record.platform].join(" ").toLowerCase();
  return (!q||text.includes(q))&&(platform==="all"||record.platform===platform)&&(mention==="all"||(mention==="mentioned"&&record.mentioned)||(mention==="not-mentioned"&&!record.mentioned));
 });
 const summary=document.getElementById("monitorRecordSummary");
 if(summary)summary.textContent="当前客户："+d.name+" · "+records.length+" 条示例回答 · 当前显示 "+rows.length+" 条";
 body.innerHTML=rows.map(record=>'<tr><td><b>'+escapeEvidence(record.question)+'</b><small>'+escapeEvidence(record.intent)+'</small></td><td><span class="table-platform">'+escapeEvidence(record.platform)+'</span></td><td><span class="status '+(record.mentioned?"status-good":"status-warn")+'">'+(record.mentioned?"已提及":"未提及")+'</span></td><td>'+record.citations+'</td><td>'+escapeEvidence(record.date)+'</td><td><button class="row-action" type="button" data-record-id="'+escapeEvidence(record.id)+'">查看证据</button></td></tr>').join("");
 if(!rows.length)body.innerHTML='<tr><td colspan="6" class="empty-state">没有符合条件的监测记录</td></tr>';
}
function renderEvidenceReview(){
 const list=document.getElementById("evidenceSampleList"),detail=document.getElementById("evidenceDetail");
 if(!list||!detail)return;
 const records=evidenceRecords(),reviews=readEvidenceReviews(),reviewed=records.filter(r=>reviews[r.id]).length;
 document.getElementById("evidenceTotal").textContent=String(records.length).padStart(2,"0");
 document.getElementById("evidenceReviewed").textContent=reviewed;
 document.getElementById("evidencePending").textContent=records.length-reviewed;
 document.getElementById("evidenceIssues").textContent=records.filter(r=>reviews[r.id]&&reviews[r.id].issue!=="无明显问题").length;
 list.innerHTML=records.map(r=>{
  const done=!!reviews[r.id],active=r.id===selectedEvidenceId;
  return '<button type="button" class="evidence-sample '+(active?"active":"")+'" data-evidence-id="'+r.id+'"><span class="evidence-sample-top"><b>'+escapeEvidence(r.platform)+'</b><i class="status '+(done?"status-good":"status-warn")+'">'+(done?"已审核":"待审核")+'</i></span><strong>'+escapeEvidence(r.question)+'</strong><small>'+escapeEvidence(r.intent)+' · '+escapeEvidence(r.date)+'</small></button>';
 }).join("");
 if(!selectedEvidenceId||!records.some(r=>r.id===selectedEvidenceId))selectedEvidenceId=records[0]?.id||null;
 const record=records.find(r=>r.id===selectedEvidenceId);
 if(!record){detail.innerHTML='<div class="evidence-empty">暂无样本</div>';return}
 const review=reviews[record.id]||{},signals=evidenceSignals(record);
 const optionHtml=(items,current)=>items.map(x=>'<option value="'+escapeEvidence(x)+'" '+(x===current?"selected":"")+'>'+escapeEvidence(x)+'</option>').join("");
 const linkHtml=signals.urls.map(url=>'<a href="'+escapeEvidence(url)+'" target="_blank" rel="noopener noreferrer">'+escapeEvidence(url)+'</a>').join("");
 detail.innerHTML='<div class="evidence-detail-head"><div><span class="eyebrow">'+escapeEvidence(record.platform)+' · '+escapeEvidence(record.date)+'</span><h2>'+escapeEvidence(record.question)+'</h2><p>'+escapeEvidence(record.intent)+' · 样本编号 '+escapeEvidence(record.id)+'</p></div><span class="demo-label">示例回答</span></div>'+
 '<div class="evidence-answer"><b>AI 原始回答</b><p>'+escapeEvidence(record.answer)+'</p></div>'+
 '<div class="evidence-signals"><b>规则提取线索</b><div><span class="signal-chip">品牌词：'+(signals.brandHits.length?escapeEvidence(signals.brandHits.join("、")):"未检测到")+'</span><span class="signal-chip">竞品词：'+(signals.competitorHits.length?escapeEvidence(signals.competitorHits.join("、")):"未检测到")+'</span><span class="signal-chip">引用 URL：'+signals.urls.length+' 条</span></div>'+
 (linkHtml?'<div class="evidence-links">'+linkHtml+'</div>':"")+'</div>'+
 '<form class="evidence-review-form" id="evidenceReviewForm"><div class="panel-heading"><div><h2>人工审核结论</h2><p>请根据原始回答和品牌事实资料进行判断</p></div></div>'+
 '<div class="evidence-form-grid"><label>品牌提及判断<select name="brand">'+optionHtml(evidenceBrandOptions,review.brand||"语境不明确")+'</select></label><label>事实准确性<select name="fact">'+optionHtml(evidenceFactOptions,review.fact||"未核验")+'</select></label><label>竞品呈现<select name="competitor">'+optionHtml(evidenceCompetitorOptions,review.competitor||"需要进一步判断")+'</select></label><label>主要问题标签<select name="issue">'+optionHtml(evidenceIssueOptions,review.issue||"无明显问题")+'</select></label></div>'+
 '<label class="evidence-notes-label">审核备注与事实依据<textarea name="notes" rows="3" placeholder="记录错误表述、对应事实依据、需要补充的产品资料或后续优化建议。">'+escapeEvidence(review.notes||"")+'</textarea></label>'+
 '<div class="evidence-form-actions"><small>保存后仅写入当前浏览器的演示记录</small><button class="button button-primary" type="submit">保存审核结论</button></div></form>';
 list.querySelectorAll("[data-evidence-id]").forEach(button=>button.addEventListener("click",()=>{selectedEvidenceId=button.dataset.evidenceId;renderEvidenceReview()}));
 document.getElementById("evidenceReviewForm").addEventListener("submit",e=>{
  e.preventDefault();const form=new FormData(e.currentTarget),all=readEvidenceReviews();
  all[record.id]={brand:form.get("brand"),fact:form.get("fact"),competitor:form.get("competitor"),issue:form.get("issue"),notes:form.get("notes"),reviewedAt:new Date().toISOString()};
  writeStored(evidenceKey(),JSON.stringify(all));toast("审核结论已保存到当前浏览器。");renderEvidenceReview();
 });
}

const platformNames=["ChatGPT","Gemini","Perplexity","DeepSeek","豆包"];
const platformColors=["#7668ef","#2797d5","#18a889","#e49a43","#df6a91"];
const platformSamples={"nova":{"rates":[82.6,74.2,71.8,63.1,50.4],"samples":[342,286,214,198,156],"trend":[[48,52,50,56,59,61,64,62,66,68,70,73,76,82],[41,43,45,48,50,52,55,57,60,62,65,68,70,74],[38,40,42,44,48,51,53,55,58,60,63,65,68,72],[34,36,39,42,44,46,49,51,54,56,58,60,61,63],[25,28,31,33,36,38,40,42,44,46,47,49,50,50]]},"everbright":{"rates":[58.4,64.8,49.6,42.3,37.1],"samples":[168,144,122,96,82],"trend":[[35,38,39,41,43,44,46,48,50,51,53,55,57,58],[39,42,44,47,50,52,54,56,58,60,61,63,64,65],[28,30,32,34,36,38,40,42,44,45,46,47,48,50],[22,24,26,28,30,32,34,36,38,39,40,41,42,42],[18,20,22,24,26,28,30,32,33,34,35,36,37,37]]},"mechatek":{"rates":[44.2,39.8,52.6,31.4,28.7],"samples":[76,68,84,52,44],"trend":[[18,20,22,24,25,27,29,31,34,36,38,40,42,44],[22,24,25,27,29,31,33,34,35,36,37,38,39,40],[25,28,30,32,34,36,39,42,44,46,48,50,51,53],[12,14,16,18,20,22,24,26,27,28,29,30,31,31],[10,12,14,16,18,20,22,23,24,25,26,27,28,29]]},"northstar":{"rates":[36.5,48.2,41.7,55.3,29.6],"samples":[62,74,58,88,42],"trend":[[16,18,20,22,24,26,28,29,31,32,34,35,36,37],[24,26,28,30,32,34,36,38,40,42,44,46,47,48],[18,20,23,25,27,29,31,33,35,37,38,39,41,42],[26,28,31,34,37,40,43,46,48,50,52,54,55,55],[12,14,16,18,20,22,23,24,25,26,27,28,29,30]]}};
const clientMonitoringMeta={nova:["12/14 10:42","12/14 09:18","12/13 17:36"],everbright:["12/14 11:06","12/13 16:20","12/13 10:14"],mechatek:["12/14 08:55","12/13 14:32","12/12 16:08"],northstar:["12/14 10:12","12/13 15:44","12/12 09:26"]};

const clientTrendProfiles={
 nova:{base:68.4,slope:0.28,volatility:5.8,phase:0.4,pattern:[-3,1,-2,4,0,5,-1,3,2,-2,4,1,5,-1,3]},
 everbright:{base:42.7,slope:-0.08,volatility:7.2,phase:1.7,pattern:[5,2,-4,1,-6,3,6,-2,4,-5,2,5,-3,1,0]},
 mechatek:{base:18.2,slope:0.42,volatility:4.4,phase:2.8,pattern:[-5,-2,1,4,-1,5,2,-3,4,1,-2,5,3,-1,2]},
 northstar:{base:26.5,slope:0.14,volatility:6.6,phase:4.1,pattern:[3,-4,2,6,-3,1,-5,4,2,-2,5,-1,3,-4,2]}
};
const platformTrendTraits={
 nova:[[0.34,4.2,0.2],[0.12,5.1,1.4],[0.28,6.2,2.7],[-0.16,4.7,3.8],[0.05,5.6,5.1]],
 everbright:[[-0.18,5.8,1.1],[0.26,4.5,2.3],[0.08,6.4,3.5],[-0.12,5.2,4.6],[0.19,4.8,5.7]],
 mechatek:[[0.22,3.8,2.1],[-0.14,4.9,3.2],[0.38,5.7,4.4],[0.06,4.1,5.5],[-0.2,5.3,0.6]],
 northstar:[[-0.1,5.1,3.1],[0.18,6.2,4.2],[-0.22,4.4,5.3],[0.3,5.5,0.8],[0.04,4.8,1.9]]
};
const trendRangeState={value:"30"};
function trendSeries(client,range){
 const p=clientTrendProfiles[client]||clientTrendProfiles.nova,n=Number(range);
 return Array.from({length:n},(_,i)=>{
  const progress=i/(n-1||1),wave=Math.sin((i+p.phase*3)*0.61)*p.volatility*0.52;
  const cycle=Math.cos((i+p.phase)*0.27)*p.volatility*0.3;
  const detail=p.pattern[i%p.pattern.length]*(0.38+0.62*Math.sin(progress*Math.PI));
  const longWave=Math.sin((progress*2.6+p.phase)*Math.PI)*p.volatility*0.34;
  return Math.max(2,Math.min(96,p.base+p.slope*(progress-0.5)*Math.sqrt(n)*2.4+wave+cycle+detail+longWave));
 });
}
function platformTrendSeries(client,index,range){
 const rates=platformSamples[client]||platformSamples.nova,traits=(platformTrendTraits[client]||platformTrendTraits.nova)[index];
 const [slope,volatility,phase]=traits,base=rates.rates[index],pattern=clientTrendProfiles[client].pattern;
 return Array.from({length:range},(_,i)=>{
  const progress=i/(range-1||1),wave=Math.sin((i+phase*4)*0.49)*volatility*0.58;
  const cycle=Math.cos((i*0.31+phase)*0.83)*volatility*0.34;
  const detail=pattern[(i+index*3)%pattern.length]*(0.25+0.75*Math.sin(progress*Math.PI));
  const drift=slope*(progress-0.5)*Math.sqrt(range)*2.1;
  return Math.max(2,Math.min(98,base+drift+wave+cycle+detail));
 });
}
function svgLine(values,width,height,pad,min=0,max=100){
 const x=i=>pad+i*(width-pad*2)/(values.length-1||1),y=v=>height-pad-(v-min)/(max-min)*(height-pad*2);
 return {path:values.map((v,i)=>(i?"L":"M")+x(i).toFixed(1)+" "+y(v).toFixed(1)).join(" "),lastX:x(values.length-1),lastY:y(values[values.length-1]),y};
}
function trendTickLabels(days){
 const now=new Date(),fmt=new Intl.DateTimeFormat("zh-CN",{month:"2-digit",day:"2-digit"});
 return Array.from({length:7},(_,i)=>{
  const date=new Date(now);date.setDate(now.getDate()-Math.round((days-1)*(6-i)/6));
  return i===6?"今天":fmt.format(date);
 });
}
function renderClientTrends(id,range=trendRangeState.value){
 const days=[7,30,90].includes(Number(range))?Number(range):30;
 trendRangeState.value=String(days);
 const brand=trendSeries(id,days),width=760,height=190,pad=10,line=svgLine(brand,width,height,pad);
 const area=line.path+" L"+(width-pad)+" "+(height-pad)+" L"+pad+" "+(height-pad)+"Z";
 const grid=[0,25,50,75,100].map(v=>'<line x1="0" x2="'+width+'" y1="'+line.y(v)+'" y2="'+line.y(v)+'" stroke="#edf0f5" stroke-dasharray="4 5"/>').join("");
 const ticks=trendTickLabels(days).map(v=>'<span>'+v+'</span>').join("");
 const chart=document.getElementById("brandTrendChart");
 if(chart)chart.innerHTML='<div class="y-labels"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><svg viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" aria-label="最近 '+days+' 天品牌提及率按日变化"><defs><linearGradient id="brandTrendFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="#7067f0" stop-opacity=".2"/><stop offset="100%" stop-color="#7067f0" stop-opacity="0"/></linearGradient></defs>'+grid+'<path d="'+area+'" fill="url(#brandTrendFill)"/><path d="'+line.path+'" fill="none" stroke="#7067f0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="'+line.lastX+'" cy="'+line.lastY+'" r="4" fill="#7067f0"/></svg><div class="x-labels">'+ticks+'</div>';
 const avg=brand.reduce((a,b)=>a+b,0)/brand.length,change=brand[brand.length-1]-brand[0];
 const average=document.getElementById("brandTrendAverage"),changeEl=document.getElementById("brandTrendChange"),caption=document.getElementById("brandTrendCaption");
 if(average)average.textContent=avg.toFixed(1)+"%";
 if(changeEl){changeEl.textContent=(change>=0?"↗ ":"↘ ")+Math.abs(change).toFixed(1)+" 个百分点";changeEl.className="trend "+(change>=0?"up":"down");}
 if(caption)caption.textContent="最近 "+days+" 天 · 日均品牌提及率 · "+days+" 个日度样本点";
 const platformChart=document.getElementById("platformTrendChart"),legend=document.getElementById("platformTrendLegend");
 if(platformChart&&legend){
  const data=platformSamples[id]||platformSamples.nova;
  const platformSeries=data.rates.map((rate,i)=>platformTrendSeries(id,i,days));
  const lines=platformSeries.map((series,i)=>{const g=svgLine(series,width,height,pad);return '<path d="'+g.path+'" fill="none" stroke="'+platformColors[i]+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><title>'+platformNames[i]+'</title></path><circle cx="'+g.lastX+'" cy="'+g.lastY+'" r="3" fill="'+platformColors[i]+'"/>'}).join("");
  platformChart.innerHTML='<div class="platform-chart-y"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><svg viewBox="0 0 '+width+' '+height+'" preserveAspectRatio="none" aria-label="最近 '+days+' 天各 AI 平台提及率对比">'+grid+lines+'</svg><div class="platform-chart-x">'+ticks+'</div>';
  legend.innerHTML=platformNames.map((name,i)=>'<span><i style="background:'+platformColors[i]+'"></i>'+name+'</span>').join("");
  document.querySelectorAll("#view-overview .platform-row").forEach((row,i)=>{if(i>=5)return;const rate=data.rates[i],sample=Math.round(data.samples[i]*days/30);const small=row.querySelector(".platform-info small"),strong=row.querySelector("strong"),bar=row.querySelector(".bar-track i");if(small)small.textContent=sample+" 条样本";if(strong)strong.textContent=rate.toFixed(1)+"%";if(bar)bar.style.width=rate+"%";});
 }
 const rangeSelect=document.getElementById("trendRange"),dateSelect=document.getElementById("dateFilter");
 if(rangeSelect&&rangeSelect.value!==String(days))rangeSelect.value=String(days);
 if(dateSelect&&dateSelect.value!==String(days))dateSelect.value=String(days);
}
function renderPlatformTrend(id){renderClientTrends(id,trendRangeState.value);}

function renderOverviewClient(id,d){
 const overviewCompetitors=document.querySelectorAll("#view-overview .competitor-item");if(overviewCompetitors[0]){overviewCompetitors[0].querySelector("b").textContent=d.name;overviewCompetitors[0].querySelector("strong").textContent=d.mention+"%";overviewCompetitors[0].querySelector("i").style.width=d.mention+"%";}
 d.competitors.slice(0,3).forEach((name,i)=>{const item=overviewCompetitors[i+1];if(!item)return;item.querySelector(".competitor-label span").textContent=name;item.querySelector("strong").textContent=d.competitorRates[i]+"%";item.querySelector(".competitor-track i").style.width=d.competitorRates[i]+"%";});
 const sources=document.querySelectorAll("#view-overview .source-row");d.sourceNames.forEach((name,i)=>{const row=sources[i];if(!row)return;row.querySelector("b").textContent=name;row.querySelector("strong").innerHTML=d.sourceCounts[i]+' <small>次</small>';row.querySelector(".favicon").textContent=name.slice(0,1).toUpperCase();});
 const body=document.getElementById("overviewRecentRows");if(body){body.innerHTML=d.rows.map((r,i)=>'<tr><td><b>'+r[0]+'</b><small>'+["供应商推荐 · English","采购决策 · 中文","品类筛选 · 多语言"][i]+'</small></td><td><span class="table-platform">'+r[1]+'</span></td><td><span class="status '+(r[2]==="已提及"?"status-good":"status-warn")+'">'+r[2]+'</span></td><td>'+r[3]+' 个来源</td><td>'+clientMonitoringMeta[id][i]+'</td></tr>').join("");}
 renderPlatformTrend(id);
}

function renderCompetitorTable(id){
 const d=clientProfiles[id];if(!d)return;
 const body=document.getElementById("competitorTableBody");if(!body)return;
 const query=(document.getElementById("competitorSearch")?.value||"").trim().toLowerCase();
 const position=document.getElementById("competitorPositionFilter")?.value||"all";
 const currentRate=Number(d.mention);
 const entries=[{name:d.name,rate:currentRate,current:true},...d.competitors.map((name,i)=>({name,rate:Number(d.competitorRates[i]),current:false}))];
 const ranked=entries.sort((a,b)=>b.rate-a.rate).map((item,index)=>({...item,rank:index+1}));
 const visible=ranked.filter(item=>{
  const delta=item.rate-currentRate;
  const matchesName=!query||item.name.toLowerCase().includes(query);
  const matchesPosition=position==="all"||(position==="ahead"&&delta>0)||(position==="behind"&&delta<0);
  return matchesName&&matchesPosition;
 });
 body.innerHTML=visible.map(item=>{
  const delta=item.rate-currentRate;
  const deltaText=item.current?"—":(delta>0?"+":"")+delta.toFixed(1)+" 个百分点";
  const status=item.current?"当前品牌":delta>0?"高于当前品牌":"低于当前品牌";
  const statusClass=item.current?"status-neutral":delta>0?"status-warn":"status-good";
  return '<tr><td>'+item.rank+'</td><td><b>'+item.name+'</b>'+(item.current?'<small>当前项目</small>':'')+'</td><td><strong>'+item.rate.toFixed(1)+'%</strong></td><td>'+deltaText+'</td><td><span class="status '+statusClass+'">'+status+'</span></td></tr>';
 }).join("");
 if(!visible.length)body.innerHTML='<tr><td colspan="5" class="empty-state">没有符合条件的品牌</td></tr>';
}
function applyClientContext(id,notify=true){
 const d=clientProfiles[id]; if(!d)return;
 activeClient=id;
 writeStored("rgs-geo-active-client",id);
 document.querySelectorAll("#workspaceMenu [data-client-select]").forEach(button=>button.classList.toggle("active",button.dataset.clientSelect===id));
 document.querySelectorAll("[data-client-card]").forEach(card=>card.classList.toggle("selected",card.dataset.clientCard===id));
 document.querySelectorAll("#projectTable tbody tr").forEach(row=>row.hidden=row.dataset.client!==id);
 const nameEl=document.getElementById("activeClientName"),metaEl=document.getElementById("activeClientMeta");
 if(nameEl)nameEl.textContent=d.name;if(metaEl)metaEl.textContent=d.meta;
 document.querySelector(".workspace-text b").textContent=d.name;
 document.querySelector(".workspace-text small").textContent="客户项目 · 演示空间";
 document.querySelector(".workspace-avatar").textContent=d.name.charAt(0);
 const scope=document.getElementById("projectScopeLabel");if(scope)scope.textContent="当前客户："+d.name+" · 项目列表已按客户筛选";
 Object.entries(d).forEach(([key,value])=>{const el=document.querySelector('[data-metric="'+key+'"]');if(el)el.textContent=value;});
 const insight=document.querySelector("#overviewInsight p");if(insight)insight.textContent=d.insight;
 renderOverviewClient(id,d);
 const competitorItems=document.querySelectorAll("#view-competitors .competitor-item");
 d.competitors.forEach((name,i)=>{
  const item=competitorItems[i+1];if(!item)return;
  const label=item.querySelector(".competitor-label span"),value=item.querySelector(".competitor-label strong"),bar=item.querySelector(".competitor-track i");
  if(label)label.textContent=name;if(value)value.textContent=d.competitorRates[i]+"%";if(bar)bar.style.width=d.competitorRates[i]+"%";
 });
 const sourceRows=document.querySelectorAll("#view-sources tbody tr");
 d.sourceNames.forEach((name,i)=>{if(!sourceRows[i])return;sourceRows[i].children[0].querySelector("b").textContent=name;sourceRows[i].children[2].textContent=d.sourceCounts[i];});
 renderCompetitorTable(id);
 const competitorMention=document.querySelector("#view-competitors .metric-grid [data-metric='mention']");
 if(competitorMention)competitorMention.textContent=d.mention+"%";
 const monitorRows=document.querySelectorAll("#monitorTable tbody tr");
 d.rows.forEach((row,i)=>{if(!monitorRows[i])return;const cells=monitorRows[i].children;cells[0].querySelector("b").textContent=row[0];cells[1].textContent=row[1];cells[2].innerHTML='<span class="status '+(row[2]==="已提及"?"status-good":"status-warn")+'">'+row[2]+'</span>';cells[3].textContent=row[3];});
 renderEvidenceReview();
 const projectName=document.querySelector("#view-settings .form-grid input");
 if(projectName)projectName.value=d.name;
 const projectIntro=document.querySelector("#view-onboarding .onboarding-grid input");
 if(projectIntro)projectIntro.value=d.name;
 renderMonitoring();
 restoreOnboardingDraft();
 restoreSettings();renderPrompts();
 if(notify)toast("已切换客户："+d.name+"。当前页面已加载该客户对应的演示样本。");
}
document.getElementById("competitorSearch")?.addEventListener("input",()=>renderCompetitorTable(activeClient));
document.getElementById("competitorPositionFilter")?.addEventListener("change",()=>renderCompetitorTable(activeClient));
const savedClient=readStored("rgs-geo-active-client","nova");
applyClientContext(clientProfiles[savedClient]?savedClient:"nova",false);
const savedView=readStored("rgs-geo-active-view","overview");
if(labels[savedView])showView(savedView);
document.querySelectorAll("[data-client-select],[data-project-open]").forEach(button=>button.addEventListener("click",()=>{
 const id=button.dataset.clientSelect||button.dataset.projectOpen;
 applyClientContext(id);
 if(button.hasAttribute("data-client-select")){
  workspaceMenu.hidden=true;
  workspaceButton.setAttribute("aria-expanded","false");
 }
 if(button.hasAttribute("data-project-open"))showView("overview");
}));
document.getElementById("switchClientContext")?.addEventListener("click",()=>showView("projects"));
renderEvidenceReview();
