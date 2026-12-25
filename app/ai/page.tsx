import IntentLink from "@/components/IntentLink";
import PageData from "@/components/PageData";
import Vista from "@/components/Vista";
import Toc from "@/components/content/Toc";
import { Crumbs } from "@/components/content/shared";
import { sites } from "@/data";
import { metadataFor, origin } from "@/utils/seo";
import { ArrowUpRight } from "lucide-react";
import McpAddress from "./McpAddress";
import { aiGuides } from "./guides";

const name = "在 AI 里用仙人指路";
const count = new Set(
  sites.filter((site) => !site.disabled).map((site) => site.url),
).size;
const description = `把仙人指路接进 Claude、Cursor、VS Code 或 Cherry Studio，说出你想办的事，AI 就能在这里收录的 ${count} 个网站里查找，给你网址和介绍。不用登录，也不收费。`;

export const metadata = metadataFor(
  "在 AI 里用仙人指路：Claude、Cursor、VS Code、Cherry Studio 接入步骤",
  description,
  "/ai",
);

const parents = [{ name: "首页", path: "/" }];
const address = origin + "/mcp";
const guides = aiGuides(address);
const contents = [
  { id: "address", text: "接入地址" },
  ...guides.map(({ id, title }) => ({ id, text: title })),
  { id: "questions", text: "可以这样问" },
  { id: "limits", text: "有什么限制" },
  { id: "records", text: "会记录什么" },
];

export default function AiPage() {
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/ai"
        name={name}
        description={description}
        parents={parents}
        type="WebPage"
        entity={{
          "@type": "HowTo",
          name,
          step: guides.map(({ id, title, steps }) => ({
            "@type": "HowToSection",
            name: title,
            url: origin + "/ai#" + id,
            itemListElement: steps.map((text) => ({
              "@type": "HowToStep",
              text,
            })),
          })),
        }}
        extra={{ citation: guides.map(({ source }) => source.url) }}
      />
      <Crumbs parents={parents} current={name} />
      <header className="masthead">
        <div className="masthead-title">
          <h1>{name}</h1>
        </div>
        <p className="masthead-text">{description}</p>
      </header>
      <div className="leaf">
        <aside className="leaf-margin">
          <Toc items={contents} />
        </aside>
        <div className="leaf-body content-body">
          <h2 id="address">接入地址</h2>
          <McpAddress address={address} />
          <p>
            接入用的是 MCP，一种让 AI
            使用外部工具的通用方式。先复制地址，再按你用的程序往下找步骤；没列出的程序，只要支持远程
            MCP 就能用。
          </p>

          {guides.map(({ id, title, steps, code, note, source }) => (
            <section key={id} aria-labelledby={id}>
              <h2 id={id}>{title}</h2>
              <ol className="steps">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {code?.before && <p>{code.before}</p>}
              {code && (
                <pre tabIndex={0}>
                  <code>{code.text}</code>
                </pre>
              )}
              {note && <p>{note}</p>}
              <p className="start-source">
                官方说明：
                <a href={source.url} target="_blank" rel="noopener">
                  {source.title}
                  <ArrowUpRight size={14} />
                </a>
              </p>
            </section>
          ))}

          <h2 id="questions">可以这样问</h2>
          <ul>
            <li>在仙人指路里找几个能在线合并 PDF 的网站</li>
            <li>我想把录音转成文字，看看仙人指路里有没有合适的</li>
            <li>仙人指路收录了哪些学英语的网站？按适合初学者的程度排一下</li>
            <li>列出仙人指路「图片处理」分组里的网站</li>
          </ul>
          <p>
            问题里带上「仙人指路」，AI
            才清楚要到这里查。第一次查询时，有的程序会先请你同意使用这个工具。
          </p>

          <h2 id="limits">有什么限制</h2>
          <ul>
            <li>
              只能查：可以搜索网站、查看分类和分组。不能改动任何内容，也看不到你的收藏。
            </li>
            <li>一次搜索最多返回 20 个网站，搜索词不超过 100 个字。</li>
            <li>
              同一个 IP 每分钟大约能查 120 次，超过后等一分钟就能继续。
            </li>
            <li>目录有改动时，大约 10 分钟后能查到。</li>
            <li>
              挑哪几个网站、怎么介绍，由 AI
              自己决定，说法可能和站内不同，以网站本身为准。
            </li>
          </ul>

          <h2 id="records">会记录什么</h2>
          <ul>
            <li>
              我们只记每天一共查了多少次，不记查了什么，也不记是谁查的。
            </li>
            <li>
              你和 AI
              的对话留在你用的程序里，发到这里的只有它要查的词，或者分类、分组的名称，查完不保存。
            </li>
            <li>
              网站运行在 Cloudflare
              上，它的运行日志会保留请求的时间、地址等信息，可能包括
              IP，最多 7 天，里面没有查询内容。
            </li>
          </ul>
          <p>
            其他数据怎么处理，见
            <IntentLink href="/about#privacy">隐私说明</IntentLink>。
          </p>
        </div>
      </div>
    </div>
  );
}
