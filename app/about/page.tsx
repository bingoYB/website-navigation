import IntentLink from "@/components/IntentLink";
import ListedBadge from "@/components/ListedBadge";
import { ArrowUpRight } from "lucide-react";
import PageData from "@/components/PageData";
import { SubmitButton } from "@/components/SubmitHost";
import Vista from "@/components/Vista";
import Toc from "@/components/content/Toc";
import { Crumbs } from "@/components/content/shared";
import { categories, sites } from "@/data";
import { articles, topics } from "@/data/content";
import { contactEmail, friends, issuesUrl, since } from "@/data/links";
import { promotion } from "@/data/promotion";
import { clarityId, repoUrl } from "@/utils/config";
import { metadataFor, publisher } from "@/utils/seo";

const name = "关于本站";
const description =
  "仙人指路是一个中文网址导航，把实用网站按工具、开发、设计、知识、资讯、生活、娱乐分成七类。这里说明网站怎么收录、怎么检查，以及会用到你的哪些数据。";

export const metadata = metadataFor(
  name + " · 仙人指路",
  description,
  "/about",
);

const contents = [
  { id: "what", text: "这里有什么" },
  { id: "listing", text: "怎么收录" },
  { id: "badge", text: "收录徽章" },
  { id: "checks", text: "怎么保持可用" },
  { id: "ads", text: "广告" },
  { id: "privacy", text: "隐私说明" },
  { id: "friends", text: "友情链接" },
  { id: "contact", text: "源代码与反馈" },
];
const parents = [{ name: "首页", path: "/" }];
const siteCount = new Set(sites.map((site) => site.url)).size;
const groupCount = categories.reduce((sum, { sub }) => sum + sub.length, 0);

