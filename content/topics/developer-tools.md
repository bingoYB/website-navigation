---
title: 开发者在线工具：正则测试、JSON 格式化、cron 和接口调试
description: 写正则用 regex101，看懂 JSON 用 JSON Crack，算 cron 时间用 crontab guru，调接口用 Hoppscotch。这份清单按开发中的具体任务整理免安装的小工具，附各语言正则写法差异和三种 cron 格式对照，并说明哪些数据不能往网页里粘贴。
category: dev
updated: 2026-12-25
sections:
  - heading: 正则表达式
    sites:
      - url: https://regex101.com/
        note: 逐段解释表达式，还能单步查看匹配过程和生成代码；先在左侧选对语言，Python 和 JavaScript 的结果仍可能与真实环境有细微差别。
      - url: https://regexlearn.com/
        note: 从零学正则，中文分步练习，一次只讲一个符号；学完基础语法就够日常用，不适合拿来调试线上表达式。
      - url: https://jex.im/regulex/
        note: 把 JavaScript 正则画成铁路图，看别人写的长表达式或在评审里解释逻辑时很直观，可以导出图片。
  - heading: JSON 和数据转换
    sites:
      - url: https://jsoncrack.com/
        note: 把层级很深的 JSON、YAML 画成树状图，适合第一次看陌生接口的返回；数据在本机处理，开源，另有付费版。
      - url: http://www.bejson.com/
        note: 中文界面，校验、格式化、压缩和转实体类都有，报错会指出位置；页面上的功能很多，第一次用要找一下入口。
      - url: https://app.quicktype.io/
        note: 粘贴一段 JSON，生成 TypeScript、Go、Java 等二十多种语言的类型代码；样例越完整，可选字段判断得越准。
      - url: https://tableconvert.com/zh-cn/
        note: Excel、CSV、Markdown、SQL 等三十多种表格格式互转，写文档时把表格转成 Markdown 特别省事，有中文界面。
  - heading: 定时任务、命令和接口
    sites:
      - url: https://crontab.guru/
        note: 输入五段 cron 表达式，立刻显示下一次什么时候运行；只支持 Linux 的五段格式，英文界面。
      - url: https://explainshell.com/
        note: 粘贴一条 Shell 命令，按参数逐段对应到手册说明；从网上复制命令之前，先用它看清楚每个参数。
      - url: https://hoppscotch.io/
        note: 在网页里发 REST、GraphQL 和 WebSocket 请求，开源、免安装；请求本机或跨域接口时，要装它的浏览器扩展或本地代理。
  - heading: 综合工具箱
    sites:
      - url: https://it-tools.tech/
        note: 哈希、JWT 解析、Base64、二维码、chmod 计算等几十个小工具放在一起，开源，可以部署到公司内网。
      - url: https://tool.lu/
        note: 中文工具箱，代码格式化、curl 转代码、时间戳等都有，偶尔需要一个冷门小工具时先来这里找。
faq:
  - q: 正则在 regex101 里能匹配，放进代码里却不行？
    a: 先看左侧选的语言对不对，再看转义。写在普通字符串里时，反斜杠要写两遍，比如 Java 里的 \d 要写成 "\\d"。Go 不支持环视和反向引用，要改写表达式。
  - q: cron 表达式里 */7 是每 7 分钟运行一次吗？
    a: 不完全是。它表示 0、7、14 到 56 分运行，56 分之后下一次是整点，间隔只有 4 分钟。要严格固定间隔，应该由程序自己计时，或者选 60 的约数。
  - q: JSON 里能写注释吗？
    a: 标准 JSON 不支持注释，也不允许末尾多一个逗号。配置文件想写注释，可以用 JSONC、YAML 或 TOML，前提是读取它的程序支持。
  - q: Postman 太重，有没有网页版替代？
    a: 临时调一个接口用 Hoppscotch 就够。需要团队共享大量用例、自动化测试时，桌面客户端仍然更合适。
related:
  - frontend-docs
  - algorithm-practice
  - ai-tools
---

## 粘贴之前先看是什么数据

在线工具最大的风险不是功能，而是顺手把生产数据贴了进去。下面几类不要粘贴到任何网页：

- 带有 `Authorization`、`Cookie` 或密钥的完整请求，先删掉这些字段。
- 没过期的 JWT。它解码后就是明文，别人拿到原文可以直接冒用。
- 含手机号、姓名、订单的真实返回，换成假数据再贴。

公司有要求时，把 IT-Tools 部署到内网，或者用编辑器插件完成同样的事。

## 各语言正则的差异

从 Stack Overflow 复制的正则经常在另一种语言里报错，多数是下面三项不同：

| 语言 | 命名分组 | 环视 | 反向引用 |
| --- | --- | --- | --- |
| JavaScript | `(?<name>…)` | 支持 | 支持 |
| Python | `(?P<name>…)` | 支持，后行断言必须定长 | 支持 |
| Java | `(?<name>…)` | 支持 | 支持 |
| Go | `(?P<name>…)`、`(?<name>…)` | 不支持 | 不支持 |

Go 放弃环视是有原因的：它保证匹配时间与文本长度成正比。其他语言写出嵌套的 `(a+)+` 时，一段特殊输入就能让服务卡住，处理用户输入时要格外小心。

## 三种 cron 写法别混用

| 用在哪里 | 段数 | 每天早上 8 点 | 注意 |
| --- | --- | --- | --- |
| Linux crontab | 5 段 | `0 8 * * *` | 按服务器时区 |
| GitHub Actions | 5 段 | `0 0 * * *` | 默认按 UTC，北京时间 8 点要写成 0 点；也可以另外指定时区 |
| Quartz（Java） | 6 或 7 段 | `0 0 8 * * ?` | 最前面多一段秒，星期从周日算 1 |

把 Quartz 表达式贴进 crontab guru 会报错，或者被理解成完全不同的时间。GitHub Actions 在整点任务多，可能延迟，避开整点更稳。

查语法和兼容性可以看[前端开发文档](/topics/frontend-docs)；tool.lu 各工具的用法写在[使用指南](/tools/tool-lu)里。
