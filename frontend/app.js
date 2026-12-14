const navItems = document.querySelectorAll(".nav-item[data-view]");
const views = document.querySelectorAll(".view");
const breadcrumb = document.getElementById("breadcrumbCurrent");
const labels = {overview:"品牌总览",monitoring:"AI 回答监测",prompts:"问题库",competitors:"竞品分析",sources:"引用来源",reports:"报告中心",settings:"品牌设置"};
const toastEl = document.getElementById("toast");
let toastTimer;
function toast(message){toastEl.textContent=message;toastEl.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove("show"),2600)}
function showView(name){
  views.forEach(v=>v.classList.toggle("active",v.id===`view-${name}`));
  navItems.forEach(n=>n.classList.toggle("active",n.dataset.view===name));
  breadcrumb.textContent=labels[name]||"品牌总览";
  document.querySelector(".sidebar").classList.remove("open");
  window.scrollTo({top:0,behavior:"smooth"});
}
navItems.forEach(item=>item.addEventListener("click",()=>showView(item.dataset.view)));
document.querySelectorAll("[data-view-link]").forEach(el=>el.addEventListener("click",()=>showView(el.dataset.viewLink)));
document.getElementById("mobileMenu").addEventListener("click",()=>document.querySelector(".sidebar").classList.toggle("open"));

const modal=document.getElementById("modal");
function openModal(title="创建监测任务",description="此界面为交互式前端演示。接入后端后，这里将创建真实监测任务。"){
  document.getElementById("modalTitle").textContent=title;
  document.getElementById("modalDescription").textContent=description;
  modal.classList.add("open");
}
function closeModal(){modal.classList.remove("open")}
document.getElementById("modalClose").addEventListener("click",closeModal);
document.getElementById("modalCancel").addEventListener("click",closeModal);
modal.addEventListener("click",e=>{if(e.target===modal)closeModal()});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closeModal()});
document.querySelectorAll('[data-action="new-sample"]').forEach(el=>el.addEventListener("click",()=>openModal()));
document.querySelectorAll('[data-action="add-prompt"]').forEach(el=>el.addEventListener("click",()=>openModal("添加监测问题","添加后可将问题纳入固定问题库，并在后续采样中重复追踪。")));
document.querySelectorAll('[data-action="generate-report"]').forEach(el=>el.addEventListener("click",()=>openModal("生成分析报告","报告将汇总品牌提及、平台差异、竞品表现和引用来源。当前为前端演示流程。")));
document.querySelectorAll('[data-action="detail"]').forEach(el=>el.addEventListener("click",()=>openModal("监测样本详情","接入真实数据后，这里将展示原始 AI 回答、命中品牌片段、引用链接和采样条件。")));
document.querySelectorAll('[data-action="download-demo"]').forEach(el=>el.addEventListener("click",()=>toast("演示模式：报告下载功能将在后端接入后启用。")));
document.querySelectorAll('[data-action="save-settings"]').forEach(el=>el.addEventListener("click",()=>toast("演示模式：设置尚未连接数据库。")));
document.getElementById("modalSubmit").addEventListener("click",()=>{
  const q=document.getElementById("modalQuestion").value.trim();
  if(!q){toast("请先填写监测问题");return}
  closeModal();document.getElementById("modalQuestion").value="";
  toast("演示任务已创建；真实采集功能将在后续版本接入。");
});
document.getElementById("dateFilter").addEventListener("change",e=>toast("已切换到最近 "+e.target.value+" 天视图（演示数据）"));
document.getElementById("trendRange").addEventListener("click",()=>toast("趋势时间范围选择将在后续版本开放"));
const search=document.getElementById("monitorSearch");
if(search)search.addEventListener("input",()=>{
  const q=search.value.toLowerCase();
  document.querySelectorAll("#monitorTable tbody tr").forEach(row=>row.style.display=row.innerText.toLowerCase().includes(q)?"":"none");
});
document.getElementById("workspaceButton").addEventListener("click",()=>toast("当前演示空间：Nova Industrial"));
