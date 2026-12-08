---
title: "RAG 分块策略：为什么按字数切分总是效果不好"
date: "2026-11-25"
description: "从语义边界、重叠窗口到元数据注入，拆解让检索命中率真正提升的分块方法。"
tags: ["AI", "RAG", "检索"]
category: "ai"
draft: false
---

## 问题的起点

一个企业知识库项目上线后，用户问"差旅报销的住宿标准是多少"，系统返回的是一段讲交通补贴的文字。文档里有答案，但检索没找到。根因不在向量模型，而在分块：按固定 512 字符切，把"住宿标准"那句话切到了上一块的尾部，且块内没有任何标题信息。

## 分块的三个层次

### 第一层：尊重文档结构

Markdown 天然带结构。优先按标题层级切，块的大小服从语义边界，而不是反过来。

```python title="chunking/structural.py" {5-8}
def split_by_heading(doc: str, max_chars: int = 800):
    sections = parse_markdown_sections(doc)  # 保留 h2/h3 路径
    for section in sections:
        if len(section.text) <= max_chars:
            yield section
        else:
            yield from split_paragraphs(section, max_chars)
```

关键点是每个 chunk 都带上它所在的标题路径，例如 `差旅制度 > 报销标准 > 住宿`。这一行元数据带来的提升，往往比换更大的向量模型明显。

### 第二层：重叠窗口别过量

相邻块保留 10% 到 15% 的重叠即可。重叠太高会让检索结果高度重复，重排模型也会困惑。

```python title="chunking/overlap.py"
def with_overlap(paragraphs, overlap_ratio=0.12):
    chunks = []
    for i, para in enumerate(paragraphs):
        prefix = paragraphs[i - 1][-int(len(para) * overlap_ratio):] if i else ""
        chunks.append(prefix + para)
    return chunks
```

### 第三层：为检索而重写

有些块本身不适合被检索——比如只有"参见第三章"的指代句。做法是为每个块生成一条**检索摘要**，存进元数据，用摘要参与向量化，原文用于回答。这是典型的"检索代理"思路。

## 用指标说话

我们用一个 120 条真实问题的测试集对比了三种方案：

| 方案 | Top-5 命中率 | 平均回答评分 |
| --- | --- | --- |
| 固定 512 字符 | 0.61 | 3.2 / 5 |
| 按标题切 + 标题路径 | 0.83 | 4.1 / 5 |
| 按标题切 + 检索摘要 | 0.89 | 4.4 / 5 |

> 评分由两位业务专家独立打标，取平均；命中率指正确答案所在 chunk 进入 Top-5 的比例。

## 一个容易被忽略的公式

评估检索质量时我们用 MRR（平均倒数排名）：

$$\text{MRR} = \frac{1}{|Q|} \sum_{i=1}^{|Q|} \frac{1}{\text{rank}_i}$$

它比准确率更敏感：正确答案从第 1 名掉到第 3 名，准确率可能不变，MRR 却明显下降。持续盯 MRR，能更早发现分块策略的退化。

## 结论

先按标题切，再补元数据，最后才考虑语义模型切分。工程上最有效的改动通常最朴素：把文档原有的结构信息别丢掉。
