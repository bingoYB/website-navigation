---
title: 前端开发文档与速查网站推荐
description: 学 JavaScript、查浏览器兼容性、找现成代码片段、统一代码风格，这 6 个中英文网站能覆盖前端开发里最常见的查阅需求。下面按系统学习、开发速查和规范进阶分组，并说明每个网站适合什么场景、有哪些限制。
category: study
updated: 2026-12-19
sections:
  - heading: 系统学习 JavaScript
    intro: 从零入门或者想把基础打牢，选一本能从头读到尾的中文教程。
    sites:
      - url: https://wangdoc.com/javascript/
        note: 网道的中文 JavaScript 教程，覆盖 ES5 核心语法和 DOM，适合入门和日常查阅；ES6 以后的新语法不在这本里。
      - url: https://es6.ruanyifeng.com/
        note: 阮一峰的开源教程，讲清 ES6 相比 ES5 的所有变化，还收录了部分新提案；内容按非商用许可发布，转载要注意授权。
  - heading: 写代码时随手查
    intro: 不确定某个特性能不能用，或者想找一段现成实现时，这两个网站最快。
    sites:
      - url: https://caniuse.com/
        note: 查 CSS、JavaScript 和 HTML 特性在各浏览器的支持情况，还附有使用占比数据；英文界面，有广告。
      - url: https://www.30secondsofcode.org/
        note: 短小的 JavaScript、CSS、Node.js 和 Git 代码片段与讲解，片段按 CC-BY-4.0 授权；英文内容，目前不接受投稿。
  - heading: 代码规范与 CSS 进阶
    sites:
      - url: https://standardjs.com/
        note: 不用写配置文件的 JavaScript 代码风格检查工具，有完整的中文规则说明，运行 npx standard --fix 可以自动修正大部分问题。
      - url: https://www.zhangxinxu.com/
        note: 张鑫旭的个人站点，长期写 CSS 和 JavaScript 技术文章，适合深入了解 CSS 细节；内容是个人文章，不是官方规范。
faq:
  - q: 刚开始学 JavaScript，先看哪个网站？
    a: 先看网道的 JavaScript 教程打基础，再读 ECMAScript 6 入门学习新语法，两本都可以在线免费阅读。
  - q: 怎么确认一个 CSS 属性能不能在用户的浏览器里用？
    a: 在 Can I use 搜索属性名，查看各浏览器从哪个版本开始支持，再结合页面上的使用占比判断是否需要降级方案。
---

## 怎么用这份清单

先用前两本教程建立完整的知识框架，写代码时把 Can I use 和 30 seconds of code 放在手边。团队协作时用 JavaScript Standard Style 统一代码风格，减少代码审查里的格式争论。英文网站可以配合浏览器的翻译功能阅读。
