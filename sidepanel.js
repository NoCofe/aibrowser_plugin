// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', async () => {
    const contentText = document.getElementById('contentText');
    const questionInput = document.getElementById('questionInput');
    const askButton = document.getElementById('askButton');
    const clearButton = document.getElementById('clearButton');

    const chatHistory = document.getElementById('chatHistory');
    const pageTitle = document.getElementById('pageTitle');
    const pageUrl = document.getElementById('pageUrl');
    const statusIndicator = document.getElementById('statusIndicator');
    
    let currentContent = '';
    let currentUrl = '';
    let currentTitle = '';
    let chatMessages = []; // 存储聊天历史
    let lastCheckedUrl = ''; // 记录上次检查的URL
    let contentCheckInterval = null; // 页面内容检查定时器
    
    // 聊天界面辅助函数
    function formatTime(date) {
        return date.toLocaleTimeString('zh-CN', {
            hour: '2-digit',
            minute: '2-digit'
        });
    }

    function addMessage(content, isUser = false, showTime = true) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `message ${isUser ? 'user-message' : 'ai-message'}`;

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        if (isUser) {
            avatar.textContent = '👤';
        } else {
            // 使用VoAgentic icon16.png头像
            avatar.innerHTML = `<img src="icon16.png" alt="VoAgentic" style="width: 20px; height: 20px; border-radius: 50%;">`;
        }

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';

        const messageText = document.createElement('div');
        messageText.className = 'message-text';
        messageText.textContent = content;

        messageContent.appendChild(messageText);

        if (showTime) {
            const messageTime = document.createElement('div');
            messageTime.className = 'message-time';
            messageTime.textContent = formatTime(new Date());
            messageContent.appendChild(messageTime);
        }

        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);

        // 移除欢迎消息（如果存在）
        const welcomeMessage = chatHistory.querySelector('.welcome-message');
        if (welcomeMessage) {
            welcomeMessage.remove();
        }

        chatHistory.appendChild(messageDiv);

        // 滚动到底部
        chatHistory.scrollTop = chatHistory.scrollHeight;

        return messageDiv;
    }

    function addTypingIndicator() {
        const messageDiv = document.createElement('div');
        messageDiv.className = 'message ai-message';
        messageDiv.id = 'typing-indicator';

        const avatar = document.createElement('div');
        avatar.className = 'message-avatar';
        avatar.innerHTML = `<img src="icon16.png" alt="VoAgentic" style="width: 20px; height: 20px; border-radius: 50%;">`;

        const messageContent = document.createElement('div');
        messageContent.className = 'message-content';

        const typingDiv = document.createElement('div');
        typingDiv.className = 'typing-indicator';

        const typingText = document.createElement('span');
        typingText.textContent = 'AI正在思考';

        const typingDots = document.createElement('div');
        typingDots.className = 'typing-dots';
        for (let i = 0; i < 3; i++) {
            const dot = document.createElement('div');
            dot.className = 'typing-dot';
            typingDots.appendChild(dot);
        }

        typingDiv.appendChild(typingText);
        typingDiv.appendChild(typingDots);
        messageContent.appendChild(typingDiv);

        messageDiv.appendChild(avatar);
        messageDiv.appendChild(messageContent);

        chatHistory.appendChild(messageDiv);
        chatHistory.scrollTop = chatHistory.scrollHeight;

        return messageDiv;
    }

    function removeTypingIndicator() {
        const typingIndicator = document.getElementById('typing-indicator');
        if (typingIndicator) {
            typingIndicator.remove();
        }
    }

    function updateAIMessage(messageDiv, content) {
        const messageText = messageDiv.querySelector('.message-text');
        if (messageText) {
            messageText.textContent = content;
            chatHistory.scrollTop = chatHistory.scrollHeight;
        }
    }

    // 检查页面是否发生变化
    async function checkPageChanges() {
        try {
            // 获取当前活动标签页
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab || !tab.id) return;

            // 检查URL是否发生变化
            if (tab.url !== lastCheckedUrl) {
                lastCheckedUrl = tab.url;
                console.log('检测到页面URL变化，重新提取内容:', tab.url);

                // 延迟一下让页面加载完成
                setTimeout(async () => {
                    await extractCurrentPageContent();
                }, 1000);
            }
        } catch (error) {
            console.error('检查页面变化失败:', error);
        }
    }

    // 启动页面变化监听
    function startPageChangeMonitoring() {
        // 每2秒检查一次页面变化
        contentCheckInterval = setInterval(checkPageChanges, 2000);

        // 监听标签页更新事件
        if (chrome.tabs && chrome.tabs.onUpdated) {
            chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
                if (changeInfo.status === 'complete' && tab.active) {
                    setTimeout(async () => {
                        await extractCurrentPageContent();
                    }, 500);
                }
            });
        }
    }

    // 停止页面变化监听
    function stopPageChangeMonitoring() {
        if (contentCheckInterval) {
            clearInterval(contentCheckInterval);
            contentCheckInterval = null;
        }
    }

    // 检查服务端连接状态
    async function checkServerStatus() {
        try {
            const response = await fetch('http://localhost:3001/health');
            if (response.ok) {
                statusIndicator.className = 'status-indicator connected';
                statusIndicator.title = '服务端连接正常';
                return true;
            }
        } catch (error) {
            console.error('服务端连接失败:', error);
        }
        statusIndicator.className = 'status-indicator disconnected';
        statusIndicator.title = '服务端连接失败';
        return false;
    }
    
    // 初始检查服务端状态
    await checkServerStatus();
    
    // 定期检查服务端状态
    setInterval(checkServerStatus, 30000);
    
    // 提取当前页面内容
    async function extractCurrentPageContent() {
        try {
            // 获取当前活动标签页
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab) {
                throw new Error('无法获取当前标签页');
            }

            // 检查是否为受限页面
            if (tab.url.startsWith('chrome://') ||
                tab.url.startsWith('chrome-extension://') ||
                tab.url.startsWith('edge://') ||
                tab.url.startsWith('about:') ||
                tab.url.startsWith('moz-extension://')) {
                throw new Error('无法访问浏览器内部页面，请在普通网页上使用此功能');
            }

            // 注入脚本提取内容
            const [result] = await chrome.scripting.executeScript({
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
                    return {
                        content: content.slice(0, 12000),
                        title: document.title,
                        url: window.location.href
                    };
                }
            });
            
            const pageData = result.result;
            
            if (!pageData.content || pageData.content.trim().length < 50) {
                throw new Error('页面内容太少或无法获取');
            }
            
            currentContent = pageData.content;
            currentUrl = pageData.url;
            currentTitle = pageData.title;
            
            contentText.value = currentContent;
            pageTitle.textContent = currentTitle;
            
            // 存储到 storage 供其他页面使用
            await chrome.storage.local.set({ 
                bodyText: currentContent, 
                url: currentUrl,
                title: currentTitle,
                timestamp: Date.now()
            });
            
            // 内容提取成功，更新欢迎消息
            const welcomeMessage = chatHistory.querySelector('.welcome-message .message-text');
            if (welcomeMessage) {
                welcomeMessage.textContent = `页面内容已加载：${currentTitle}。你可以问我关于这个页面的任何问题。`;
            } else {
                // 如果没有欢迎消息，说明已经有对话了，添加一条系统消息
                if (chatMessages.length > 0) {
                    addMessage(`📄 页面内容已更新：${currentTitle}`, false, true);
                }
            }
            
        } catch (error) {
            console.error('提取页面内容失败:', error);

            if (error.message.includes('浏览器内部页面')) {
                contentText.value = `⚠️ 无法提取内容：当前页面是浏览器内部页面

请在以下类型的页面使用此功能：
• 新闻网站 (如 news.sina.com.cn)
• 博客文章
• 维基百科
• 技术文档
• 其他普通网页

不支持的页面类型：
• chrome:// 开头的页面
• 扩展管理页面
• 浏览器设置页面
• 新标签页

请切换到普通网页后重试。`;
            } else {
                contentText.value = `提取失败: ${error.message}`;
            }

            // 提取失败，更新欢迎消息
            const welcomeMessage = chatHistory.querySelector('.welcome-message .message-text');
            if (welcomeMessage) {
                welcomeMessage.textContent = '页面内容提取失败，请刷新页面重试。';
            }
        }
    }
    
    // 从 storage 加载页面内容
    async function loadStoredContent() {
        try {
            const result = await chrome.storage.local.get(['bodyText', 'url', 'title']);
            if (result.bodyText) {
                currentContent = result.bodyText;
                currentUrl = result.url || '';
                currentTitle = result.title || '未知页面';
                
                contentText.value = currentContent;
                pageTitle.textContent = currentTitle;

                // 更新欢迎消息
                const welcomeMessage = chatHistory.querySelector('.welcome-message .message-text');
                if (welcomeMessage) {
                    welcomeMessage.textContent = `页面内容已加载：${currentTitle}。你可以问我关于这个页面的任何问题。`;
                }
            }
        } catch (error) {
            console.error('加载存储内容失败:', error);
        }
    }
    
    // 初始加载存储的内容，如果没有则自动提取
    await loadStoredContent();

    // 如果没有内容，自动提取当前页面内容
    if (!currentContent) {
        await extractCurrentPageContent();
    }

    // 启动页面变化监听
    startPageChangeMonitoring();
    
    // 发送问题到 AI
    async function askAI() {
        const question = questionInput.value.trim();
        if (!question) {
            return;
        }

        if (!currentContent) {
            addMessage('请先提取页面内容再开始对话。', false, false);
            return;
        }

        // 检查服务端状态
        const serverOk = await checkServerStatus();
        if (!serverOk) {
            addMessage('服务端连接失败，请确保服务端正在运行在 http://localhost:3001', false, false);
            return;
        }

        // 添加用户消息到聊天历史
        addMessage(question, true);
        chatMessages.push({ role: 'user', content: question, timestamp: new Date() });

        // 清空输入框
        questionInput.value = '';

        // 禁用输入和按钮
        questionInput.disabled = true;
        askButton.disabled = true;

        // 添加打字指示器
        const typingIndicator = addTypingIndicator();

        try {
            const response = await fetch('http://localhost:3001/api/chat', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    content: currentContent,
                    question: question,
                    url: currentUrl,
                    title: currentTitle
                })
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            // 移除打字指示器
            removeTypingIndicator();

            // 添加AI消息占位符
            const aiMessageDiv = addMessage('', false, true);
            let fullAnswer = '';

            // 处理流式响应
            const reader = response.body.getReader();

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                const chunk = new TextDecoder().decode(value);
                const lines = chunk.split('\n');

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        const data = line.slice(6);
                        if (data === '[DONE]') {
                            // 保存完整的AI回答到聊天历史
                            chatMessages.push({
                                role: 'assistant',
                                content: fullAnswer,
                                timestamp: new Date()
                            });
                            return;
                        }

                        try {
                            const parsed = JSON.parse(data);
                            if (parsed.content) {
                                fullAnswer += parsed.content;
                                updateAIMessage(aiMessageDiv, fullAnswer);
                            }
                        } catch (e) {
                            // 忽略解析错误
                        }
                    }
                }
            }

        } catch (error) {
            console.error('请求失败:', error);
            removeTypingIndicator();
            addMessage(`请求失败: ${error.message}`, false, false);
        } finally {
            // 恢复输入和按钮
            questionInput.disabled = false;
            askButton.disabled = false;
            questionInput.focus();

            // 自动调整输入框高度
            autoResizeTextarea();
        }
    }
    
    // 自动调整输入框高度
    function autoResizeTextarea() {
        questionInput.style.height = 'auto';
        questionInput.style.height = Math.min(questionInput.scrollHeight, 100) + 'px';
    }

    // 清空对话
    function clearChat() {
        chatMessages = [];
        chatHistory.innerHTML = `
            <div class="welcome-message">
                <div class="ai-message">
                    <div class="message-avatar">🤖</div>
                    <div class="message-content">
                        <div class="message-text">你好！我是你的AI阅读助手。请先提取页面内容，然后你可以问我关于这个页面的任何问题。</div>
                    </div>
                </div>
            </div>
        `;
        questionInput.value = '';
        questionInput.focus();
        autoResizeTextarea();
    }
    
    // 绑定事件
    askButton.addEventListener('click', askAI);
    clearButton.addEventListener('click', clearChat);
    
    questionInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            askAI();
        }
    });

    // 输入框自动调整高度
    questionInput.addEventListener('input', autoResizeTextarea);

    // 初始化
    autoResizeTextarea();
    questionInput.focus();
});
