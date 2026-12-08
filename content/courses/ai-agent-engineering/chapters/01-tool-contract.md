---
title: "第 1 章：工具契约与输出校验"
date: "2026-11-20"
description: "用 JSON Schema 约束工具调用，把模型输出当成不可信输入处理。"
tags: ["AI", "Agent"]
category: "course"
draft: false
---

## 工具不是函数注释

只写一段自然语言描述，模型会按自己的理解填参数。生产系统里应当把参数约束显式化：

```python title="agent/tools/search.py" {4-9}
TOOL_SCHEMA = {
    "name": "search_docs",
    "parameters": {
        "type": "object",
        "properties": {
            "query": {"type": "string", "minLength": 2, "maxLength": 100},
            "category": {"enum": ["go", "ai", "arch"]},
        },
        "required": ["query"],
        "additionalProperties": False,
    },
}
```

## 校验失败也要给模型反馈

不要把校验异常直接抛给用户。把错误结构化回传给模型，让它有机会修正：

```python title="agent/runtime.py"
if not valid:
    return ToolResult(ok=False, error="query 长度不足 2，请补全关键词后重试")
```

## 验证方式

构造 20 条恶意或畸形参数，确认全部在执行层被拦下，没有一条触达真实业务接口。
