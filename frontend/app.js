const navItems=document.querySelectorAll(".nav-item[data-view]");
const views=document.querySelectorAll(".view");
const breadcrumb=document.getElementById("breadcrumbCurrent");
const labels={overview:"品牌总览",monitoring:"AI 回答监测",prompts:"问题库",competitors:"竞品分析",sources:"引用来源",reports:"报告中心",settings:"品牌设置",diagnosis:"合作前 · 品牌诊断",onboarding:"合作后 · 项目启动",execution:"GEO 执行工作台",deliverables:"客户交付物",projects:"客户项目管理"};
const toastEl=document.getElementById("toast");let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2800)}
function showView(name){views.forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));navItems.forEach(n=>n.classList.toggle("active",n.dataset.view===name));breadcrumb.textContent=labels[name]||"品牌总览";document.querySelector(".sidebar").classList.remove("open");window.scrollTo({top:0,behavior:"smooth"})}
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
document.querySelectorAll('[data-action="save-onboarding"]').forEach(el=>el.addEventListener("click",()=>toast("项目草案已在本次演示中确认；持久化保存待后端接入。")));
document.getElementById("modalSubmit").addEventListener("click",()=>{const q=document.getElementById("modalQuestion").value.trim();if(!q){toast("请先填写问题或任务名称");return}closeModal();document.getElementById("modalQuestion").value="";toast("演示记录已创建；真实任务调度与采集尚未接入。")});
document.getElementById("dateFilter").addEventListener("change",e=>toast("已切换到最近 "+e.target.value+" 天视图（演示数据）"));
document.getElementById("trendRange").addEventListener("click",()=>toast("趋势图时间范围控件将在后续数据版本中启用"));
const search=document.getElementById("monitorSearch");if(search)search.addEventListener("input",()=>{const q=search.value.toLowerCase();document.querySelectorAll("#monitorTable tbody tr").forEach(row=>row.style.display=row.innerText.toLowerCase().includes(q)?"":"none")});

const demoClients={nova:"Nova Industrial",everbright:"Everbright Components",mechatek:"MechaTek Systems",northstar:"Northstar Tooling"};
let activeClient="nova";
function setActiveClient(id,notify=true){
  if(!demoClients[id]) return;
  activeClient=id;
  document.querySelectorAll("[data-client-card]").forEach(card=>card.classList.toggle("selected",card.dataset.clientCard===id));
  document.querySelectorAll("#projectTable tbody tr").forEach(row=>row.hidden=row.dataset.client!==id);
  const name=demoClients[id];
  document.querySelector(".workspace-text b").textContent=name;
  document.querySelector(".workspace-text small").textContent="客户项目 · 演示空间";
  document.querySelector(".workspace-avatar").textContent=name.charAt(0);
  document.getElementById("projectScopeLabel").textContent="当前客户："+name+" · 项目列表已按客户筛选";
  if(notify) toast("已切换到 "+name+"；分析页面仍为统一演示样本，未加载独立客户数据。");
}
setActiveClient(activeClient,false);
document.querySelectorAll("[data-client-select],[data-project-open]").forEach(button=>button.addEventListener("click",()=>{
  const id=button.dataset.clientSelect||button.dataset.projectOpen;
  setActiveClient(id);
  if(button.hasAttribute("data-project-open")) showView("overview");
}));
document.getElementById("workspaceButton").addEventListener("click",()=>showView("projects"));
const clientSearch=document.getElementById("clientSearch");
if(clientSearch) clientSearch.addEventListener("input",()=>{
  const q=clientSearch.value.trim().toLowerCase();
  document.querySelectorAll(".client-card").forEach(card=>card.hidden=!card.innerText.toLowerCase().includes(q));
});
const projectStatusFilter=document.getElementById("projectStatusFilter");
if(projectStatusFilter) projectStatusFilter.addEventListener("change",()=>{
  document.querySelectorAll("#projectTable tbody tr").forEach(row=>{
    row.hidden=row.dataset.client!==activeClient || (projectStatusFilter.value!=="all" && row.dataset.status!==projectStatusFilter.value);
  });
});
document.querySelectorAll('[data-action="add-client"]').forEach(el=>el.addEventListener("click",()=>openModal("新建客户项目","演示原型：下一阶段将补充客户名称、官网、行业、联系人、品牌档案与项目范围字段。")));

