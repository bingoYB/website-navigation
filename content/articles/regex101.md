---
title: regex101 是什么？在线测试正则表达式，附中文匹配对照表
description: regex101 是一个在线正则表达式测试工具，左边写表达式，右边逐段解释含义并列出匹配结果，支持 JavaScript、Python、Java、Go 等语言。免注册就能用，匹配在浏览器本地完成。本文附上各语言匹配中文的实测对照，以及免费版的限制。
site: https://regex101.com/
category: dev
tags:
  - 正则表达式
  - 在线测试
  - 开发工具
  - 调试
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: regex101 文档：正则编辑器
    url: https://docs.regex101.com/application/
  - title: regex101 文档：免费版与 Pro 的功能对比
    url: https://docs.regex101.com/application/regex101-pro/
  - title: regex101 文档：隐私与本地处理
    url: https://docs.regex101.com/application/privacy/
faq:
  - q: regex101 有中文界面吗？
    a: 我们打开时只看到英文界面。常用的就几个词：Flavor 是语言引擎，Match 是匹配，Substitution 是替换，Explanation 是解释。
  - q: 测试的文字会传到服务器吗？
    a: 匹配、替换和单元测试都在浏览器里完成，不会上传。点保存、发布到公开库或使用 AI 助手时，内容才会发送出去。
  - q: 为什么在 regex101 里能匹配，放进代码就不行？
    a: 多半是语言引擎选错了，或者代码里的反斜杠被转义了一次。先核对左侧的 Flavor，再用 Generate Code 生成对应语言的代码对比。
  - q: 没学过正则，适合直接用它吗？
    a: 它更适合边写边验证。完全没基础的话，先花一两个小时做完 Regex Learn 的互动练习，再回来用会轻松很多。
alternatives:
  - https://regexr.com/
  - https://jex.im/regulex
  - https://regexper.com/
---

## 它能帮你省什么时间

正则表达式的麻烦在于写完看不出对不对。regex101 把三件事放在一个页面里：高亮哪些文字被匹配、逐个符号解释含义、列出每个分组捕获了什么。改一个字符，结果马上变。

提取日志字段、写表单校验、批量替换前先演练，或者看懂同事留下的一长串表达式，都用得上。

## 第一步：先选对语言

左侧 Editor 下面的 Flavor 决定用哪种语言的规则，默认是 PCRE2 (PHP)。这一步选错，后面的结果都不可信。

中文用户最容易踩的坑是 `\w`。我们用同一条 `\w+` 去匹配 `价格abc１２123`（中间两个是全角数字），在 regex101 里得到的结果是：

| Flavor | 只开 g | 加上 Unicode 标志 |
| --- | --- | --- |
| PCRE2 (PHP) | abc、123 | 加 u：整串匹配 |
| JavaScript | abc、123 | 加 u：仍是 abc、123 |
| Python | 整串匹配 | 默认就是 |
| Java | abc、123 | 加 U（大写）：整串匹配 |
| Golang | abc、123 | 没有对应标志 |
| Rust | abc、123 | 加 u：整串匹配，Rust 代码里默认就开着 |

也就是说，同一条校验用户名的规则，Python 后端会放行中文，JavaScript 前端却会拦下来。

## 匹配汉字该怎么写

网上常见的 `[\u4e00-\u9fa5]` 不是到处能用：

- **JavaScript、Python、Java**：可以用。
- **PCRE2 (PHP)**：报错，提示不认识 `\u`。改成 `[\x{4e00}-\x{9fa5}]` 并打开 u 标志，或者直接写 `\p{Han}`。
- **Golang**：写 `\p{Han}`。另外 Go 不支持 `(?<=...)` 这类前后查找，要改用捕获分组。
- **JavaScript 的另一种写法**：`\p{Script=Han}`，必须打开 u 标志。

`\u4e00-\u9fa5` 不包含生僻的扩展汉字，要处理人名、地名时，用 `\p{Han}` 这类写法更稳妥。

## 常用操作

1. 选好 Flavor，把表达式写进 Regular Expression，测试文字贴进下面的 Input 1。
2. 点表达式末尾的标志，按需要勾选 g（查找全部）、i（忽略大小写）、m（多行）。
3. 看右侧 Match Information，核对每个分组的内容。
4. 要做替换，切换到 Substitution，用 `$1`、`$2` 引用分组，直接看到替换后的全文。
5. 满意后用 Generate Code 生成代码。

测试文字里要故意放几条不该匹配的。只拿正确的例子测试，很难发现规则写得太宽。

## 提示 Catastrophic Backtracking

输入 `^(a+)+$` 去匹配一长串 a 加一个 b，页面会停下来，提示灾难性回溯。意思是嵌套的重复让引擎尝试了海量组合，放到线上可能拖垮服务器。

解决办法是去掉嵌套的重复，比如把 `(a+)+` 改成 `a+`，或者把 `.*` 换成更具体的字符范围。免费版的 Debugger 只支持 PCRE2，可以预览前 50 步。

## 免费版的限制

- 最多两个测试输入，更多输入、流程图、性能测试、格式化和 AI 助手属于 Pro。
- Converter 免费版只能把其他语言转换成 JavaScript 写法。
- 离线桌面版需要 Pro，价格登录后在升级页面查看。

分享时注意：Save & Share 里的 Copy draft link 会把表达式和测试文字都写进网址，拿到链接的人就能看到。含有手机号、密钥或真实日志的文字，先换成假数据再分享。
