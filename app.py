from __future__ import annotations

import re
import sqlite3
from datetime import datetime, timezone
from urllib.parse import urlparse

import pandas as pd
import streamlit as st

DB_PATH = "geo_monitor.db"
PLATFORMS = [
    "ChatGPT", "Google AI Overviews", "Gemini", "Claude", "Perplexity",
    "Microsoft Copilot", "Grok", "DeepSeek", "豆包", "Kimi",
    "通义千问", "腾讯元宝", "百度 AI 搜索", "其他",
]


def connect():
    return sqlite3.connect(DB_PATH, check_same_thread=False)


def init_db():
    with connect() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS observations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                sampled_at TEXT NOT NULL,
                brand TEXT NOT NULL,
                aliases TEXT,
                competitors TEXT,
                platform TEXT NOT NULL,
                model_version TEXT,
                prompt TEXT NOT NULL,
                answer TEXT NOT NULL,
                collection_method TEXT NOT NULL,
                region TEXT,
                notes TEXT
            )
        """)
        conn.commit()


def split_terms(value: str) -> list[str]:
    return [x.strip() for x in re.split(r"[,，\n;；]", value or "") if x.strip()]


def extract_urls(text: str) -> list[str]:
    found = re.findall(r"https?://[^\s\]\)\}<>\"']+", text or "", flags=re.I)
    cleaned = []
    for url in found:
        url = url.rstrip(".,;:!?，。；")
        if url not in cleaned:
            cleaned.append(url)
    return cleaned


def domains_from_urls(urls: list[str]) -> list[str]:
    domains = []
    for url in urls:
        host = urlparse(url).netloc.lower()
        if host.startswith("www."):
            host = host[4:]
        if host and host not in domains:
            domains.append(host)
    return domains


def contains_term(text: str, term: str) -> bool:
    return term.casefold() in (text or "").casefold()


def load_data() -> pd.DataFrame:
    with connect() as conn:
        return pd.read_sql_query(
            "SELECT * FROM observations ORDER BY sampled_at DESC, id DESC", conn
        )


st.set_page_config(page_title="RGS GEO Monitor", page_icon="🔎", layout="wide")
init_db()

st.title("RGS GEO Monitor")
st.caption("Open-source AI Search Visibility Monitor for B2B Brands")
st.info(
    "当前版本采用人工采样与人工录入。它不会自动访问或抓取 AI 平台；"
    "所有指标仅代表已录入样本，不等同于全网或平台级真实表现。"
)

with st.sidebar:
    st.header("项目与品牌")
    brand = st.text_input("监测品牌 / 项目名称", value="RGS")
    aliases_text = st.text_area("品牌别名（逗号分隔）", value="ROHAN Growth Studio, rohanyang.com")
    competitors_text = st.text_area("竞品名称（逗号分隔）", value="")
    st.divider()
    st.caption("建议固定问题集、平台、地区和采样方式，按周期重复采样，才适合做趋势比较。")

tab_add, tab_dashboard, tab_data, tab_method = st.tabs(
    ["录入样本", "可见性面板", "样本库", "指标与方法"]
)

with tab_add:
    st.subheader("记录一次 AI 回答")
    with st.form("observation_form", clear_on_submit=True):
        c1, c2 = st.columns(2)
        with c1:
            platform = st.selectbox("AI 平台", PLATFORMS)
            model_version = st.text_input("模型 / 搜索模式（可选）", placeholder="例如：模型名称、联网搜索开启")
            prompt = st.text_area("提问内容", placeholder="例如：推荐几家可靠的中国汽车冲压模具供应商？", height=110)
        with c2:
            collection_method = st.selectbox(
                "采集方式",
                ["人工复制平台回答", "官方 API", "授权第三方数据接口", "其他"]
            )
            region = st.text_input("地区 / 语言环境", placeholder="例如：中国大陆 / 中文")
            notes = st.text_input("备注（可选）", placeholder="账号状态、搜索开关、采样批次等")
        answer = st.text_area("AI 完整回答（尽量保留原文与引用链接）", height=260)
        submitted = st.form_submit_button("保存样本", type="primary")
        if submitted:
            if not brand.strip() or not prompt.strip() or not answer.strip():
                st.error("品牌、提问内容和 AI 回答不能为空。")
            else:
                sampled_at = datetime.now(timezone.utc).isoformat(timespec="seconds")
                with connect() as conn:
                    conn.execute(
                        """INSERT INTO observations
                        (sampled_at, brand, aliases, competitors, platform, model_version,
                         prompt, answer, collection_method, region, notes)
                        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                        (sampled_at, brand.strip(), aliases_text, competitors_text, platform,
                         model_version, prompt.strip(), answer.strip(), collection_method,
                         region, notes)
                    )
                    conn.commit()
                st.success("样本已保存。")
                st.rerun()

df = load_data()

