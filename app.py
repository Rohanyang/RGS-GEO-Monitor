from __future__ import annotations

import re
from datetime import date, datetime, timedelta, timezone
from urllib.parse import urlparse

import pandas as pd
import streamlit as st

from db import (
    create_observation, create_project, create_prompt, delete_observation,
    get_observation, get_project, init_db, list_observations, list_projects,
    list_prompts, update_project, update_prompt,
    get_observation_review, list_observation_reviews, save_observation_review,
)

PLATFORMS = [
    "ChatGPT", "Google AI Overviews", "Gemini", "Claude", "Perplexity",
    "Microsoft Copilot", "Grok", "DeepSeek", "豆包", "Kimi",
    "通义千问", "腾讯元宝", "百度 AI 搜索", "其他",
]
NAV = ["总览", "AI 监测", "问题库", "竞品分析", "引用来源", "报告中心", "项目设置"]

st.set_page_config(
    page_title="RGS GEO Monitor",
    page_icon="◈",
    layout="wide",
    initial_sidebar_state="expanded",
)

CUSTOM_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap');
:root { --ink:#17243a; --muted:#738096; --line:#e7ebf1; --panel:#ffffff; --bg:#f6f8fb; --blue:#315efb; --teal:#0f9f91; }
html, body, [class*="css"] { font-family:'DM Sans',sans-serif; color:var(--ink); }
.stApp { background:var(--bg); }
.block-container { padding-top:1.65rem; padding-bottom:3rem; max-width:1500px; }
[data-testid="stSidebar"] { background:#111c31; border-right:1px solid #24314a; }
[data-testid="stSidebar"] * { color:#e7edf8 !important; }
[data-testid="stSidebar"] [data-testid="stSelectbox"] label { color:#aebbd0 !important; }
.brand-lockup { padding:8px 4px 24px 4px; }
.brand-mark { display:inline-flex; width:34px;height:34px;align-items:center;justify-content:center;border-radius:11px;background:#315efb;color:white;font-size:20px;font-weight:800;margin-right:10px; }
.brand-name { font-family:Manrope,sans-serif;font-weight:800;font-size:18px;letter-spacing:-.5px;color:#fff; }
.brand-sub { color:#91a0b8;font-size:10px;letter-spacing:1.8px;margin:8px 0 0 46px; }
.nav-label { color:#8190a8;font-size:10px;font-weight:700;letter-spacing:1.5px;margin:16px 0 8px 8px; }
.page-eyebrow { color:#315efb;font-size:11px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:7px; }
.page-title { font-family:Manrope,sans-serif;font-size:29px;font-weight:800;letter-spacing:-1px;color:#17243a;margin:0; }
.page-subtitle { color:#7a879a;font-size:13px;margin-top:6px;margin-bottom:22px; }
.metric-card { background:#fff;border:1px solid #e8edf3;border-radius:14px;padding:17px 18px;min-height:116px;box-shadow:0 2px 8px rgba(20,35,60,.025); }
.metric-label { color:#77849a;font-size:12px;font-weight:600; }
.metric-value { color:#17243a;font-family:Manrope,sans-serif;font-size:27px;font-weight:800;letter-spacing:-.7px;margin-top:9px; }
.metric-foot { color:#9aa5b5;font-size:11px;margin-top:3px; }
.section-head { font-family:Manrope,sans-serif;font-size:16px;font-weight:800;color:#1c2a40;margin:7px 0 12px 0; }
.panel { background:#fff;border:1px solid #e8edf3;border-radius:14px;padding:18px 20px; }
.pill { display:inline-block;border-radius:30px;padding:4px 9px;background:#eef2ff;color:#315efb;font-size:10px;font-weight:700; }
.muted { color:#8491a4;font-size:12px; }
div[data-testid="stMetric"] { background:white;border:1px solid #e8edf3;padding:14px 16px;border-radius:13px; }
div[data-testid="stMetricLabel"] { color:#758299; }
.stButton>button[kind="primary"] { background:#315efb;border-color:#315efb;border-radius:9px;font-weight:700; }
.stButton>button { border-radius:9px; }
div[data-testid="stForm"] { background:white;border:1px solid #e8edf3;border-radius:14px;padding:18px; }
div[data-testid="stDataFrame"] { border:1px solid #e8edf3;border-radius:10px;overflow:hidden; }
hr { border-color:#e8edf3; }
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)
init_db()


def terms(value: str) -> list[str]:
    return [x.strip() for x in re.split(r"[,，;；\n]", value or "") if x.strip()]


def extract_urls(text: str) -> list[str]:
    urls = re.findall(r"https?://[^\s\]\)\}<>\"']+", text or "", flags=re.I)
    result = []
    for url in urls:
        url = url.rstrip(".,;:!?，。；")
        if url not in result:
            result.append(url)
    return result


def host(url: str) -> str:
    value = urlparse(url).netloc.lower()
    return value[4:] if value.startswith("www.") else value


def match_terms(text: str, candidates: list[str]) -> list[str]:
    lowered = (text or "").casefold()
    return [x for x in candidates if x.casefold() in lowered]


def prepare_data(rows: list[dict], project: dict) -> pd.DataFrame:
    if not rows:
        return pd.DataFrame()
    df = pd.DataFrame(rows)
    brand_terms = [project["name"]] + terms(project.get("aliases", ""))
    competitor_terms = terms(project.get("competitors", ""))
    df["brand_matches"] = df["answer"].apply(lambda x: match_terms(x, brand_terms))
    df["mentioned"] = df["brand_matches"].apply(bool)
    df["competitor_matches"] = df["answer"].apply(lambda x: match_terms(x, competitor_terms))
    df["urls"] = df["answer"].apply(extract_urls)
    df["domains"] = df["urls"].apply(lambda xs: list(dict.fromkeys(host(x) for x in xs if host(x))))
    df["citation_count"] = df["urls"].apply(len)
    df["sample_date"] = pd.to_datetime(df["sampled_at"], errors="coerce", utc=True).dt.date
    return df


def page_header(eyebrow: str, title: str, subtitle: str):
    st.markdown(
        f'<div class="page-eyebrow">{eyebrow}</div><div class="page-title">{title}</div>'
        f'<div class="page-subtitle">{subtitle}</div>',
        unsafe_allow_html=True,
    )


def metric_card(label: str, value: str, foot: str):
    st.markdown(
        f'<div class="metric-card"><div class="metric-label">{label}</div>'
        f'<div class="metric-value">{value}</div><div class="metric-foot">{foot}</div></div>',
        unsafe_allow_html=True,
    )


def empty_state(title: str, description: str):
    st.markdown(
        f'<div class="panel" style="text-align:center;padding:42px 20px">'
        f'<div style="font-size:28px;margin-bottom:12px">◌</div>'
        f'<div style="font-weight:800;font-size:16px;color:#26364e">{title}</div>'
        f'<div class="muted" style="margin-top:7px">{description}</div></div>',
        unsafe_allow_html=True,
    )


# Sidebar / workspace
with st.sidebar:
    st.markdown(
        '<div class="brand-lockup"><span class="brand-mark">R</span>'
        '<span class="brand-name">RGS Monitor</span>'
        '<div class="brand-sub">AI SEARCH INTELLIGENCE</div></div>',
        unsafe_allow_html=True,
    )
    st.markdown('<div class="nav-label">WORKSPACE</div>', unsafe_allow_html=True)
    projects = list_projects()
    project_names = {p["name"]: p for p in projects}
    if not projects:
        st.warning("请先创建项目")
        st.stop()
    selected_name = st.selectbox("当前项目", list(project_names.keys()), label_visibility="collapsed")
    project = project_names[selected_name]
    st.markdown('<div class="nav-label">PRODUCT</div>', unsafe_allow_html=True)
    page = st.radio("主导航", NAV, label_visibility="collapsed")
    st.divider()
    st.markdown("**RGS GEO Monitor**")
    st.caption("Local workspace · MVP")
    st.caption("数据保存在当前设备的 SQLite 数据库中。")

all_rows = list_observations(project["id"])
df_all = prepare_data(all_rows, project)
with st.sidebar:
    st.markdown('<div class="nav-label">FILTERS</div>', unsafe_allow_html=True)
    date_range = st.selectbox("时间范围", ["全部时间", "近 7 天", "近 30 天", "近 90 天"])
    platform_filter = st.multiselect("AI 平台", PLATFORMS, default=[])
if not df_all.empty:
    filtered = df_all.copy()
    days = {"近 7 天": 7, "近 30 天": 30, "近 90 天": 90}.get(date_range)
    if days:
        cutoff = date.today() - timedelta(days=days)
        filtered = filtered[filtered["sample_date"] >= cutoff]
    if platform_filter:
        filtered = filtered[filtered["platform"].isin(platform_filter)]
else:
    filtered = df_all

# Main header action
left, right = st.columns([7, 1.5])
with left:
    st.caption(f"WORKSPACE  /  {project['name'].upper()}  /  {page.upper()}")
with right:
    if st.button("＋ 录入样本", type="primary", use_container_width=True):
        st.session_state["open_capture"] = True
        page = "AI 监测"
if st.session_state.pop("open_capture", False):
    page = "AI 监测"

if page == "总览":
    page_header("OVERVIEW", "品牌可见性总览", "追踪品牌在主流 AI 搜索与问答平台中的出现情况。")
    if filtered.empty:
        empty_state("还没有监测数据", "先添加一条 AI 回答样本，仪表盘就会开始呈现品牌表现。")
        if st.button("录入第一条样本", type="primary"):
            st.session_state["open_capture"] = True
            st.session_state["page"] = "AI 监测"
            st.rerun()
    else:
        count = len(filtered)
        mention_rate = filtered["mentioned"].mean() * 100
        total_citations = int(filtered["citation_count"].sum())
        unique_domains = len({d for items in filtered["domains"] for d in items})
        cols = st.columns(4)
        metrics = [
            ("监测样本", f"{count:,}", "当前筛选条件下的回答数"),
            ("品牌提及率", f"{mention_rate:.1f}%", "回答中出现品牌或别名的比例"),
            ("引用链接", f"{total_citations:,}", "从回答正文识别的 URL"),
            ("引用域名", f"{unique_domains:,}", "去重后的来源网站数量"),
        ]
        for col, (label, value, foot) in zip(cols, metrics):
            with col:
                metric_card(label, value, foot)
        st.markdown('<div class="section-head">可见性趋势</div>', unsafe_allow_html=True)
        trend = filtered.copy()
        trend["day"] = pd.to_datetime(trend["sampled_at"], utc=True).dt.strftime("%Y-%m-%d")
        daily = trend.groupby("day").agg(samples=("id", "count"), mentions=("mentioned", "sum")).reset_index()
        daily["提及率 (%)"] = (daily["mentions"] / daily["samples"] * 100).round(1)
        st.line_chart(daily.set_index("day")[["提及率 (%)"]], height=230)
        c1, c2 = st.columns(2)
        with c1:
            st.markdown('<div class="section-head">平台表现</div>', unsafe_allow_html=True)
            platform_data = filtered.groupby("platform").agg(
                样本数=("id", "count"), 提及数=("mentioned", "sum")
            ).reset_index()
            platform_data["提及率"] = (platform_data["提及数"] / platform_data["样本数"] * 100).round(1)
            st.dataframe(platform_data.sort_values("提及率", ascending=False), hide_index=True, use_container_width=True)
        with c2:
            st.markdown('<div class="section-head">最近监测记录</div>', unsafe_allow_html=True)
            recent = filtered[["sampled_at", "platform", "prompt", "mentioned"]].head(6)
            st.dataframe(recent, hide_index=True, use_container_width=True)
        st.caption("说明：所有指标基于当前项目中已保存的样本，不代表平台整体推荐率或真实市场份额。")

elif page == "AI 监测":
    page_header("AI MONITORING", "AI 回答监测", "统一管理不同平台、不同问题和不同采样批次的回答证据。")
    if st.button("＋ 新增回答样本", type="primary"):
        st.session_state["show_capture"] = not st.session_state.get("show_capture", False)
    if st.session_state.get("show_capture", False):
        prompts = list_prompts(project["id"], active_only=True)
        with st.form("capture_form", clear_on_submit=True):
            a, b = st.columns(2)
            with a:
                platform = st.selectbox("AI 平台", PLATFORMS)
                prompt_choice = st.selectbox("关联问题库问题（可选）", ["不关联"] + [f'{p["id"]} · {p["question"][:70]}' for p in prompts])
                model_version = st.text_input("模型 / 搜索模式", placeholder="例如：联网搜索开启、模型版本")
                region = st.text_input("地区 / 语言", placeholder="中国大陆 / 中文")
            with b:
                collection_method = st.selectbox("采集方式", ["人工复制平台回答", "官方 API", "授权第三方数据接口", "其他"])
                sampled_at = st.date_input("采样日期", value=date.today())
                batch_name = st.text_input("采样批次", placeholder="例如：2026-W50 周度复测")
                notes = st.text_input("备注")
            prompt_text = st.text_area("原始提问", height=90)
            answer_text = st.text_area("AI 完整回答", height=240)
            save = st.form_submit_button("保存监测记录", type="primary")
            if save:
                if not prompt_text.strip() or not answer_text.strip():
                    st.error("原始提问和回答内容为必填项。")
                else:
                    prompt_id = None if prompt_choice == "不关联" else int(prompt_choice.split(" · ", 1)[0])
                    timestamp = datetime.combine(sampled_at, datetime.min.time(), tzinfo=timezone.utc).isoformat(timespec="seconds")
                    create_observation({
                        "project_id": project["id"], "prompt_id": prompt_id,
                        "sampled_at": timestamp, "platform": platform,
                        "model_version": model_version, "prompt": prompt_text,
                        "answer": answer_text, "collection_method": collection_method,
                        "region": region, "batch_name": batch_name, "notes": notes,
                    })
                    st.success("样本已保存。")
                    st.session_state["show_capture"] = False
                    st.rerun()
    if filtered.empty:
        empty_state("暂无样本记录", "保存 AI 平台回答后，可以在这里检索、筛选和复核原始证据。")
    else:
        search = st.text_input("搜索问题或回答", placeholder="输入关键词搜索…")
        view = filtered.copy()
        if search:
            mask = view["prompt"].str.contains(search, case=False, na=False) | view["answer"].str.contains(search, case=False, na=False)
            view = view[mask]
        st.caption(f"共 {len(view)} 条记录")
        st.dataframe(
            view[["id", "sampled_at", "platform", "model_version", "prompt", "mentioned", "citation_count", "collection_method"]],
            use_container_width=True, hide_index=True
        )
        ids = view["id"].tolist()
        if ids:
            chosen_id = st.selectbox("查看原始回答", ids, format_func=lambda x: f"#{x} · {view.loc[view.id == x, 'platform'].iloc[0]} · {view.loc[view.id == x, 'prompt'].iloc[0][:55]}")
            item = get_observation(chosen_id)
            if item:
                with st.expander("查看完整采样证据", expanded=True):
                    st.markdown(f"**原始问题**\n\n{item['prompt']}")
                    st.markdown(f"**完整回答**\n\n{item['answer']}")
                    st.caption(f"采集方式：{item['collection_method']} · 模型/模式：{item['model_version']} · 地区：{item['region']} · 批次：{item['batch_name']}")
                    if st.button("删除此样本", key=f"del_{chosen_id}"):
                        delete_observation(chosen_id)
                        st.rerun()

elif page == "问题库":
    page_header("PROMPT LIBRARY", "问题库", "按搜索意图、语言和优先级管理监测问题，并保持不同周期的采样口径一致。")
    with st.expander("＋ 添加监测问题", expanded=False):
        with st.form("prompt_form", clear_on_submit=True):
            question = st.text_area("问题内容", placeholder="例如：Which Chinese manufacturers specialize in precision automotive stamping dies?")
            category = st.selectbox("问题意图", ["品牌认知", "品类推荐", "供应商筛选", "产品能力", "竞品比较", "采购决策", "其他"])
            language = st.selectbox("语言", ["中文", "English", "其他"])
            priority = st.selectbox("优先级", ["高", "中", "低"])
            if st.form_submit_button("保存问题", type="primary"):
                if question.strip():
                    create_prompt(project["id"], question.strip(), category, language, priority)
                    st.success("问题已添加。")
                    st.rerun()
                else:
                    st.error("请先填写问题内容。")

    prompt_rows = list_prompts(project["id"])
    if prompt_rows:
        prompt_df = pd.DataFrame(prompt_rows)
        f1, f2, f3 = st.columns([2, 1, 1])
        with f1:
            prompt_search = st.text_input("搜索问题", placeholder="输入关键词…")
        with f2:
            intent_filter = st.selectbox("意图", ["全部"] + sorted(prompt_df["category"].dropna().unique().tolist()))
        with f3:
            status_filter = st.selectbox("状态", ["全部", "监测中", "已停用"])
        filtered_prompts = prompt_df.copy()
        if prompt_search:
            filtered_prompts = filtered_prompts[filtered_prompts["question"].str.contains(prompt_search, case=False, na=False)]
        if intent_filter != "全部":
            filtered_prompts = filtered_prompts[filtered_prompts["category"] == intent_filter]
        if status_filter != "全部":
            active_value = 1 if status_filter == "监测中" else 0
            filtered_prompts = filtered_prompts[filtered_prompts["active"] == active_value]
        st.caption(f"当前项目共 {len(prompt_rows)} 个问题 · 筛选后显示 {len(filtered_prompts)} 个")
        st.dataframe(
            filtered_prompts[["id", "question", "category", "language", "priority", "active", "created_at"]].rename(
                columns={"id":"ID", "question":"监测问题", "category":"搜索意图", "language":"语言", "priority":"优先级", "active":"启用状态", "created_at":"创建时间"}
            ),
            use_container_width=True, hide_index=True
        )
        st.markdown('<div class="section-head">编辑问题</div>', unsafe_allow_html=True)
        prompt_lookup = {f'#{p["id"]} · {p["question"][:65]}': p for p in prompt_rows}
        selected_prompt_label = st.selectbox("选择需要编辑的问题", list(prompt_lookup.keys()))
        selected_prompt = prompt_lookup[selected_prompt_label]
        with st.form("edit_prompt_form"):
            edited_question = st.text_area("问题内容", value=selected_prompt["question"])
            c1, c2, c3 = st.columns(3)
            with c1:
                edited_category = st.selectbox("搜索意图", ["品牌认知", "品类推荐", "供应商筛选", "产品能力", "竞品比较", "采购决策", "其他"], index=["品牌认知", "品类推荐", "供应商筛选", "产品能力", "竞品比较", "采购决策", "其他"].index(selected_prompt["category"]) if selected_prompt["category"] in ["品牌认知", "品类推荐", "供应商筛选", "产品能力", "竞品比较", "采购决策", "其他"] else 6)
            with c2:
                edited_language = st.selectbox("语言", ["中文", "English", "其他"], index=["中文", "English", "其他"].index(selected_prompt["language"]) if selected_prompt["language"] in ["中文", "English", "其他"] else 0)
            with c3:
                edited_priority = st.selectbox("优先级", ["高", "中", "低"], index=["高", "中", "低"].index(selected_prompt["priority"]) if selected_prompt["priority"] in ["高", "中", "低"] else 1)
            edited_active = st.checkbox("加入后续监测问题集合", value=bool(selected_prompt["active"]))
            if st.form_submit_button("保存修改", type="primary"):
                if edited_question.strip():
                    update_prompt(selected_prompt["id"], {
                        "question": edited_question.strip(), "category": edited_category,
                        "language": edited_language, "priority": edited_priority,
                        "active": int(edited_active),
                    })
                    st.success("问题信息已更新。")
                    st.rerun()
                else:
                    st.error("问题内容不能为空。")
        st.caption("停用的问题会保留历史记录，但不会出现在新增回答样本的关联问题选项中。")
    else:
        empty_state("问题库还是空的", "建议先建立 20–50 个真实采购者会问的问题，再按意图分类。")
    st.caption("批量自动向各 AI 平台提问仍需接入官方或授权采集接口；当前版本只负责问题管理和人工样本关联。")

elif page == "证据审核":
    page_header("EVIDENCE REVIEW", "AI 回答证据审核", "机器先提取可核对线索，分析人员再确认品牌语境与事实准确性。")

    if filtered.empty:
        empty_state("暂无可审核样本", "先在「AI 监测」录入 AI 平台原始回答，再回来进行证据审核。")
    else:
        review_rows = list_observation_reviews(project["id"])
        review_map = {r["observation_id"]: r for r in review_rows}
        reviewed_ids = set(review_map)
        pending_count = len([x for x in filtered["id"].tolist() if x not in reviewed_ids])
        c1, c2, c3 = st.columns(3)
        with c1:
            metric_card("当前样本", str(len(filtered)), "受左侧时间与平台筛选影响")
        with c2:
            metric_card("已审核", str(len([x for x in filtered["id"].tolist() if x in reviewed_ids])), "已保存人工审核结论")
        with c3:
            metric_card("待审核", str(pending_count), "尚未完成审核的样本")

        st.markdown('<div class="section-head">自动提取线索</div>', unsafe_allow_html=True)
        st.caption("以下为规则匹配结果，仅用于辅助定位，不代表语义理解或事实核验结论。")
        ids = filtered["id"].tolist()
        chosen_id = st.selectbox(
            "选择一条回答证据",
            ids,
            format_func=lambda x: f'#{x} · {filtered.loc[filtered.id == x, "platform"].iloc[0]} · {filtered.loc[filtered.id == x, "prompt"].iloc[0][:72]}'
        )
        item = get_observation(chosen_id)
        current_review = get_observation_review(chosen_id) or {}
        if item:
            brand_terms = [project["name"]] + terms(project.get("aliases", ""))
            competitor_terms = terms(project.get("competitors", ""))
            brand_hits = match_terms(item["answer"], brand_terms)
            competitor_hits = match_terms(item["answer"], competitor_terms)
            answer_urls = extract_urls(item["answer"])
            signals = []
            signals.append("命中品牌词：" + ("、".join(brand_hits) if brand_hits else "未检测到"))
            signals.append("命中竞品词：" + ("、".join(competitor_hits) if competitor_hits else "未检测到"))
            signals.append(f"提取 URL：{len(answer_urls)} 条")
            st.info(" · ".join(signals))
            with st.expander("原始问题与回答（审核依据）", expanded=True):
                st.markdown("**原始问题**")
                st.write(item["prompt"])
                st.markdown("**AI 完整回答**")
                st.text_area("原始回答（只读）", value=item["answer"], height=250, disabled=True, key=f"evidence_answer_{chosen_id}")
                st.caption(f'平台：{item["platform"]} · 采样时间：{item["sampled_at"]} · 采集方式：{item["collection_method"]} · 模型/模式：{item["model_version"] or "未填写"} · 地区：{item["region"] or "未填写"}')
                if answer_urls:
                    st.markdown("**检测到的引用 URL**")
                    for url in answer_urls:
                        st.markdown(f"- [{host(url)}]({url})")

            st.markdown('<div class="section-head">人工审核结论</div>', unsafe_allow_html=True)
            with st.form(f"review_form_{chosen_id}"):
                brand_status_options = ["未提及", "准确提及", "错误提及", "语境不明确"]
                factual_status_options = ["未核验", "核验准确", "发现事实错误", "信息不足"]
                competitor_options = ["未出现竞品", "竞品被提及", "竞品获得优先推荐", "需要进一步判断"]
                issue_options = ["无明显问题", "品牌信息错误", "产品参数错误", "能力/资质夸大", "竞品占位", "引用来源不可靠", "其他"]
                def selected_index(options, value, default=0):
                    return options.index(value) if value in options else default
                a, b = st.columns(2)
                with a:
                    brand_status = st.selectbox("品牌提及判断", brand_status_options, index=selected_index(brand_status_options, current_review.get("brand_status")))
                    factual_status = st.selectbox("事实准确性", factual_status_options, index=selected_index(factual_status_options, current_review.get("factual_status")))
                with b:
                    competitor_context = st.selectbox("竞品呈现情况", competitor_options, index=selected_index(competitor_options, current_review.get("competitor_context")))
                    issue_type = st.selectbox("主要问题标签", issue_options, index=selected_index(issue_options, current_review.get("issue_type")))
                reviewer = st.text_input("审核人 / 负责人", value=current_review.get("reviewer", ""))
                notes = st.text_area("审核备注与证据说明", value=current_review.get("notes", ""), height=110, placeholder="记录错误表述、对应事实依据、需要补充的产品资料或后续优化建议。")
                if st.form_submit_button("保存审核结论", type="primary"):
                    save_observation_review(chosen_id, {
                        "brand_status": brand_status, "factual_status": factual_status,
                        "competitor_context": competitor_context, "issue_type": issue_type,
                        "reviewer": reviewer.strip(), "notes": notes.strip(),
                    })
                    st.success("审核结论已保存，并与原始回答样本关联。")
                    st.rerun()

        if review_rows:
            st.markdown('<div class="section-head">审核记录</div>', unsafe_allow_html=True)
            summary_rows = []
            for record in review_rows:
                if record["observation_id"] in set(filtered["id"].tolist()):
                    summary_rows.append({
                        "样本 ID": record["observation_id"], "审核时间": record["reviewed_at"],
                        "品牌提及": record["brand_status"], "事实准确性": record["factual_status"],
                        "竞品呈现": record["competitor_context"], "问题标签": record["issue_type"],
                        "审核人": record["reviewer"],
                    })
            if summary_rows:
                st.dataframe(pd.DataFrame(summary_rows), use_container_width=True, hide_index=True)
                st.download_button(
                    "导出审核记录 CSV",
                    pd.DataFrame(summary_rows).to_csv(index=False).encode("utf-8-sig"),
                    "rgs-geo-review-log.csv", "text/csv"
                )
    st.caption("审核结论是人工判断记录；系统不会仅凭关键词命中自动宣称品牌事实正确或错误。")

elif page == "竞品分析":
    page_header("COMPETITIVE INTELLIGENCE", "竞品可见性", "观察品牌与竞争对手在同一批 AI 回答中的出现情况。")
    competitors = terms(project.get("competitors", ""))
    if filtered.empty:
        empty_state("暂无可分析样本", "先采集同一组问题在不同 AI 平台的回答。")
    elif not competitors:
        st.warning("尚未配置竞品。请到「项目设置」添加竞争对手名称或别名。")
    else:
        rows = []
        brand_names = [project["name"]] + terms(project.get("aliases", ""))
        for name in brand_names[:1] + competitors:
            matches = filtered["answer"].apply(lambda x: match_terms(x, [name])).apply(bool)
            rows.append({"品牌 / 竞品": name, "出现样本": int(matches.sum()), "样本覆盖率": round(matches.mean() * 100, 1)})
        comp_df = pd.DataFrame(rows).sort_values("样本覆盖率", ascending=False)
        st.dataframe(comp_df, use_container_width=True, hide_index=True)
        st.bar_chart(comp_df.set_index("品牌 / 竞品")["样本覆盖率"], height=260)
        st.caption("竞品覆盖率按字面匹配计算。建议为每个竞品补充常见英文名、缩写和品牌别名。")

elif page == "引用来源":
    page_header("SOURCE INTELLIGENCE", "引用来源", "识别 AI 回答中出现的外部链接，追踪常见引用域名。")
    source_rows = []
    for _, row in filtered.iterrows():
        for url in row["urls"]:
            source_rows.append({
                "域名": host(url), "URL": url, "平台": row["platform"],
                "采样时间": row["sampled_at"], "关联问题": row["prompt"], "品牌被提及": row["mentioned"]
            })
    if not source_rows:
        empty_state("还没有引用来源", "当保存的 AI 回答包含 URL 时，系统会自动提取并汇总。")
    else:
        sources = pd.DataFrame(source_rows)
        domains = sources.groupby("域名").agg(引用次数=("URL", "count"), 覆盖平台=("平台", "nunique")).reset_index().sort_values("引用次数", ascending=False)
        a, b = st.columns(2)
        with a:
            metric_card("引用 URL", str(len(sources)), "当前筛选范围内")
        with b:
            metric_card("独立域名", str(sources["域名"].nunique()), "去重后的来源站点")
        st.markdown('<div class="section-head">高频引用域名</div>', unsafe_allow_html=True)
        st.dataframe(domains, use_container_width=True, hide_index=True)
        st.markdown('<div class="section-head">引用明细</div>', unsafe_allow_html=True)
        st.dataframe(sources, use_container_width=True, hide_index=True)
        st.download_button("导出引用来源 CSV", sources.to_csv(index=False).encode("utf-8-sig"), "rgs-geo-sources.csv", "text/csv")

elif page == "报告中心":
    page_header("REPORT CENTER", "报告中心", "将监测结果整理为可复核、可分享的数据文件。")
    if filtered.empty:
        empty_state("暂无报告数据", "添加监测样本后即可生成 CSV 数据报告。")
    else:
        report = filtered.copy()
        st.markdown('<div class="section-head">本次报告摘要</div>', unsafe_allow_html=True)
        st.write({
            "项目": project["name"],
            "样本数量": int(len(report)),
            "品牌提及率 (%)": round(report["mentioned"].mean() * 100, 1),
            "引用 URL 数": int(report["citation_count"].sum()),
            "覆盖 AI 平台": int(report["platform"].nunique()),
        })
        st.download_button("下载完整监测报告 CSV", report.drop(columns=["urls", "domains"], errors="ignore").to_csv(index=False).encode("utf-8-sig"), "rgs-geo-report.csv", "text/csv", type="primary")
        st.download_button("下载原始回答证据 JSON", pd.DataFrame(all_rows).to_json(orient="records", force_ascii=False, indent=2), "rgs-geo-evidence.json", "application/json")
        st.caption("当前导出为数据报告，不是带品牌视觉的 PDF 客户报告；PDF 模板将在后续版本加入。")

elif page == "项目设置":
    page_header("WORKSPACE SETTINGS", "项目设置", "维护品牌资料、别名和竞品名单，这些信息会用于样本分析。")
    with st.form("project_settings"):
        name = st.text_input("项目 / 品牌名称", value=project["name"])
        website = st.text_input("官方网站", value=project.get("website", ""))
        aliases = st.text_area("品牌别名（逗号分隔）", value=project.get("aliases", ""))
        competitors = st.text_area("竞品名称（逗号分隔）", value=project.get("competitors", ""))
        description = st.text_area("品牌简介", value=project.get("description", ""))
        if st.form_submit_button("保存项目设置", type="primary"):
            if name.strip():
                update_project(project["id"], {
                    "name": name.strip(), "website": website.strip(),
                    "aliases": aliases, "competitors": competitors,
                    "description": description,
                })
                st.success("项目设置已保存。")
                st.rerun()
    st.divider()
    st.markdown("**创建新项目**")
    with st.form("new_project"):
        new_name = st.text_input("新项目名称")
        if st.form_submit_button("创建项目"):
            if new_name.strip():
                create_project(new_name.strip())
                st.success("新项目已创建。")
                st.rerun()

st.divider()
st.caption("RGS GEO Monitor · Open-source MVP · Sample-based metrics, not platform-wide rankings.")
