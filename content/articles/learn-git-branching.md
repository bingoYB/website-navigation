---
title: Learn Git Branching 是什么？闯关学 Git 分支，附 36 关中文对照表
description: Learn Git Branching 是一个免费的 Git 练习网站，在网页里输入命令，右边的提交树会用动画显示变化，有中文，不用注册和安装。本文列出全部 36 关各学什么、哪些可以先跳过，以及卡关时能用的命令和它不能练的内容。
site: https://learngitbranching.js.org/
category: study
tags:
  - Git
  - 编程入门
  - 交互教程
  - 命令行
published: 2026-12-25
updated: 2026-12-25
sources:
  - title: Learn Git Branching 中文版
    url: https://learngitbranching.js.org/?locale=zh_CN
  - title: Learn Git Branching 源代码与说明（GitHub）
    url: https://github.com/pcottle/learnGitBranching
faq:
  - q: Learn Git Branching 怎么切换成中文？
    a: 点右下角的语言图标，选择简体中文。也可以直接打开带 ?locale=zh_CN 的网址，网站会记住这个选择。
  - q: 全部通关要多久？
    a: 官方没有给出时间。只做“基础篇”和“Push & Pull”两组共 12 关，我们估计一两个晚上可以完成，后面的关卡适合工作中遇到了再回来做。
  - q: 换一台电脑，进度还在吗？
    a: 不在，进度存在当前浏览器里。在命令行输入 save 会把进度复制到剪贴板，到新电脑上输入 load 再粘贴回去。
  - q: 会影响我电脑上真正的代码仓库吗？
    a: 不会。网页里的仓库是模拟出来的，和你电脑上的文件没有任何关系，可以放心试 reset --hard 这类命令。
alternatives:
  - https://git-scm.com/book/zh/v2
  - https://github.com/
  - https://regexlearn.com/
---

## 为什么用它学分支

看文字教程学 `rebase`，难点在于看不见命令做了什么。这个网站左边是命令行，右边是提交树，每按一次回车，圆点和箭头就移动给你看。`merge` 和 `rebase` 的区别，做完两关基本就记住了。

它假定你已经知道 Git 是用来保存代码版本的。连 `git add` 是什么都没听过，先看《Pro Git》中文版前两章，再来练习。

## 36 关都学什么

打开后分“主要”和“远程”两个标签，共 36 关：

| 分组 | 关数 | 学什么 | 建议 |
| --- | --- | --- | --- |
| 基础篇 | 4 | commit、branch、merge、rebase | 必做 |
| 高级篇 | 4 | 分离 HEAD、`^` 和 `~`、撤销变更 | 必做，撤销最常用 |
| 移动提交记录 | 4 | cherry-pick、交互式 rebase、暂存与 restore | 建议做 |
| 杂项 | 5 | 只取一个提交、tag、describe | 用到再看 |
| 高级话题 | 3 | 多次 rebase、纠缠的分支 | 可跳过 |
| Push & Pull | 8 | clone、fetch、pull、push、推送被拒绝 | 必做 |
| origin 和它的周边 | 8 | 远程跟踪、push 和 fetch 的参数 | 多人协作再做 |

时间有限，按“基础篇 → 高级篇 → Push & Pull”的顺序做 16 关，日常工作基本够用。

## 过第一关

1. 关掉欢迎窗口，点“基础篇”的 1，看完几页讲解。
2. 右上角的“目标”窗口是要达到的样子，不要关。
3. 在左下角输入 `git commit`，回车，树上多出一个圆点。
4. 再输入一次，和目标一致后会显示“恭喜过关”。

随后的窗口会写明你用了几条命令、标准答案用了几条。第一遍不必追求最少，先看懂为什么能到达目标。

## 卡住了用这几个命令

| 输入 | 作用 |
| --- | --- |
| `hint` | 显示本关提示 |
| `undo` | 撤销上一条命令 |
| `reset` | 本关重来 |
| `show solution` | 播放标准答案，会先问你是否确定 |
| `objective` | 重新看本关要求 |
| `levels` | 回到选关页面 |
| `sandbox` | 退出关卡，进入自由练习 |

实在想不出来就看一遍答案，然后 `reset` 自己再做一次，比一直硬试有效。

## 演练一次“推送被拒绝”

同事先推了代码，你的 push 就会失败，这是新手在工作中最先遇到的麻烦。在沙盒里可以安全地重现，依次输入：

```
git fakeCreateRemote
git fakeTeamwork 2
git commit
git push
```

第一条造出一个远程仓库，第二条假装同事推了两次提交。我们实测到最后一步会报错，说远程和本地产生了分歧。接着输入 `git pull --rebase`，再 `git push` 就成功了。盯着右边的树看一遍，就明白为什么要先拉后推。

带 `fake` 的两条命令只在这个网站里有，真正的 Git 没有。

## 它教不了的

- **不用改文件，也就没有冲突。** 沙盒里随时都能提交，解决代码冲突要到自己的仓库里练。
- **不支持 `git stash` 和 `git diff`。** 我们输入后都提示不支持。临时存放改动、比较代码差异，要在真正的 Git 里学。
- **手机上不方便。** 要一直敲命令，建议用电脑。
