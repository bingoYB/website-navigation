-- Generated from the legacy data/*.json catalog. Loaded by `supabase db reset` and `db push --include-seed`.

-- 常用推荐
insert into public.categories (id, title, icon, description, listed, sort) values ('often', '常用推荐', 'icon-shouye', '首页默认展示的常用网站。', false, 0);
insert into public.site_groups (category_id, title, icon, sort) values ('often', '综合', 'icon-router', 0);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('今日热榜', 'https://tophub.today/', '今日热榜提供各站热点聚合：微信、今日头条、百度、知乎、V2EX、微博、贴吧、豆瓣、天涯、虎扑、Github、华尔街见闻...全网新闻热点排行榜服务。', 'https://tophub.today/favicon.ico', '资讯', false, 0),
  ('微博', 'https://weibo.com/u/3816118370/home?topnav=1&wvr=6', '随时随地发现新鲜事', 'https://weibo.com/favicon.ico', null, false, 1),
  ('github', 'https://github.com/', '开源代码库', 'https://github.githubassets.com/favicon.ico', null, false, 2),
  ('知乎', 'https://www.zhihu.com/', '有问题，上知乎', 'https://uploads.moulem.com/id0siteimg/z204.png', null, false, 3),
  ('36氪', 'https://36kr.com/', '36氪通过全面，独家的视角为用户深度剖析最前沿的资讯，致力于让一部分人先看到未来，内容涵盖快讯，科技，金融，投资，房产，汽车，互联网，股市，教育，生活，职场等，秉承着新商业媒体人的使命砥砺前行', 'https://36kr.com/favicon.ico', null, false, 4),
  ('掘金', 'https://juejin.im/timeline', '前端社区', 'https://b-gold-cdn.xitu.io/favicons/v2/favicon.ico', null, false, 5),
  ('大米星球', 'https://www.dmxq.fun/', '大米星球-最新Netflix新剧_韩国电影免费在线观看', null, null, false, 6),
  ('和风天气网', 'https://www.qweather.com/', '和风天气网', null, null, false, 7)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'often' and title = '综合') g;

-- 学习
insert into public.categories (id, title, icon, description, listed, sort) values ('study', '学习', 'icon-xuexizhongxin', '学习前端开发可以从 JavaScript 教程和练习题入手。查浏览器兼容性可用 Can I use，找图标和配色可浏览设计分组。', true, 1);
insert into public.site_groups (category_id, title, icon, sort) values ('study', '社区', 'icon-router', 0);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('SegmentFault思否', 'https://segmentfault.com/', 'SegmentFault 思否 为开发者提供问答、学习与交流编程知识的平台，创造属于开发者的时代！', 'https://segmentfault.com/favicon.ico', null, false, 0),
  ('掘金', 'https://juejin.im/timeline', '前端社区', 'https://b-gold-cdn.xitu.io/favicons/v2/favicon.ico', null, false, 1),
  ('大前端-关注前端开发', 'http://www.daqianduan.com/', '大前端是一个关注前端开发、用户体验设计、HTML5、CSS3、Javascript的前端开发独立博客。', 'http://www.daqianduan.com/favicon.ico', null, false, 2),
  ('IBM Developer 中国', 'https://www.ibm.com/developerworks/cn/', '学习资源，开发工具，和技术社区', 'https://www.ibm.com/favicon.ico', null, false, 3)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'study' and title = '社区') g;
insert into public.site_groups (category_id, title, icon, sort) values ('study', '前端', 'icon-router', 1);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('JavaScript Standard Style', 'https://standardjs.com/rules-zhcn.html#javascript-standard-style', 'JS Standard 规范', 'https://standardjs.com/favicon/favicon.ico', '教程', false, 0),
  ('大笑文档', 'http://www.febeacon.com/', '大笑文档，前端文档，前端辅助，中文文档集合', null, '文档', false, 1),
  ('30秒代码学习', 'https://www.30secondsofcode.org/', '30秒的代码，满足您所有开发需求的短代码片段。30 seconds of code；', null, '博客', false, 2),
  ('JavaScript 算法与数据结构', 'https://github.com/trekhleb/javascript-algorithms/blob/master/README.zh-CN.md', 'JavaScript 算法与数据结构 github仓库。', null, '教程', false, 3),
  ('干净代码', 'https://github.com/ryanmcdermott/clean-code-javascript', '干净代码clean-code-javascript。', null, '仓库', false, 4),
  ('javascript面试题（英文）', 'https://github.com/sudheerj/javascript-interview-questions#table-of-contents', 'javascript-interview-questions 英文版，可以参考下国外的面试哪些内容', null, '仓库', false, 5),
  ('node最佳实践', 'https://github.com/goldbergyoni/nodebestpractices', 'Node.js 最佳实践列表', null, '仓库', false, 6),
  ('CANVAS教程', 'https://www.yuque.com/airing/canvas/readme', 'CANVAS基础教程', 'https://www.yuque.com/favicon.ico', '教程', false, 7),
  ('ECMAScript 6 入门', 'http://es6.ruanyifeng.com/', '《ECMAScript 6 入门》是一本开源的 JavaScript 语言教程，全面介绍 ECMAScript 6 新引入的语法特性。', 'http://es6.ruanyifeng.com/favicon.ico', '教程', false, 8),
  ('张鑫旭的个人主页', 'https://www.zhangxinxu.com/', '张鑫旭的个人博客首页，张鑫旭的技术作品，张鑫旭的生活成长', 'https://www.zhangxinxu.com/favicon.ico', '博客', false, 9),
  ('JavaScript 教程', 'https://wangdoc.com/javascript/', '本教程全面介绍 JavaScript 核心语法，从最简单的讲起，循序渐进、由浅入深，力求清晰易懂。所有章节都带有大量的代码实例，便于理解和模仿，可以用到实际项目中，即学即用。', 'https://wangdoc.com/favicon.ico', '教程', false, 10),
  ('前端英文网站汇总', 'https://www.notion.so/0ba81e1707ae479b8c2b9ec79fe3a3ce', '前端英文网站汇总', 'https://weekly.75team.com/favicon.ico', '英文 文章', false, 11),
  ('30秒 CSS 代码片段精选', 'http://caibaojian.com/30-seconds-of-css/', '您可以在30秒或更短时间内理解的有用CSS片段的精选。从基本元素(如clearfix )到渐变文本颜色和渐变光标跟踪，再到CSS缓动等等。', 'http://caibaojian.com/30-seconds-of-css/a8de561a148aec60dd3697311c540b29.png', 'CSS', false, 12),
  ('Explore Pens on CodePen', 'https://codepen.io/pens/', 'CodePen.io是一个浏览器内编码环境,专为学习编码和快速原型创作而设计,最大限度地减少麻烦。', 'https://static.codepen.io/assets/favicon/logo-pin-f2d2b6d2c61838f7e76325261b7195c27224080bc099486ddd6dccb469b8e8e6.svg', '模拟 联系', false, 13),
  ('Can I use...', 'https://caniuse.com/#home', '查看技术兼容性', 'https://caniuse.com/img/favicon-128.png', '工具', false, 14),
  ('freeCodeCamp（需翻墙）', 'https://learn.freecodecamp.org/', '数以千计的编码课程来帮助您提高技能。', 'https://learn.freecodecamp.org/assets/favicon-32x32.png', '教程', false, 15),
  ('Codewars', 'https://www.codewars.com/dashboard', '代码解题的社区(支持多种编程语言),根据用户编码水平设置编程段位', 'https://www.codewars.com/favicon.png', '题库', false, 16),
  ('力扣 LeetCode', 'https://leetcode-cn.com/', '备战技术面试？力扣提供海量技术面试资源，帮助你高效提升编程技能，轻松拿下世界 IT 名企 Dream Offer。', 'https://leetcode-cn.com/favicon.png', '题库', false, 17),
  ('F2EX', 'http://f2ex.cn/', 'F2EX – web前端开发|web前端资源库', 'http://f2ex.cn/favicon.ico', '题库', false, 18),
  ('html中文网', 'https://www.html.cn/', '从html、css到 js，WEB前端开发在线学习视频教程 - html中文网', 'https://www.html.cn/favicon.ico', '文章 教程', false, 19),
  ('前端进阶之道', 'https://yuchengkai.cn/', '内容涵盖计算机通识，前端等知识。完善你的知识体系，让你的面试如虎添翼！', null, '面试', false, 20),
  ('Neumorphism.io', 'https://neumorphism.io/#55b9f3', '新拟态设计ccssss样式生成器', null, 'css', false, 21),
  ('lottiefiles动画下载', 'https://lottiefiles.com/featured', '开源面向iOS、android、Web的动画库 Lottie', null, '动画', false, 22),
  ('骨架生成器', 'https://skeletonreact.com/', '该工具可轻松创建具有动画效果的骨架屏幕组件，代替通常的加载并为用户提供更好的体验，为页面提供线框图，例如内容和图像的占位符框。支持React，React Native，Vue和Vanilla HTML。.', null, null, false, 23),
  ('npm trends', 'https://www.npmtrends.com/', 'npm库趋势比较', null, null, false, 24)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'study' and title = '前端') g;
insert into public.site_groups (category_id, title, icon, sort) values ('study', '设计', 'icon-router', 2);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('seeseed', 'https://www.seeseed.com/', '设计导航', 'https://www.seeseed.com/favicon.png', '导航', false, 0),
  ('设计导航', 'http://hao.shejidaren.com/', '设计导航', 'http://hao.shejidaren.com/favicon.png', '导航', false, 1),
  ('优设导航 - 学设计从这里开始！', 'https://hao.uisdc.com/', '设计导航', 'https://hao.uisdc.com/favicon.png', '导航', false, 2),
  ('设计订阅 - 腾讯设计导航', 'https://idesign.qq.com/#!index/feed', '腾讯设计导航云集高质量设计网站的内容，云集大量设计素材，随时随地访问收藏为设计灵感保驾护航。每天定时更新，网罗全网高逼格的设计站点，是最优秀的设计资讯网站。', 'https://idesign.qq.com/favicon.png', '导航', false, 3),
  ('iconfont 阿里图标库', 'https://www.iconfont.cn/', '阿里图标库', 'https://www.iconfont.cn/favicon.ico', '图标', false, 4),
  ('svg图标', 'https://iconsvg.xyz/', 'Simple tool to find, customize and generate common SVG icons for your project', 'https://iconsvg.xyz/favicon-32.png', '图标', false, 5),
  ('Unicons', 'https://iconscout.com/unicons', '1000+ Pixel-perfect vector icons and Iconfont for your next project.--在线图标库', 'https://iconscout.com/favicon-96x96.png', '图标', false, 6),
  ('flaticon', 'https://www.flaticon.com/', '最大的免费图标库（ PNG, SVG, EPS, PSD and BASE 64 formats）', 'https://www.flaticon.com/media/img/favicon.ico', '图标', false, 7),
  ('Icons for everything', 'https://thenounproject.com/', '超过200万的图标（免费下载原图，自定义收费）', 'https://static.production.thenounproject.com/img/favicons/favicon-32x32.015f779a87e7.png', '图标', false, 8),
  ('配色软件园', 'http://www.peise.net/', '色彩搭配,安卓软件,颜色搭配,配色软件园', 'http://www.peise.net/favicon.ico', '配色', false, 9),
  ('flatuicolors', 'https://flatuicolors.com/', '扁平化色彩配色方案', 'https://flatuicolors.com/static/favicon.ico', '配色', false, 10),
  ('webgradients', 'https://webgradients.com/', '收藏了180种渐变色', 'https://webgradients.com/favicons/favicon-32x32.png', '配色', false, 11),
  ('中国传统色彩', 'http://color.uisdc.com/', '中国传统色彩', 'http://color.uisdc.com/favicon.ico', '配色', false, 12),
  ('配色表', 'http://tool.c7sky.com/webcolor/', '网页设计常用色彩搭配表', 'http://tool.c7sky.com/favicon.ico', '配色', false, 13),
  ('优设网 - UISDC', 'https://www.uisdc.com/', '设计师交流学习平台 - 看设计文章，学软件教程，找灵感素材，尽在优设网！', 'http://color.uisdc.com/favicon.ico', '平台', false, 14),
  ('渐变色背景生成', 'https://coolbackgrounds.io/', '渐变色背景生成', 'https://coolbackgrounds.io/favicon.ico', '配色', false, 15),
  ('Grade X渐变色生成', 'https://jwenjian.github.io/gradex/', '根据图片生成对应的渐变色', null, '配色', false, 16),
  ('中国传统颜色手册', 'https://colors.ichuantong.cn/', '中国色，中国风，中国传统颜色，设计，Chinese color cheatsheet online', null, '配色', false, 17),
  ('物体尺寸大全', 'https://www.dimensions.com/', '物体尺寸大全', null, '尺寸', false, 18),
  ('完全免费的LOGO在线设计制作工具', 'http://www.uugai.com/', '完全免费的LOGO在线设计制作工具', null, 'logo', false, 19),
  ('自定义徽标', 'https://shields.io/category/build', '自定义徽标', null, '徽标', false, 20),
  ('ztext', 'https://bennettfeely.com/ztext/', '3D字体库', null, '库', false, 21),
  ('vivid.js', 'https://webkul.github.io/vivid/', 'svg图标库', null, '库', false, 22)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'study' and title = '设计') g;
insert into public.site_groups (category_id, title, icon, sort) values ('study', '系统', 'icon-router', 3);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('Linux内核揭秘', 'https://xinqiu.gitbooks.io/linux-insides-cn/content/', '一系列关于 Linux 内核和其内在机理的帖子。', 'https://xinqiu.gitbooks.io/linux-insides-cn/content/gitbook/images/favicon.ico', null, false, 0),
  ('鳥哥的 Linux 私房菜', 'http://linux.vbird.org/', '鳥哥的 Linux 私房菜', 'http://linux.vbird.org/favicon.ico', null, false, 1)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'study' and title = '系统') g;
insert into public.site_groups (category_id, title, icon, sort) values ('study', '其他', 'icon-router', 4);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('未来世界的幸存者', 'http://www.ruanyifeng.com/survivor/collapse/index.html', '未来世界的幸存者--阮一峰', 'http://www.ruanyifeng.com/favicon.ico', '书籍', false, 0),
  ('听熟100首古典名曲，让孩子迷上音乐', 'https://mp.weixin.qq.com/s?__biz=MjM5NjAxOTU4MA==&mid=3009206495&idx=1&sn=baff9e3b99ac1dba95cdb5ff324e0370&chksm=9047d4cca7305dda34408955807ed666c4bcc3552d9122063e045b25d59e813c961dc64e7f56&mpshare=1&scene=21#wechat_redirect', '精选100首适合孩子的古典名曲，帮孩子爱上古典音乐', 'https://mp.weixin.qq.com/favicon.ico', null, false, 1),
  ('Model-Based Machine Learning (Early Access)', 'http://mbmlbook.com/toc.html', '基于模型的机器学习（英文电子书）', 'http://mbmlbook.com/images/favicon.ico', '书籍', false, 2),
  ('计算机网络', 'https://book.systemsapproach.org/', '计算机网络相关（英文电子书）', 'https://book.systemsapproach.org/gitbook/images/favicon.ico', '书籍', false, 3),
  ('产品经理的人工智能学习库', 'https://easyai.tech/', '产品经理的人工智能学习库', null, null, false, 4),
  ('无线电基础', 'https://www.yuque.com/ham/base', '无线电基础', 'https://www.yuque.com/favicon.ico', '书籍', false, 5),
  ('数学乐', 'https://www.shuxuele.com/index.html', '数学基础可视化教程', 'https://www.shuxuele.com/favicon.ico', '数学', false, 6),
  ('柠檬大学-伴我成长', 'http://www.08nm.com/', '包含大学专业课程的各个视频', 'http://www.08nm.com/favicon.ico', '教程', false, 7),
  ('国家地理频道纪录片：宇宙时空之旅', 'http://open.163.com/special/opencourse/aspacetimeodyssey.html', '一部花费重金打造的科普巨制，带领观众以最宏观和最微观的角度来审视宇宙。', 'http://open.163.com/favicon.ico', '科普', false, 8),
  ('神经网络与深度学习', 'https://nndl.github.io/', '本课程主要介绍神经网络与深度学习中的基础知识、主要模型（前馈网络、卷积网络、循环网络等）以及在计算机视觉、自然语言处理等领域的应用。', 'https://nndl.github.io/favicon.ico', '书籍', false, 9),
  ('书格', 'https://www.shuge.org/', '有品格的数字古籍图书馆, 书格, 书格图书馆,古籍,善本,Shuge Library,数字图书馆,书格网,版画,典籍,小说,绘画,老照片,每个人都能自由地看到我们的文明,书格官网', null, '书籍', false, 10),
  ('c语言教程 英文', 'http://beej.us/guide/bgc/html/index-wide.html', 'c语言教程 英文', null, '教程', false, 12),
  ('寻我', 'https://seekbetter.me/', '优秀个人独立博客收录', null, null, false, 13),
  ('OI Wiki', 'https://oi-wiki.org/', '致力于成为一个免费开放且持续更新的 编程竞赛 (competitive programming) 知识整合站点，大家可以在这里获取与竞赛相关的、有趣又实用的知识。', null, '算法', false, 14),
  ('资料星球', 'https://resources.packscena.com/', '中文学习与创作资料目录，支持按主题和关键词查找、预览部分文件目录，以及在浏览器本地收藏。', null, null, false, 15)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'study' and title = '其他') g;

-- 生活
insert into public.categories (id, title, icon, description, listed, sort) values ('life', '生活', 'icon-tubiaozhizuomobanyihuifu-', '生活导航汇集新闻、财经、购物和日常服务。看热点可用今日热榜，查菜谱可用下厨房，查包裹可用快递查询。', true, 2);
insert into public.site_groups (category_id, title, icon, sort) values ('life', '新闻资讯', 'icon-router', 0);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('虎嗅', 'https://www.huxiu.com/', '科技资讯,商业评论,明星公司,动态,宏观,趋势,创业,精选,有料,干货,有用,细节,内幕', 'https://www.huxiu.com/favicon.ico', '科技', false, 0),
  ('Readhub', 'https://readhub.cn/topics', '每天三分钟的科技新闻聚合阅读', 'https://cdn.readhub.cn/static/assets/png/readhub_logo.95007f61.png', '互联网', false, 1),
  ('全天候科技', 'https://awtmt.com/', '原创科技新媒体，致力于为用户提供专业、快速、完整的科技商业资讯，帮助投资者理解科技。', 'https://awtmt.com/favicon.ico', '科技', false, 2),
  ('微博', 'https://weibo.com/u/3816118370/home?topnav=1&wvr=6', '随时随地发现新鲜事', 'https://weibo.com/favicon.ico', null, false, 3),
  ('今日热榜', 'https://tophub.today/', '今日热榜提供各站热点聚合：微信、今日头条、百度、知乎、V2EX、微博、贴吧、豆瓣、天涯、虎扑、Github、华尔街见闻...全网新闻热点排行榜服务。', 'https://tophub.today/favicon.ico', '资讯', false, 4),
  ('anyknew', 'https://www.anyknew.com/#/', 'AnyKnew - 效率资讯 - 高效读新闻, 5分钟遍历全网热点', 'https://www.anyknew.com/favicon.ico', '资讯', false, 5)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'life' and title = '新闻资讯') g;
insert into public.site_groups (category_id, title, icon, sort) values ('life', '财经', 'icon-router', 1);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('财新网-原创财经新媒体', 'http://www.caixin.com/', '财经,财经新闻,金融,商业,产经,政经,基金,改制,改革，财经网站', 'http://www.caixin.com/favicon.ico', '财经', false, 0),
  ('财联社', 'https://www.cls.cn/telegraph', '提供快速、准确、权威、专业的财经资讯', 'https://www.cls.cn/favicon.ico', '财经', false, 1),
  ('雪球', 'https://xueqiu.com/', '提供沪深港美股票实时行情、实战交流、实盘交易。', 'https://xueqiu.com/favicon.ico', '财经', false, 2),
  ('界面新闻-只服务于独立思考的人群', 'https://www.jiemian.com/', '中国具有影响力的原创财经新媒体，以财经、商业新闻为核心', 'https://www.jiemian.com/favicon.ico', '财经', false, 3),
  ('FT中文网 － 全球财经精粹', 'http://www.ftchinese.com/', '英国《金融时报》唯一的非英语网站，致力于向中国商业菁英和企业决策者及时提供来自全球的商业、经济、市场、管理和科技新闻', 'http://www.ftchinese.com/favicon.ico', '财经', true, 4),
  ('蛋卷指数估值', 'https://danjuanapp.com/djmodule/value-center?channel=1300100141', '指数估值', null, null, false, 5),
  ('乌龟量化', 'https://wglh.com/', '乌龟量化官网，A股上市公司股票的历史市盈率PE走势图，上证指数和沪深300指数的历史市盈率PE走势图，行业估值', null, null, false, 6),
  ('交易者日记', 'https://diary.jin10.com/square', '外汇交易日记，期货交易日记，投资交易日记', null, null, false, 7)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'life' and title = '财经') g;
insert into public.site_groups (category_id, title, icon, sort) values ('life', '购物优惠', 'icon-router', 2);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('什么值得买', 'https://www.smzdm.com/', '购物先上值得买_购物门户', 'https://www.smzdm.com/favicon.ico', null, false, 0),
  ('闲鱼', 'https://2.taobao.com/', '淘宝二手 - 轻松卖闲置，放心淘二手', 'https://2.taobao.com/favicon.ico', null, false, 1),
  ('严选', 'http://you.163.com/', '为中国消费者甄选天下优品', 'http://you.163.com/favicon.ico', null, false, 2),
  ('历史价格查询工具', 'https://just998.com/price?url=about%3Ablank&union=', '输入商品详情地址查看历史价格趋势', null, null, false, 3)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'life' and title = '购物优惠') g;
insert into public.site_groups (category_id, title, icon, sort) values ('life', '生活工具', 'icon-router', 3);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('wikiHow - 生活手册', 'https://zh.wikihow.com/', '生活百科 最高质量的指导手册。无论您想做什么，我们的多语种指导手册都可以为您提供免费的逐步指导。', 'https://zh.wikihow.com/favicon.ico', null, false, 0),
  ('下厨房', 'http://www.xiachufang.com/', '菜谱,美食,烹饪,下厨房', 'http://www.xiachufang.com/favicon.ico', null, false, 1),
  ('快递查询', 'https://www.kuaidi100.com/', '快递100-查快递,寄快递,上快递100', 'https://www.kuaidi100.com/favicon.ico', null, false, 2),
  ('医学微视', 'http://www.mvyxws.com/', '医学微视-中国医学科普微视频百科全书', 'http://www.mvyxws.com/favicon.ico', null, false, 3),
  ('5号网-养生美容亲子-为健康美丽播种', 'http://www.5h.com/', '5号网-养生美容亲子-为健康美丽播种', 'http://www.5h.com/favicon.ico', null, false, 4),
  ('StagePeek', 'https://stagepeek.live/zh-CN/', '通过 2D 演唱会座位图和 3D 舞台视角模拟，查看不同座位的观演视野。', null, null, false, 5),
  ('精选副业方向测评', 'https://jingxuan-fuye.pages.dev/tools/sidehustle-check/', '根据空闲时间、预算和技能等条件，推荐三个副业方向及第一周可尝试的任务。', null, null, false, 6),
  ('坐一会儿 · 雨亭', 'https://kismets.ai/zuo/?room=rain', '在雨声中定时静坐，也可以和朋友一起坐一会儿，无需注册。', null, null, false, 7)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'life' and title = '生活工具') g;
insert into public.site_groups (category_id, title, icon, sort) values ('life', '有趣', 'icon-router', 4);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('诺基亚图片生成', 'https://zzkia.noddl.me/', '诺基亚短信图片生成', null, null, false, 0),
  ('时光邮局', 'https://www.hi2future.com/', '这封信，给未来的自己，问问当初的梦想是否还在坚持；这封信，给未来的爱人，让他/她看到你十年不变的爱恋。', null, null, false, 1),
  ('全历史', 'https://www.allhistory.com/', '全历史(Allhistory）以AI知识图谱为核心引擎，通过高度时空化、关联化数据的方式构造及展现数字人文内容，尤其是历史知识。让用户沉浸在纵横开阔、左图右史的（历史、人文、社科等）知识海洋中。', null, null, false, 2),
  ('神经网络能学会辨识涂鸦吗？', 'https://quickdraw.withgoogle.com/#', '与电脑玩你画我猜', null, null, false, 3),
  ('小鸡词典', 'https://jikipedia.com/', '小鸡词典，是一个基于梗文化的娱乐科普社区。在这里可以紧跟网络热梗，发现新鲜爆笑梗图，遇到不懂的梗还可以快速查询含义。这里没有谜语人，没有小编体，无论是拼音缩写还是小众黑话，都可以帮你答疑解惑，是网上冲浪的必备手册。', null, null, false, 4),
  ('蚂蚁游戏 (Ant Games)', 'https://antgames.ai/zh/', '原创免费网页游戏合集，包含战舰工坊、桥梁压力测试等游戏，可直接在浏览器游玩。', null, null, false, 5)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'life' and title = '有趣') g;
insert into public.site_groups (category_id, title, icon, sort) values ('life', '其他', 'icon-router', 5);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('wallhere', 'https://wallhere.com/', '世界著名的壁纸网站之一', null, null, false, 0),
  ('Wallpaper Abyss - 高清壁纸, 桌面背景', 'https://wall.alphacoders.com/?lang=Chinese', '一家壁纸社区。浏览和下载高清桌面背景、手机壁纸，留下赞和评论。', null, null, false, 1),
  ('中国独立博客', 'https://typlog.com/podlist/', '发现与推荐高质量的中文独立播客', null, null, false, 2)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'life' and title = '其他') g;

-- 影视
insert into public.categories (id, title, icon, description, listed, sort) values ('films', '影视', 'icon-dianying', '影视导航按综合视频、动漫和海外剧集等类型整理入口。找观影片单可查看 MVCAT，浏览视频和动画可从 B站开始。', true, 3);
insert into public.site_groups (category_id, title, icon, sort) values ('films', '综合', 'icon-yingshi', 0);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('B站', 'https://www.bilibili.com/', 'bilibili是国内知名的视频弹幕网站，这里有最及时的动漫新番，最棒的ACG氛围。', 'https://www.bilibili.com/favicon.ico', null, false, 0),
  ('大米星球', 'https://www.dmys1.com/', '大米星球-最新Netflix新剧_韩国电影免费在线观看', null, null, false, 1),
  ('片库网', 'https://www.btnull.org/', 'BTNull - 无名小站', null, null, false, 2),
  ('零零七影视', 'https://www.007ts.me/', '免VIP抢先观看最新好看的电影和电视剧', null, null, false, 3),
  ('椅子电影网', 'http://www.yizidy.com/index.html', '椅子电影网--好看的电影就在椅子电影', null, null, false, 4),
  ('爱看电影网', 'https://www.ikandy.fun/', '爱看电影网', null, null, false, 5)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'films' and title = '综合') g;
insert into public.site_groups (category_id, title, icon, sort) values ('films', '动漫', 'icon-yingshi', 1);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('妮可', 'http://www.nicotv.me/', '宅男腐女们最喜爱的动漫交流互动平台', 'http://img.kingsnug.cn/favicon.ico', null, false, 0),
  ('樱花动漫', 'http://www.luoxu.cc/', '樱花动漫拥有上万的高清动漫资源，有日漫、日本动漫、国漫、欧美动漫、动漫电影等资源、无须注册、高速在线播放、更新及时的专业在线樱花动漫站，我们致力为所有动漫迷们提供最好看的动漫。', null, null, false, 1),
  ('NT动漫', 'http://www.ntdm8.com/', 'NT动漫，专注的动漫的网站，立志为广大动漫迷提供一个在线看动漫的好平台。', null, null, false, 2),
  ('MX动漫', 'http://www.mxdm.cc/', 'MX动漫-专注在线动漫的樱花动漫备用网站', null, null, false, 3),
  ('爱恋动漫BT下载', 'http://www.kisssub.org/', '爱恋BT分享站，动画～漫画～游戏～动漫音乐～片源（RAW）～各类ACG资源聚集地', 'http://www.kisssub.org/favicon.ico', null, false, 4),
  ('A站', 'http://www.acfun.cn/', 'AcFun是一家弹幕视频网站，致力于为每一个人带来欢乐', 'http://www.acfun.cn/favicon.ico', null, false, 5),
  ('M站2', 'http://www.milimili.tv/', '咪哩咪哩 - 好看的动漫,日本动漫和后宫动漫在线观看', null, null, false, 6),
  ('S站', 'http://www.silisili.cc/', '嘶哩嘶哩-萌导航_silisili.cc | 您的私人二次元导航姬', null, null, false, 7),
  ('蜜柑计划', 'https://mikanani.me/', '新一代的动漫下载站', 'https://mikanani.me/Images/favicon.ico?v=2', null, false, 8),
  ('vivyTV', 'https://vivyv.com/', '在线浏览和观看动漫番剧。', null, null, false, 9)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'films' and title = '动漫') g;
insert into public.site_groups (category_id, title, icon, sort) values ('films', '国外', 'icon-yingshi', 2);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('AG美剧', 'http://kmeiju7.com/', '在线免费观看高清美剧的中文美剧网，播放速度快，热门美剧第一时间更新，美剧迷们最喜欢的中文字幕在线免费观看美剧网站。', null, null, false, 0),
  ('冰冰字幕组', 'https://www.icezmz.com/', '最新英剧下载 英剧字幕 英剧在线观看', 'https://www.icezmz.com/favicon.ico', null, false, 1),
  ('SSK字幕组', 'http://sskzmz.com/', 'SSK字幕组是最好的字幕组之一', 'http://sskzmz.com/favicon.ico', null, false, 2),
  ('FIX字幕侠', 'http://www.zimuxia.cn/', '做国内最好的字幕组', 'http://www.zimuxia.cn/wp-content/uploads/2016/03/cropped-logo2-32x32.png', null, false, 3),
  ('韩饭网', 'https://www.hanfan.cc/hanju/', '提供最新韩剧下载，韩剧排行榜，热门韩剧资讯，剧情介绍，幕后花絮等精彩内容。', 'https://www.hanfan.cc/favicon.ico', null, false, 4)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'films' and title = '国外') g;
insert into public.site_groups (category_id, title, icon, sort) values ('films', '下载', 'icon-yingshi', 3);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('电影天堂', 'https://www.dytt8.net/', '免费电影下载,电影下载,最新电影', null, null, false, 0),
  ('高清电台', 'https://gaoqing.fm/', '高清电台每天关注高清电影的720p高清、1080p高清、蓝光原盘高清、高清3d高清、高清mv的磁力链接下载、在线直播、预告片及资讯，是高清电影下载的电影天堂！', null, null, false, 1)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'films' and title = '下载') g;
insert into public.site_groups (category_id, title, icon, sort) values ('films', '其他', 'icon-yingshi', 4);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('电影推荐 · MVCAT', 'http://www.mvcat.com/', '电影推荐,经典电影,好看电影,好电影,必看电影,电影网,影猫,影音猫', 'http://www.mvcat.com/img/logo_appicon.png', null, false, 0),
  ('无名小站', 'http://www.administrator5.com/', '★【全能会员视频解析_视频云解析平台_视频解析云平台_无名小站解析网站】', 'http://www.administrator5.com/favicon.ico', null, false, 1),
  ('M站', 'https://www.missevan.com/', 'M站(猫耳FM)是第一家弹幕音图站,同时也是中国声优基地,在这里可以听电台,音乐,翻唱,小说和广播剧,用二次元声音连接三次元.', 'https://www.missevan.com/images/index/favicon.ico', null, false, 2),
  ('铜钟音乐', 'https://tonzhon.com/', '铜钟是一个纯粹的音乐网站, 没有干扰, 可以让你方便地听歌, 专注于学习和工作.', null, null, false, 3)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'films' and title = '其他') g;

-- 工具
insert into public.categories (id, title, icon, description, listed, sort) values ('tools', '工具', 'icon-tool', '工具导航收录文档转换、图片处理和开发工具。提取论文公式可用 Doc2X，编辑 PSD 可用 Photopea，制作代码图片可用 Carbon。', true, 4);
insert into public.site_groups (category_id, title, icon, sort) values ('tools', '软件/插件', 'icon-router', 0);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('小众软件', 'https://www.appinn.com/', '分享免费、小巧、实用、有趣、绿色的软件', 'https://www.appinn.com/favicon.ico', null, false, 0),
  ('Chrome插件', 'http://www.cnplugins.com/', '解决Chrome应用商店谷歌商店打不开的问题，无需翻墙直接下载Chrome插件', 'http://www.cnplugins.com/favicon.ico', null, false, 1),
  ('油猴脚本', 'https://greasyfork.org/zh-CN', '这里是一个提供用户脚本的网站', 'https://greasyfork.org/assets/blacklogo16-bc64b9f7afdc9be4cbfa58bdd5fc2e5c098ad4bca3ad513a27b15602083fd5bc.png', null, false, 2),
  ('正版中国 | 正版软件限时免费', 'https://getitfree.cn/', '提供正版软件限时免费信息为途径,引导用户养成使用正版软件的习惯,以此促进国内版权氛围的改进。', 'https://getitfree.cn/wp-content/uploads/favicon.ico', null, false, 3),
  ('FossHUB--Download Open Source and Free Software.', 'https://www.fosshub.com/', '下载开源与免费软件。No adware, no spyware, no bundles, no malware, fast downloads, free services and a single ad.', 'https://www.fosshub.com/favicon.ico', null, false, 4)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'tools' and title = '软件/插件') g;
insert into public.site_groups (category_id, title, icon, sort) values ('tools', '导航', 'icon-router', 1);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('纳威安全导航', 'https://navisec.it/', '网络安全人员的上网导航', 'https://navisec.it/favicon.ico', null, false, 0),
  ('龙轩导航', 'http://ilxdh.com/', '龙轩导航提供最快捷的资源平台，让你迅速找到想要的资源，准确又方便快捷', 'http://ilxdh.com/favicon.ico', null, false, 1),
  ('Web前端导航', 'http://www.alloyteam.com/nav/', 'Web前端导航', 'http://www.alloyteam.com/favicon.ico', null, false, 2),
  ('1纳米学习网站导航', 'http://www.1nami.com/', '学习网站，学习网站导航，1纳米', 'http://www.1nami.com/favicon.ico', null, false, 3),
  ('果汁导航', 'http://guozhivip.com/', '果汁导航', 'http://guozhivip.com/favicon.ico', null, false, 4),
  ('大数据导航', 'http://hao.199it.com/', '，以大数据产业为主，大数据工具为辅，给用户提供一个更加快速找到大数据相关的工具', 'http://hao.199it.com/favicon.ico', null, false, 5),
  ('阿猫阿狗导航', 'https://dh.woshipm.com/', '产品经理导航|运营导航|设计师导航-阿猫阿狗导航', 'https://dh.woshipm.com/favicon.ico', null, false, 6),
  ('国外网站大全 - 世界各国网址大全,世界的,你我的!', 'http://www.world68.com/', '国外网站大全即世界各国网址大全，国外网站大全收录100多个国家知名网站，包括美国、中国(含香港台湾)、英国、法国、德国、日本、韩国、泰国、印度、俄罗斯、澳大利亚等。', 'http://www.world68.com/favicon.ico', null, false, 7)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'tools' and title = '导航') g;
insert into public.site_groups (category_id, title, icon, sort) values ('tools', '在线工具', 'icon-router', 2);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('图片背景消除', 'https://www.remove.bg/zh', '图片背景消除', null, null, false, 0),
  ('文叔叔 - 传文件，找文叔叔（大文件、永不限速）', 'https://www.wenshushu.cn/', '文叔叔，免费空间 40GB，一款永不限速的云存储产品。传文件、收文件、网盘，还支持历史记录等高级功能。', null, null, false, 1),
  ('在线photoshop', 'https://www.photopea.com/', 'Open and edit PSD, XCF, Sketch (Photoshop, Gimp and Sketch) or any other image files. Inspect PSD and Sketch files. Convert Sketch to PSD. Apply photo effects and filters. A perfect alternative to Photoshop or Gimp.', 'https://www.photopea.com/promo/thumb256.png', null, false, 3),
  ('在线工具', 'https://tool.lu/', '程序员的工具箱', 'https://tool.lu/favicon.ico', null, false, 4),
  ('ToolFk程序员在线开发工具', 'https://www.toolfk.com/', '在线开发工具,Linux在线命令,在线脑图,JSON代码格式化,PHP混淆/加密/解密工具,在线并发,在线JS/CSS/HTML格式化/压缩。 ,程序猿的在线工具箱', 'https://www.toolfk.com/tools/images/icon.png', null, false, 5),
  ('Toolbox', 'http://tool.c7sky.com/', '小影的工具箱', 'http://tool.c7sky.com//favicon.ico', null, false, 6),
  ('PDF文件转换', 'https://smallpdf.com/', 'A Free Solution to all your PDF Problems', 'https://smallpdf.com/favicon.ico', null, false, 7),
  ('Hipdf', 'https://www.hipdf.cn/', '一站式在线PDF解决方案', 'https://www.hipdf.cn/favicon.ico', null, false, 8),
  ('Doc2X', 'https://doc2x.noedgeai.com/', 'AI文档解析与翻译，将PDF、扫描件和图片转换为Word、Markdown、LaTeX，识别数学公式与表格。需账号，提供有限免费用量和付费升级，文件在云端处理。', null, null, false, 9),
  ('Whizi', 'https://whizi.io/', '订阅制多模型 AI 工作台，支持在同一对话中切换 GPT、Claude、Gemini 等模型，也可并排比较回复。', null, null, false, 10),
  ('MoeRouter', 'https://moerouter.com/', '使用一个 API Key 调用 Claude、GPT、Gemini 等模型，兼容 OpenAI 和 Anthropic 接口，按用量以人民币计费。', null, null, false, 11),
  ('Pexels', 'https://www.pexels.com/', '在线搜图-英文', 'https://www.pexels.com/favicon.ico', null, false, 12),
  ('图片压缩', 'https://tinyjpg.com/', '图片压缩', 'https://tinyjpg.com/favicon.ico', null, false, 13),
  ('Apowersoft在线录屏', 'https://www.apowersoft.cn/free-online-screen-recorder', 'Apowersoft在线录屏 - 免费高清录屏工具，无水印，无需下载', 'https://cdn.aoscdn.com/img/online-screen-recorder/logo.png?de85', null, false, 14),
  ('图虫EXIF查看器', 'https://exif.tuchong.com/', '无需下载安装任何软件，直接上传图片即可查看EXIF', 'https://exif.tuchong.com/favicon.ico', null, false, 15),
  ('carbon--代码图片生成', 'https://carbon.now.sh/', '代码图片生成', 'https://carbon.now.sh/static/favicon.ico', null, false, 16),
  ('postjson--端口检测', 'http://coolaf.com/tool/port', '在线端口检测,端口扫描,端口开放检查-在线工具-postjson', 'http://coolaf.com/favicon.ico', null, false, 17),
  ('国外端口扫描', 'https://www.yougetsignal.com/tools/open-ports/', '国外端口检测', 'https://www.yougetsignal.com/favicon.ico', null, false, 18),
  ('免费在线文件转换器', 'https://cn.office-converter.com/', '免费在线转换视频,在线音频转换,在线图形转换,在线文档转换和在线压缩格式.', 'https://cn.office-converter.com/images/favicon.ico', null, false, 19),
  ('在线网页截屏', 'https://screendump.techulus.com/', '输入url，即可截取网页图片，支持各种屏幕尺寸的截屏', 'https://screendump.techulus.com/favicon.ico', null, false, 20),
  ('任意文件转base64-直接拖进来', 'https://www.zhangxinxu.com/sp/base64.html', '任意文件转base64-直接拖进来', null, null, false, 21),
  ('Deepl翻译器', 'https://www.deepl.com/translator', '据称比谷歌翻译更精确的翻译器', null, null, false, 22),
  ('白描网页版', 'https://web.baimiaoapp.com/', '白描，像猫一样灵动的扫描识别神器。简洁高效的ocr文字识别应用与文件扫描软件，拍照取字高效确度，高清晰的文件扫描，可生成PDF，包含iOS版，安卓版，小程序版，网页版。', null, null, false, 23),
  ('在线图表编辑', 'https://d.qianzhan.com/xdata/xchart', '在线图表编辑_免费图表生成_HighCharts图表_前瞻数据库', null, null, false, 24),
  ('在线文件格式转化', 'https://cloudconvert.com/', '在线文件格式转化', null, null, false, 25),
  ('快速生成服务', 'https://supabase.com/', 'Create a backend in less than 2 minutes. Start your project with a Postgres Database, Authentication, instant APIs, Realtime subscriptions and Storage.', null, null, false, 26),
  ('在线隐私保护工具', 'https://www.suiyongsuiqi.com/zh/', '5年经验老司机69伙伴的随用随弃，永久免费提供临时手机号接码。一次性手机短信验证码接收服务，使用虚拟号码保护个人隐私、免除信息打扰。', null, null, false, 27),
  ('无敌云短信', 'https://www.clearcode.cn/', '一个在线接收短信验证码的网站', null, null, false, 28),
  ('一纸简历', 'https://cv.devtool.tech/app', '在线免费简历', null, null, false, 29),
  ('Anagnoraxis 网络检测', 'https://net.anagnoraxis.com/', '查看网络出口，比较多次 HTTPS 采样结果，检测 IPv4 和 IPv6 连通性，也可单独查询 DNS。', null, null, false, 30)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'tools' and title = '在线工具') g;
insert into public.site_groups (category_id, title, icon, sort) values ('tools', '网盘搜索', 'icon-router', 3);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('小不点搜索', 'https://www.xiaoso.net/', '专注于百度云网盘、微盘、文库、在线视频网站的资源嗅探和搜索', 'https://www.xiaoso.net/favicon.ico', null, false, 0),
  ('来搜一下-网盘搜索', 'https://www.laisoyixia.com/', '网盘搜索引擎，资源问答平台', null, null, false, 1),
  ('搜百度盘', 'http://www.sobaidupan.com/', '是基于百度云搜索，最大的百度云盘资源搜索中心', 'http://www.sobaidupan.com/favicon.ico', null, false, 2),
  ('小白盘', 'https://www.xiaobaipan.com/', '小白盘百度网盘搜索', 'https://www.xiaobaipan.com/favicon.ico', null, false, 3),
  ('大圣盘', 'https://www.dashengpan.com/', '网盘搜索，就用大圣盘 - 最好用的百度网盘搜索引擎', null, null, false, 4)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'tools' and title = '网盘搜索') g;
insert into public.site_groups (category_id, title, icon, sort) values ('tools', '打字练习', 'icon-router', 4);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('z-type', 'https://zty.pe/', '在线打字游戏', 'https://zty.pe/media/favicon.png', null, false, 0),
  ('打字练习', 'https://www.typingclub.com/', '打字练习', 'https://www.typingclub.com/m/corp2/img/favicon.png', null, false, 1),
  ('双拼练习', 'https://sp.linci.co/', '双拼练习', 'https://sp.linci.co/favicon.ico', null, false, 2),
  ('双拼练习', 'https://api.ihint.me/shuang/', '双拼练习', 'https://api.ihint.me/shuang/favicon.ico', null, false, 3)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'tools' and title = '打字练习') g;
insert into public.site_groups (category_id, title, icon, sort) values ('tools', '其他工具', 'icon-router', 5);
insert into public.sites (group_id, name, url, description, icon, tag, disabled, sort)
select g.id, v.name, v.url, v.description, v.icon, v.tag, v.disabled, v.sort from (values
  ('Receive FREE SMS online', 'http://receivefreesms.com/', 'Receive FREE SMS online 国外手机号免费接收短信', 'http://receivefreesms.com/favicon.ico', null, false, 0),
  ('临时邮箱', 'https://www.suiyongsuiqi.com/zh/mail/', '临时邮箱、免费临时邮箱、临时十分钟邮箱、隐私邮箱、24小时邮箱', null, null, false, 1),
  ('临时邮箱chacuo', 'http://24mail.chacuo.net/', '临时邮箱、免费临时邮箱、临时十分钟邮箱、隐私邮箱、24小时邮箱', null, null, false, 2),
  ('问答库_做最有用的题库问答学习平台', 'https://www.asklib.com/', '考试题库,题库,尔雅通识课,尔雅通识课题库,尔雅,中级职称,职业资格考试,公务员考试,超星,慕课,机器人问答库,问答库', 'https://www.asklib.com/favicon.ico', null, false, 3),
  ('MSDN, 我告诉你', 'https://msdn.itellyou.cn/', 'MSDN, 我告诉你', null, null, false, 4),
  ('秘迹搜索', 'https://mijisou.com/', '这是一个 不追踪 你的搜索引擎', null, null, false, 5),
  ('代码图片生成', 'https://carbon.now.sh/', '创建并共享源代码的精美图片。开始输入文件或将文件放入文本区域以开始使用。', null, null, false, 6),
  ('IOS应用图标', 'https://www.iosicongallery.com/', 'IOS应用图标搜索查看', null, null, false, 7),
  ('百度指数', 'https://index.baidu.com/v2/index.html#/', '百度指数是以百度海量网民行为数据为基础的数据分享平台。在这里，你可以研究关键词搜索趋势、洞察网民兴趣和需求、监测舆情动向、定位受众特征。', null, null, false, 8)
) as v(name, url, description, icon, tag, disabled, sort)
cross join (select id from public.site_groups where category_id = 'tools' and title = '其他工具') g;