export default function About() {
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/about"
        name={name}
        description={description}
        parents={parents}
        type="AboutPage"
        entity={publisher}
      />
      <Crumbs parents={parents} current={name} />
      <header className="masthead">
        <div className="masthead-title">
          <h1>{name}</h1>
        </div>
        <p className="masthead-text">{description}</p>
        <p className="facts">
          <span>
            <b>{siteCount}</b> 个网站
          </span>
          <span>
            <b>{groupCount}</b> 个分组
          </span>
          <span>
            始于 <b>{since}</b> 年
          </span>
        </p>
      </header>
      <div className="leaf">
        <aside className="leaf-margin">
          <Toc items={contents} />
        </aside>
        <div className="leaf-body content-body">
          <h2 id="what">这里有什么</h2>
          <p>
            七个分类就是七卷，每一卷再按用途分成小组。首页可以直接搜索，也可以把常用的网站点亮星标，固定在首页顶部。
          </p>
          <p>
            除了网址，还有三类内容帮你挑选：
            <IntentLink href="/#task-heading">工具指南</IntentLink>
            回答一件事该怎么做，
            <IntentLink href="/topics">{topics.length} 个专题</IntentLink>
            把同一场景的网站放在一起说明，
            <IntentLink href="/articles">{articles.length} 篇文章</IntentLink>
            讲清单个网站能做什么、有哪些限制。涉及功能和额度的说法都附官方资料链接。
          </p>

          <h2 id="listing">怎么收录</h2>
          <ol className="steps">
            <li>
              <strong>推荐</strong>
              <span>在站内填写表单，不需要 GitHub 账号。</span>
            </li>
            <li>
              <strong>审核</strong>
              <span>推荐会公开为 GitHub Issue，随时可以查看进度。</span>
            </li>
            <li>
              <strong>上架</strong>
              <span>通过后放进对应的分组，刷新页面就能看到。</span>
            </li>
          </ol>
          <h3>会收录的网站</h3>
          <ul>
            <li>能正常打开，主要功能不付费也可以试用。</li>
            <li>内容合法、安全，说得清会怎么处理访客的数据。</li>
            <li>有明确的用途，并且能补上目录里还没有的东西。</li>
          </ul>
          <h3>不收录的网站</h3>
          <ul>
            <li>只有宣传页，或者不付费就用不了主要功能。</li>
            <li>搬运他人的影视、游戏或其他作品，没有写明授权。</li>
            <li>赌博、色情、付费翻墙、返利，以及买卖账号、兑换码和证书。</li>
            <li>和已收录的网站几乎一样。</li>
          </ul>
          <p>
            名称和简介由我们试用后重新写，会写明要不要注册、有没有免费额度等限制。推荐内容是公开的，请不要填写联系方式等个人信息。
          </p>
          <SubmitButton />

          <h2 id="badge">收录徽章</h2>
          <p>
            你的网站已经收录了？可以把这枚徽章挂到自己的页面上。挂不挂都不影响收录和排序。
          </p>
          <ListedBadge />

          <h2 id="checks">怎么保持可用</h2>
          <p>
            所有网址每天自动检查一遍。一个网站 3
            次无法访问、期间没有恢复，就会标记为「暂时失效」；恢复后标记自动取消。
          </p>

          <h2 id="ads">广告</h2>
          {promotion ? (
            <p>
              收录不收费。页面上有付费推广的位置，旁边会标明「广告」或「推广」，不影响收录结果和网站排序。位置、价格和要求见
              <IntentLink href="/promote">推广合作</IntentLink>。
            </p>
          ) : (
            <p>
              收录不收费，目前也没有投放广告。页面预留了广告位置，以后如果启用，会在旁边标明「广告」「推广」或「赞助」。想谈合作，请写信到{" "}
              <a href={"mailto:" + contactEmail}>{contactEmail}</a>。
            </p>
          )}

          <h2 id="privacy">隐私说明</h2>
          <ul>
            <li>
              <strong>访问统计</strong>
              ：使用百度统计，另外在自己的数据库里保存匿名的每日总数，例如访客数、来源类别、最先打开的页面、点击和搜索次数。事件只用固定标签，不附带搜索内容、目标网址和用户标识。浏览器里只记下最近访问和使用的日期，用来判断是不是当天第一次。不想被统计，开启浏览器的
              DNT 或 GPC 即可，所有统计都会停用。
            </li>
            {clarityId && (
              <li>
                <strong>热力图和操作录像</strong>
                ：使用微软 Clarity
                了解页面哪里好用、哪里不好用。它会记录打开的页面、点击的位置和链接、滚动、鼠标移动，以及浏览器和设备信息，并用
                Cookie
                区分访客。页面文字和你输入的内容在浏览器里遮盖后才发送。登录后，或收藏、最近访问里有目录以外的网址时，不会录制；「我的收藏」只记下打开过，不记内容。数据由微软保存，按
                <a
                  href="https://privacy.microsoft.com/privacystatement"
                  target="_blank"
                  rel="noopener"
                >
                  微软隐私声明
                </a>
                处理。
              </li>
            )}
            <li>
              <strong>收藏</strong>
              ：未登录时只保存在本浏览器。登录后，账号邮箱和收藏保存在
              Supabase，收藏只有本人可以读写。
            </li>
            <li>
              <strong>最近访问</strong>
              ：只保存在本浏览器，登录后也不会上传，可以在
              <IntentLink href="/me">我的收藏</IntentLink>里清空。
            </li>
            <li>
              <strong>问路签</strong>
              ：只在本浏览器记下当天最后抽到第几签，不会上传。
            </li>
            <li>
              <strong>搜索联想</strong>
              ：输入的内容会发送到 Bing 以获取联想词。
            </li>
            <li>
              <strong>问仙人</strong>
              ：你提问时，那句话会发给 Cloudflare Workers AI
              的模型，用来挑网站和写理由。我们不保存这句话，也不写进日志。按
              Cloudflare
              的说明，提问和回答处理完就不再保留（法律和安全要求的少数情况除外），也不用来训练模型。
            </li>
            <li>
              <strong>交给其他 AI</strong>
              ：选择用秘塔、Kimi 或 ChatGPT
              时，会打开对方的网站并带上你输入的文字，之后由对方按自己的规则处理。
            </li>
            <li>
              <strong>在 AI 里用仙人指路</strong>
              ：<IntentLink href="/ai">接进 AI 程序</IntentLink>
              后，它每查一次，我们只给当天的总次数加一，不记查了什么、是谁查的。
            </li>
            <li>
              <strong>运行日志</strong>
              ：问仙人、AI 程序的查询和推荐网站由 Cloudflare Workers
              处理，它的日志会保留请求的时间、地址等信息，可能包括 IP，最多 7
              天，不包含你填写的内容。
            </li>
            <li>
              <strong>推荐网站</strong>
              ：填写的内容会公开为 GitHub Issue，人机验证由 Cloudflare Turnstile
              完成。
            </li>
          </ul>

          <h2 id="friends">友情链接</h2>
          <ul className="friend-list">
            {friends.map((friend) => (
              <li key={friend.url}>
                <a href={friend.url} target="_blank" rel="noopener">
                  <strong>
                    {friend.name}
                    <ArrowUpRight size={15} />
                  </strong>
                  <span>{friend.desc}</span>
                </a>
              </li>
            ))}
          </ul>

          <h2 id="contact">源代码与反馈</h2>
          <p>
            网站的代码、数据快照和维护文档都在{" "}
            <a href={repoUrl} target="_blank" rel="noopener">
              GitHub 仓库
            </a>
            。网址失效、信息有误或页面出错，请
            <a href={issuesUrl} target="_blank" rel="noopener">
              提交反馈
            </a>
            。
          </p>
        </div>
      </div>
    </div>
  );
}
