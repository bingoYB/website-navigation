---
title: Obsidian 是什么？笔记存在本地的双链笔记，附多设备同步方法
description: Obsidian 是一款把笔记存成本地 Markdown 文件的双链笔记软件，个人和工作使用都免费，不用注册账号。本文说明它适合谁、怎么建第一个仓库，并按你手上的设备组合对比 iCloud、网盘、Syncthing 和官方 Sync 几种同步方法。
site: https://obsidian.md/
category: tools
tags:
  - 双链笔记
  - Markdown
  - 本地笔记
  - 知识管理
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: Obsidian 价格页（免费范围、Sync 与 Publish 价格）
    url: https://obsidian.md/pricing
  - title: Obsidian 帮助：在多台设备间同步笔记
    url: https://obsidian.md/help/sync-notes
  - title: Obsidian 帮助：Sync 套餐与容量限制
    url: https://obsidian.md/help/sync/plans
  - title: Obsidian 帮助：社区插件的安全性
    url: https://obsidian.md/help/plugin-security
faq:
  - q: Obsidian 在公司里用要买商业授权吗？
    a: 不强制。官方说明工作中使用也不必付费，只是鼓励机构购买每人每年 50 美元的商业授权来支持开发。
  - q: 能把 Notion 的笔记搬过来吗？
    a: 可以。安装官方的 Importer 插件后，用 Notion 的访问令牌导入能保留数据库；用 Notion 导出的 zip 文件导入不需要令牌，但数据库不会保留。
  - q: 不用 Obsidian 了，笔记还能打开吗？
    a: 能。每条笔记都是普通的 .md 文件，用记事本、VS Code 或其他 Markdown 编辑器都能读。白板和数据库视图是 Obsidian 的功能，其他软件不一定支持。
  - q: 误删或改乱的笔记怎么找回？
    a: 打开设置里的“文件恢复”，查看这篇笔记的快照。默认最短每 5 分钟存一份，保留 7 天，只包含 .md 和 .canvas 文件，而且只存在当时那台设备上。
alternatives:
  - https://www.notion.com/
  - https://www.yuque.com/
  - https://flomoapp.com/
  - https://appflowy.com/
---

## 它和在线笔记差在哪

用 Notion、语雀时，笔记存在对方的服务器上。Obsidian 反过来：你在电脑上选一个文件夹当“仓库”，每条笔记就是里面的一个 Markdown 文件，断网也能写，也不需要账号。

“双链”是它另一个特点。在一条笔记里输入 `[[`，选中另一条笔记，两者就连起来了；被引用的那一条会在“反向链接”里看到是谁引用了它。笔记改名后，相关链接默认会自动更新。

好处是数据在自己手里，代价是同步和备份也要自己安排。

## 什么人用着顺手

- 长期积累读书、课程或工作笔记，希望多年后还能打开的人。
- 喜欢用链接把零散想法串起来，而不是先想好文件夹结构的人。

如果主要是几个人一起编辑文档、做项目看板，在线协作的 Notion、飞书或语雀更省事。只想随手记一句话，flomo 更轻。

## 第一次使用

1. 从官网下载安装，打开后选“新建仓库”，起个名字，放在你找得到的位置。
2. 新建两条笔记，在其中一条输入 `[[` 链接到另一条，熟悉一下双链。
3. 打开“命令面板”，输入关键词就能找到大部分功能，不用记菜单在哪。
4. 先写一两周再考虑装插件，自带的日记、白板、关系图谱和“数据库”（把笔记按属性列成表格）够用很久。

已经有一批 Markdown 文件的，选“打开本地仓库”，直接指向那个文件夹就行。

## 多台设备怎么同步

先看设备组合，再选方法。下表整理自官方同步说明：

| 你的设备 | 可以用 | 要注意 |
| --- | --- | --- |
| 只有苹果设备 | iCloud 云盘 | 仓库必须放在 iCloud 云盘里带图标的 Obsidian 文件夹内；Mac 上把它设为“保持下载” |
| Windows + iPhone | 官方 Sync | Windows 版 iCloud 云盘可能让文件重复或损坏；iOS 上不支持直接用 OneDrive、Google Drive |
| Windows + Mac | OneDrive、Google Drive、Syncthing | 仓库文件夹要设为始终保留在本机，不能用“按需下载” |
| 电脑 + 安卓 | 官方 Sync 或 Syncthing | 安卓端官方提到的是社区维护的 Syncthing-Fork；建仓库时选“设备存储” |
| 只有电脑，会用 Git | Git 仓库 | 不会自动同步，要自己提交和拉取，换来完整的历史版本 |

官方 Sync 是付费服务，Standard 按年付每月 4 美元，按月付 5 美元，内容端到端加密。Standard 只能同步 1 个仓库，总容量 1 GB，单个文件不超过 5 MB，附件多的人要留意。价格和容量以官网页面为准。

无论选哪种，同一个仓库只用一种同步方式。iCloud 和 Sync 一起开，容易产生冲突文件。

## 装插件之前

Obsidian 默认处于“受限模式”，不运行第三方插件。社区插件很多，但官方写得很明白：它无法限制插件的权限，插件可以读取电脑上的文件、连接网络，甚至安装其他程序。所以只装有明确需要、作者可信的插件，装之前看一眼插件目录里的安全评分。

## 容易丢数据的几种情况

- 安卓上选了“应用存储”再卸载 Obsidian，本机的笔记会一起被删除。
- 同步不等于备份。一台设备上误删，其他设备也会跟着删，重要仓库要另外定期复制一份。
- 移动仓库文件夹之后，原来的恢复快照可能找不到，因为快照是按文件的完整路径保存的。
