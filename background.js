// 创建右键菜单的函数
function createContextMenus() {
  console.log('VoAgentic: 创建右键菜单');

  // 先清除所有现有菜单
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "ai-read",
      title: "用 VoAgentic 阅读此页",
      contexts: ["page"]
    });

    chrome.contextMenus.create({
      id: "ai-read-sidebar",
      title: "在侧边栏中用 VoAgentic 阅读",
      contexts: ["page"]
    });

    console.log('VoAgentic: 右键菜单创建完成');
  });
}

// 初始化右键菜单
chrome.runtime.onInstalled.addListener(() => {
  console.log('VoAgentic: 扩展安装/更新');
  createContextMenus();
});

// 启动时也创建菜单
chrome.runtime.onStartup.addListener(() => {
  console.log('VoAgentic: 浏览器启动');
  createContextMenus();
});

// 处理扩展图标点击
chrome.action.onClicked.addListener(async (tab) => {
  console.log('VoAgentic: 扩展图标被点击', tab?.url);

  if (!tab?.id) {
    console.warn('VoAgentic: 无效的标签页');
    return;
  }

  try {
    // 立即打开侧边栏
    console.log('VoAgentic: 通过图标点击打开侧边栏', tab.id);
    await chrome.sidePanel.open({ tabId: tab.id });
    console.log('VoAgentic: 侧边栏已通过图标点击打开');

    // 检查是否为受限页面
    if (tab.url.startsWith('chrome://') ||
        tab.url.startsWith('chrome-extension://') ||
        tab.url.startsWith('edge://') ||
        tab.url.startsWith('about:') ||
        tab.url.startsWith('moz-extension://')) {
      console.warn('无法访问浏览器内部页面');
      return;
    }

    // 异步获取页面正文内容
    chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        // 尝试获取主要内容，优先选择 article、main 等语义化标签
        const selectors = [
          'article',
          'main',
          '[role="main"]',
          '.content',
          '.post-content',
          '.entry-content',
          '#content',
          'body'
        ];

        let content = '';
        for (const selector of selectors) {
          const element = document.querySelector(selector);
          if (element) {
            content = element.innerText || element.textContent || '';
            if (content.trim().length > 100) {
              break;
            }
          }
        }

        // 如果没有找到合适的内容，使用 body
        if (!content || content.trim().length < 100) {
          content = document.body.innerText || document.body.textContent || '';
        }

        // 截断内容防止超限（保留前 12000 字符）
        return content.slice(0, 12000);
      }
    }).then(([result]) => {
      const bodyText = result.result;

      if (!bodyText || bodyText.trim().length < 50) {
        console.warn('页面内容太少或无法获取');
      } else {
        // 存储页面内容和 URL 到 storage
        chrome.storage.local.set({
          bodyText,
          url: tab.url,
          title: tab.title,
          timestamp: Date.now()
        });
        console.log('VoAgentic: 通过图标点击，页面内容已存储');
      }
    }).catch(error => {
      console.error('通过图标点击获取页面内容失败:', error);
    });

  } catch (error) {
    console.error('通过图标点击打开侧边栏失败:', error);
  }
});

// 处理右键菜单点击
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  console.log('VoAgentic: 右键菜单被点击', info.menuItemId, tab?.url);

  if (info.menuItemId === "ai-read-sidebar" && tab?.id) {
    try {
      // 先立即打开侧边栏，保持用户手势上下文
      console.log('VoAgentic: 立即打开侧边栏', tab.id);
      await chrome.sidePanel.open({ tabId: tab.id });
      console.log('VoAgentic: 侧边栏已打开');

      // 检查是否为受限页面
      if (tab.url.startsWith('chrome://') ||
          tab.url.startsWith('chrome-extension://') ||
          tab.url.startsWith('edge://') ||
          tab.url.startsWith('about:') ||
          tab.url.startsWith('moz-extension://')) {
        console.warn('无法访问浏览器内部页面');
        return;
      }

      // 异步获取页面正文内容（不阻塞侧边栏打开）
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // 尝试获取主要内容，优先选择 article、main 等语义化标签
          const selectors = [
            'article',
            'main',
            '[role="main"]',
            '.content',
            '.post-content',
            '.entry-content',
            '#content',
            'body'
          ];

          let content = '';
          for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
              content = element.innerText || element.textContent || '';
              if (content.trim().length > 100) {
                break;
              }
            }
          }

          // 如果没有找到合适的内容，使用 body
          if (!content || content.trim().length < 100) {
            content = document.body.innerText || document.body.textContent || '';
          }

          // 截断内容防止超限（保留前 12000 字符）
          return content.slice(0, 12000);
        }
      }).then(([result]) => {
        const bodyText = result.result;

        if (!bodyText || bodyText.trim().length < 50) {
          console.warn('页面内容太少或无法获取');
        } else {
          // 存储页面内容和 URL 到 storage
          chrome.storage.local.set({
            bodyText,
            url: tab.url,
            title: tab.title,
            timestamp: Date.now()
          });
          console.log('VoAgentic: 页面内容已存储');
        }
      }).catch(error => {
        console.error('获取页面内容失败:', error);
      });

    } catch (error) {
      console.error('打开侧边栏失败:', error);
    }
  } else if (info.menuItemId === "ai-read" && tab?.id) {
    try {
      // 先立即打开聊天页面，保持用户手势上下文
      console.log('VoAgentic: 立即打开聊天页面');
      chrome.tabs.create({
        url: chrome.runtime.getURL("chat.html")
      });

      // 检查是否为受限页面
      if (tab.url.startsWith('chrome://') ||
          tab.url.startsWith('chrome-extension://') ||
          tab.url.startsWith('edge://') ||
          tab.url.startsWith('about:') ||
          tab.url.startsWith('moz-extension://')) {
        console.warn('无法访问浏览器内部页面');
        return;
      }

      // 异步获取页面正文内容（不阻塞页面打开）
      chrome.scripting.executeScript({
        target: { tabId: tab.id },
        func: () => {
          // 尝试获取主要内容，优先选择 article、main 等语义化标签
          const selectors = [
            'article',
            'main',
            '[role="main"]',
            '.content',
            '.post-content',
            '.entry-content',
            '#content',
            'body'
          ];

          let content = '';
          for (const selector of selectors) {
            const element = document.querySelector(selector);
            if (element) {
              content = element.innerText || element.textContent || '';
              if (content.trim().length > 100) {
                break;
              }
            }
          }

          // 如果没有找到合适的内容，使用 body
          if (!content || content.trim().length < 100) {
            content = document.body.innerText || document.body.textContent || '';
          }

          // 截断内容防止超限（保留前 12000 字符）
          return content.slice(0, 12000);
        }
      }).then(([result]) => {
        const bodyText = result.result;

        if (!bodyText || bodyText.trim().length < 50) {
          console.warn('页面内容太少或无法获取');
          return;
        }

        // 存储页面内容和 URL 到 storage
        chrome.storage.local.set({
          bodyText,
          url: tab.url,
          title: tab.title,
          timestamp: Date.now()
        });
        console.log('VoAgentic: 页面内容已存储');
      }).catch(error => {
        console.error('获取页面内容失败:', error);
      });

    } catch (error) {
      console.error('打开聊天页面失败:', error);
    }
  }
});
