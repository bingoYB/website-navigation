import PageData from "@/components/PageData";
import StartAddress from "@/components/StartAddress";
import Vista from "@/components/Vista";
import Toc from "@/components/content/Toc";
import { Crumbs } from "@/components/content/shared";
import { startGuides } from "@/data/start";
import { metadataFor, origin } from "@/utils/seo";
import { ArrowUpRight } from "lucide-react";

const name = "设置起始页";
const description =
  "把仙人指路设为起始页，打开浏览器就能看到时间、搜索框和你的常用网站。下面是 Chrome、Edge、Firefox、Safari 和手机上的设置步骤，每种浏览器都附官方说明。";

export const metadata = metadataFor(
  "把仙人指路设为浏览器起始页：Chrome、Edge、Firefox、Safari 设置步骤",
  description,
  "/start",
);

const parents = [{ name: "首页", path: "/" }];

export default function Start() {
  return (
    <div className="wrap detail content-page">
      <Vista />
      <PageData
        path="/start"
        name={name}
        description={description}
        parents={parents}
        type="WebPage"
        entity={{
          "@type": "HowTo",
          name,
          step: startGuides.map(({ id, title, steps }) => ({
            "@type": "HowToSection",
            name: title,
            url: origin + "/start#" + id,
            itemListElement: steps.map((text) => ({
              "@type": "HowToStep",
              text,
            })),
          })),
        }}
        extra={{ citation: startGuides.map(({ source }) => source.url) }}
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
          <Toc
            items={startGuides.map(({ id, title }) => ({ id, text: title }))}
          />
        </aside>
        <div className="leaf-body content-body">
          <StartAddress
            address={origin + "/"}
            guides={startGuides.map(({ id, title }) => ({ id, title }))}
          />
          {startGuides.map(({ id, title, steps, note, source }) => (
            <section key={id} aria-labelledby={id}>
              <h2 id={id}>{title}</h2>
              <ol className="steps">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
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
        </div>
      </div>
    </div>
  );
}
