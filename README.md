# 🤖 AI Reader - 智能网页阅读助手

一个简单易用的 Chrome 扩展，让 AI 帮你阅读和理解网页内容。

## ✨ 功能特性

- 🚀 **一键安装** - 安装时自动申请全站权限
- � **侧边栏模式** - 在浏览器侧边栏中直接与 AI 对话（推荐）
- �🖱️ **右键菜单** - 任意网页右键选择"在侧边栏中用 AI 阅读"或"用 AI 阅读此页"
- 💬 **智能对话** - 支持侧边栏和新标签页两种模式
- 🌊 **流式响应** - 实时显示 AI 回答，无需等待
- 🎯 **智能提取** - 自动提取页面主要内容，过滤广告和无关信息
- 🔄 **实时提取** - 侧边栏模式支持随时提取当前页面内容

## 🚀 快速开始

### 1. 安装服务端依赖

```bash
cd server
npm install
```

### 2. 配置 OpenAI API Key

你的 API Key 已经配置在 `server/.env` 文件中。

### 3. 启动服务端

```bash
cd server
npm start
```

服务端将在 `http://localhost:3001` 启动。

### 4. 加载 Chrome 扩展

1. 打开 Chrome 浏览器
2. 访问 `chrome://extensions/`
3. 开启右上角的"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择当前项目目录（包含 manifest.json 的目录）

### 5. 开始使用

**侧边栏模式（推荐）：**
1. 访问任意网页（如新闻网站）
2. 右键点击页面，选择"在侧边栏中用 AI 阅读"
3. 浏览器右侧会打开侧边栏
4. 点击"提取当前页面内容"按钮
5. 输入你的问题，与 AI 对话

**新标签页模式：**
1. 访问任意网页
2. 右键点击页面，选择"用 AI 阅读此页"
3. 新标签页会自动打开聊天界面
4. 输入你的问题，点击"询问 AI"

## 📁 项目结构

```
ai-reader/
├── manifest.json         # Chrome 扩展配置
├── background.js         # 后台脚本（右键菜单）
├── sidepanel.html       # 侧边栏页面（推荐）
├── sidepanel.js         # 侧边栏页面逻辑
├── chat.html            # 聊天页面（新标签页模式）
├── chat.js              # 聊天页面逻辑
├── popup.html           # 弹出页面
├── server/              # Node.js 服务端
│   ├── package.json     # 服务端依赖
│   ├── server.js        # Express 服务器
│   └── .env            # 环境变量（已配置 API Key）
└── README.md           # 说明文档
```

## 🔧 故障排除

### 问题1：插件加载失败
- 确保选择的是包含 `manifest.json` 的目录
- 检查是否开启了开发者模式
- 尝试刷新扩展页面

### 问题2：AI 无法回答
- 检查服务端是否在运行（访问 http://localhost:3001/health）
- 确认 OpenAI API Key 是否正确配置
- 查看浏览器控制台是否有错误信息

### 问题3：右键菜单不显示
- 刷新网页重试
- 检查插件是否已启用
- 确认插件权限是否正确授予

### 问题4：服务端启动失败
```bash
# 清除缓存重试
cd server
rm -rf node_modules package-lock.json
npm install
npm start
```

## 🎯 使用技巧

**侧边栏模式：**
- 支持 Enter 键快捷发送问题，Shift+Enter 换行
- 可以随时点击"提取当前页面内容"获取最新内容
- 状态指示器显示服务端连接状态
- 支持清空对话重新开始

**通用技巧：**
- 页面内容会自动提取主要文本
- 可以问任何关于页面内容的问题
- AI 会用中文回答
- 支持流式响应，实时显示答案

## 🔗 相关链接

- [OpenAI API Keys](https://platform.openai.com/api-keys)
- [Chrome 扩展开发文档](https://developer.chrome.com/docs/extensions/)

## 📝 注意事项

1. **API Key 安全**：不要将真实 API Key 分享给他人
2. **网络连接**：确保服务端和前端都能正常访问网络
3. **内容长度**：自动截断长内容防止 API 限制
4. **浏览器兼容**：仅支持 Chrome 浏览器

---

🎉 **现在就开始使用 AI Reader，让 AI 帮你更好地理解网页内容！**
