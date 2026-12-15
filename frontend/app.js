const navItems=document.querySelectorAll(".nav-item[data-view]");
const views=document.querySelectorAll(".view");
const breadcrumb=document.getElementById("breadcrumbCurrent");
const labels={overview:"品牌总览",monitoring:"AI 回答监测",prompts:"问题库",competitors:"竞品分析",sources:"引用来源",reports:"报告中心",settings:"品牌设置",diagnosis:"合作前 · 品牌诊断",onboarding:"合作后 · 项目启动",execution:"GEO 执行工作台",deliverables:"客户交付物",projects:"客户项目管理"};
const toastEl=document.getElementById("toast");let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2800)}
function showView(name){views.forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));navItems.forEach(n=>n.classList.toggle("active",n.dataset.view===name));breadcrumb.textContent=labels[name]||"品牌总览";document.querySelector(".sidebar").classList.remove("open");document.querySelector(".content-wrap").scrollTo({top:0,behavior:"smooth"});try{localStorage.setItem("rgs-geo-active-view",name)}catch(e){}}
navItems.forEach(item=>item.addEventListener("click",()=>showView(item.dataset.view)));
document.querySelectorAll("[data-view-link]").forEach(el=>el.addEventListener("click",()=>showView(el.dataset.viewLink)));
document.getElementById("mobileMenu").addEventListener("click",()=>document.querySelector(".sidebar").classList.toggle("open"));
const modal=document.getElementById("modal");
function openModal(title="创建监测任务",description="交互式前端演示：后续接入采集服务后，这里将创建真实任务。"){document.getElementById("modalTitle").textContent=title;document.getElementById("modalDescription").textContent=description;modal.classList.add("open")}
function closeModal(){modal.classList.remove("open")}
document.getElementById("modalClose").addEventListener("click",closeModal);document.getElementById("modalCancel").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
const actions={
"new-sample":["创建监测任务","定义要持续追踪的问题、平台、语言与采样频率。"],
"add-prompt":["添加监测问题","将问题加入固定问题库，后续按相同条件重复采样。"],
"generate-report":["生成分析报告","汇总监测范围、样本量、品牌提及、竞品表现、引用证据与行动建议。"],
"detail":["监测样本详情","真实版本应展示原始回答、命中片段、引用 URL、模型版本、地区与采样时间。"],
"create-diagnosis":["新建品牌诊断","输入客户官网、品牌别名、产品类别与目标市场，创建售前诊断项目。"],
"new-task":["新建优化任务","为任务指定问题簇、证据来源、负责人、优先级、目标 URL 与验收条件。"],
"new-deliverable":["新建交付记录","登记交付物版本、客户审核状态、交付日期与关联项目。"],
"preview-deliverable":["交付物结构预览","正式交付应包含方法说明、样本明细、证据链接、结论与下一步行动。"]
};
Object.entries(actions).forEach(([key,value])=>document.querySelectorAll(`[data-action="${key}"]`).forEach(el=>el.addEventListener("click",()=>openModal(value[0],value[1]))));
document.querySelectorAll('[data-action="download-demo"]').forEach(el=>el.addEventListener("click",()=>toast("演示模式：真实报告导出将在数据层接入后启用。")));
document.querySelectorAll('[data-action="save-settings"]').forEach(el=>el.addEventListener("click",()=>toast("演示模式：平台勾选与品牌资料尚未写入数据库。")));
document.querySelectorAll('[data-action="save-onboarding"]').forEach(el=>el.addEventListener("click",()=>{saveOnboardingDraft();toast("项目草案已保存到当前浏览器。更换设备或清理浏览器数据后不会自动同步。")}));
document.querySelectorAll("#view-onboarding .onboarding-grid input,#view-onboarding .onboarding-grid select,#view-onboarding .onboarding-grid textarea").forEach(el=>{el.addEventListener("input",saveOnboardingDraft);el.addEventListener("change",saveOnboardingDraft)});
document.getElementById("modalSubmit").addEventListener("click",()=>{const q=document.getElementById("modalQuestion").value.trim();if(!q){toast("请先填写问题或任务名称");return}closeModal();document.getElementById("modalQuestion").value="";toast("演示记录已创建；真实任务调度与采集尚未接入。")});
document.getElementById("dateFilter").addEventListener("change",e=>toast("已切换到最近 "+e.target.value+" 天视图（演示数据）"));
document.getElementById("trendRange").addEventListener("click",()=>toast("趋势图时间范围控件将在后续数据版本中启用"));
const search=document.getElementById("monitorSearch");if(search)search.addEventListener("input",()=>{const q=search.value.toLowerCase();document.querySelectorAll("#monitorTable tbody tr").forEach(row=>row.style.display=row.innerText.toLowerCase().includes(q)?"":"none")});


let activeClient="nova";
function readStored(key,fallback=null){try{const value=localStorage.getItem(key);return value===null?fallback:value}catch(e){return fallback}}
function writeStored(key,value){try{localStorage.setItem(key,value)}catch(e){toast("浏览器存储不可用，本次修改不会跨刷新保留。")}}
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
 const competitorItems=document.querySelectorAll("#view-competitors .competitor-item");
 d.competitors.forEach((name,i)=>{
  const item=competitorItems[i+1];if(!item)return;
  const label=item.querySelector(".competitor-label span"),value=item.querySelector(".competitor-label strong"),bar=item.querySelector(".competitor-track i");
  if(label)label.textContent=name;if(value)value.textContent=d.competitorRates[i]+"%";if(bar)bar.style.width=d.competitorRates[i]+"%";
 });
 const sourceRows=document.querySelectorAll("#view-sources tbody tr");
 d.sourceNames.forEach((name,i)=>{if(!sourceRows[i])return;sourceRows[i].children[0].querySelector("b").textContent=name;sourceRows[i].children[2].textContent=d.sourceCounts[i];});
 const competitorMention=document.querySelector("#view-competitors .metric-grid [data-metric='mention']");
 if(competitorMention)competitorMention.textContent=d.mention+"%";
 const monitorRows=document.querySelectorAll("#monitorTable tbody tr");
 d.rows.forEach((row,i)=>{if(!monitorRows[i])return;const cells=monitorRows[i].children;cells[0].querySelector("b").textContent=row[0];cells[1].textContent=row[1];cells[2].innerHTML='<span class="status '+(row[2]==="已提及"?"status-good":"status-warn")+'">'+row[2]+'</span>';cells[3].textContent=row[3];});
 const projectName=document.querySelector("#view-settings .form-grid input");
 if(projectName)projectName.value=d.name;
 const projectIntro=document.querySelector("#view-onboarding .onboarding-grid input");
 if(projectIntro)projectIntro.value=d.name;
 restoreOnboardingDraft();
 if(notify)toast("已切换客户："+d.name+"。当前页面已加载该客户对应的演示样本。");
}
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
