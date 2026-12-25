export type AiGuide = {
  id: string;
  title: string;
  steps: string[];
  /** To paste: a configuration file or a command. */
  code?: { before?: string; text: string };
  note?: string;
  source: { title: string; url: string };
};

// Menu names follow the documentation linked as the source of each program,
// read on 2026-12-25. Check them there before changing a step.
export const aiGuides = (address: string): AiGuide[] => [
  {
    id: "claude",
    title: "Claude",
    steps: [
      "打开 claude.ai/customize/connectors，点「+ Add」，选「Add custom connector」。",
      "粘贴接入地址，点「Continue」。登录方式选「No sign-in」，再点「Add」。",
      "回到对话，点输入框左下角的「+」，在「Connectors」里打开仙人指路。",
    ],
    code: {
      before: "用的是 Claude Code，就在终端运行这一行：",
      text: `claude mcp add --transport http xianrenzhilu ${address}`,
    },
    note: "免费版只能添加一个自定义连接器。团队版和企业版要先由管理员添加。",
    source: {
      title: "Claude 帮助：添加自定义连接器",
      url: "https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp",
    },
  },
  {
    id: "cursor",
    title: "Cursor（现名 Grok Build）",
    steps: [
      "打开用户文件夹下的 .cursor/mcp.json，没有这个文件就新建一个。",
      "粘贴下面的内容。文件里已经有别的服务时，只把 xianrenzhilu 这一项加进 mcpServers。",
      "保存文件，在「Customize」页面确认它已经启用。",
    ],
    code: {
      text: JSON.stringify(
        { mcpServers: { xianrenzhilu: { url: address } } },
        null,
        2,
      ),
    },
    source: {
      title: "Cursor 文档：Model Context Protocol",
      url: "https://cursor.com/docs/mcp",
    },
  },
  {
    id: "vscode",
    title: "VS Code",
    steps: [
      "按 Ctrl+Shift+P（Mac 按 ⇧⌘P），运行「Chat: Open Customizations」，选「MCP Servers」，在 User 一组点「Add Server」。",
      "选「HTTP」，粘贴接入地址，名称填 xianrenzhilu。",
      "依次选「Global」和「Copilot Global」，出现信任提示时确认。",
    ],
    note: "要先在 VS Code 里启用 GitHub Copilot。",
    source: {
      title: "VS Code 文档：MCP servers",
      url: "https://code.visualstudio.com/docs/copilot/customization/mcp-servers",
    },
  },
  {
    id: "cherry-studio",
    title: "Cherry Studio",
    steps: [
      "打开「设置」里的「MCP」，在「MCP 服务器」里点「添加」。",
      "连接方式选可流式传输的 HTTP，URL 填接入地址，启用后等状态变为正常。",
      "打开「工作」，在智能体菜单里点「编辑」，到「MCP」里启用仙人指路。",
    ],
    source: {
      title: "Cherry Studio 文档：MCP 与外部工具",
      url: "https://cherryai.com.cn/docs/zh-cn/advanced-basic/extensions/mcp/",
    },
  },
];
