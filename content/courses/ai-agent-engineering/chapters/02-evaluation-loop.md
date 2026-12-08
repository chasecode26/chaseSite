---
title: "第 2 章：评估闭环与回滚"
date: "2026-12-01"
description: "让提示词改动有据可依：同一评估集、同一指标、可回滚的版本。"
tags: ["AI", "评估"]
category: "course"
draft: false
---

## 先有评估集再改提示词

一个 100 条任务的评估集，覆盖正常路径、边界输入和已知的失败案例。每次改动跑同一套，指标变化才可归因。

```python title="eval/run.py" {5-8}
for case in cases:
    result = agent.run(case.input, config=version)
    score = judge(result.output, case.expected)
    results.append({"case": case.id, "score": score, "steps": result.steps})
```

## 三个核心指标

任务成功率、平均步数、单次成本。提示词变长常常让成功率微微上升、成本翻倍——没有成本指标就会误判为"改进"。

## 回滚是默认能力

提示词、工具定义、模型参数作为一个整体打版本号。发布时记录版本号，出现回退时切回上一版本，不需要重新调参。

## 验证方式

故意把提示词改短 30%，确认评估集能检测出成功率下降，并能在两分钟内切回上一版本。