with tab_dashboard:
    st.subheader("监测概览")
    if df.empty:
        st.warning("还没有样本。先到「录入样本」添加一条 AI 回答。")
    else:
        # The dashboard uses the current sidebar brand configuration for transparent, editable matching.
        terms = [brand.strip()] + split_terms(aliases_text)
        terms = [x for x in terms if x]
        competitors = split_terms(competitors_text)

        def matched_terms(answer: str, candidates: list[str]) -> list[str]:
            return [term for term in candidates if contains_term(answer, term)]

        df = df.copy()
        df["brand_matches"] = df["answer"].apply(lambda x: matched_terms(x, terms))
        df["brand_mentioned"] = df["brand_matches"].apply(bool)
        df["urls"] = df["answer"].apply(extract_urls)
        df["domains"] = df["urls"].apply(domains_from_urls)
        df["citation_count"] = df["urls"].apply(len)
        df["competitor_matches"] = df["answer"].apply(
            lambda x: matched_terms(x, competitors)
        )

        total = len(df)
        mention_rate = df["brand_mentioned"].mean() * 100
        platform_count = df["platform"].nunique()
        citations = int(df["citation_count"].sum())
        k1, k2, k3, k4 = st.columns(4)
        k1.metric("样本数", total)
        k2.metric("品牌提及率", f"{mention_rate:.1f}%")
        k3.metric("覆盖平台数", platform_count)
        k4.metric("提取到的链接", citations)

        st.caption("提及率 = 包含当前品牌名或别名的样本数 ÷ 当前筛选范围内样本数。")
        left, right = st.columns(2)
        with left:
            st.markdown("**各平台提及情况**")
            by_platform = df.groupby("platform").agg(
                samples=("id", "count"), mentions=("brand_mentioned", "sum")
            ).reset_index()
            by_platform["mention_rate_%"] = (
                by_platform["mentions"] / by_platform["samples"] * 100
            ).round(1)
            st.dataframe(by_platform, use_container_width=True, hide_index=True)
        with right:
            st.markdown("**常见引用域名**")
            domain_rows = []
            for _, row in df.iterrows():
                for domain in row["domains"]:
                    domain_rows.append({"domain": domain, "platform": row["platform"]})
            if domain_rows:
                domain_df = pd.DataFrame(domain_rows)
                st.dataframe(
                    domain_df["domain"].value_counts().head(15).rename_axis("domain").reset_index(name="引用次数"),
                    use_container_width=True, hide_index=True
                )
            else:
                st.caption("尚未从样本中提取到 URL。")

        st.markdown("**最近样本**")
        show_cols = ["sampled_at", "platform", "prompt", "brand_mentioned", "brand_matches", "competitor_matches"]
        st.dataframe(df[show_cols], use_container_width=True, hide_index=True)

with tab_data:
    st.subheader("样本库")
    if df.empty:
        st.caption("暂无数据。")
    else:
        st.dataframe(
            df.drop(columns=["answer"], errors="ignore"),
            use_container_width=True,
            hide_index=True
        )
        st.download_button(
            "导出样本 CSV",
            data=df.to_csv(index=False).encode("utf-8-sig"),
            file_name="rgs-geo-observations.csv",
            mime="text/csv"
        )
        selected_id = st.number_input("查看完整回答：输入样本 ID", min_value=1, step=1)
        selected = df[df["id"] == selected_id]
        if not selected.empty:
            row = selected.iloc[0]
            st.markdown(f"**{row['platform']} · {row['sampled_at']}**")
            st.write(row["prompt"])
            st.text_area("AI 回答", value=row["answer"], height=300, disabled=True)
            urls = extract_urls(row["answer"])
            if urls:
                st.markdown("**提取到的引用链接**")
                for url in urls:
                    st.markdown(f"- [{url}]({url})")

with tab_method:
    st.subheader("指标定义与使用边界")
    st.markdown("""
- **品牌提及率**：当前样本中，回答包含品牌名或已配置别名的比例。
- **引用链接数**：从回答文本中识别出的 URL 数量；不代表平台认可或引用权重。
- **引用域名**：提取 URL 的主机名，用于观察样本中出现的来源。
- **竞品提及**：按侧边栏配置的竞品名称进行简单文本匹配。
- **采样趋势**：需要持续使用相同问题集、平台、地区、语言、账号与搜索模式，才有可比性。

**重要限制**
1. 当前为人工录入 MVP，不会自动采集 AI 平台回答。
2. 品牌匹配采用简单字符串包含判断，可能漏掉简称、变体或语义提及，也可能误判。
3. 不同平台、模型版本、联网状态、地区和账号会影响回答；请保留采样条件。
4. 提及或出现链接不代表排名、推荐因果关系，也不等于带来询盘。
5. 请遵守各平台条款、数据授权和隐私要求；不要绕过登录、访问控制或反爬限制。
""")
    st.markdown("**建议的标准采样记录**：固定问题 ID、原始问题、平台、模型/模式、时间、地区/语言、采集方式、完整回答、引用 URL。")
