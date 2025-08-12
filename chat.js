// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', async () => {
    const contentText = document.getElementById('contentText');
    const questionInput = document.getElementById('questionInput');
    const askButton = document.getElementById('askButton');
    const chatHistory = document.getElementById('chatHistory');
    const clearButton = document.getElementById('clearButton');
    const pageTitle = document.getElementById('pageTitle');
    const pageUrl = document.getElementById('pageUrl');
    
    let currentContent = '';
    let currentUrl = '';
    let currentTitle = '';
    let chatMessages = []; // 存储聊天历史
    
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

    function autoResizeTextarea() {
        questionInput.style.height = 'auto';
        questionInput.style.height = Math.min(questionInput.scrollHeight, 100) + 'px';
    }

    // 从 storage 加载页面内容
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
                welcomeMessage.textContent = `页面内容已加载：${currentTitle}。我是VoAgentic，你可以问我关于这个页面的任何问题。`;
            }
        } else {
            contentText.value = '未找到页面内容，请重新右键选择"用 AI 阅读此页"';
            // 更新欢迎消息
            const welcomeMessage = chatHistory.querySelector('.welcome-message .message-text');
            if (welcomeMessage) {
                welcomeMessage.textContent = '未找到页面内容，请重新右键选择"用 AI 阅读此页"。';
            }
        }
    } catch (error) {
        console.error('加载页面内容失败:', error);
        contentText.value = '加载页面内容失败';
        // 更新欢迎消息
        const welcomeMessage = chatHistory.querySelector('.welcome-message .message-text');
        if (welcomeMessage) {
            welcomeMessage.textContent = '页面内容加载失败，请重新尝试。';
        }
    }
    
    // 发送问题到 AI
    async function askAI() {
        const question = questionInput.value.trim();
        if (!question) {
            return;
        }

        if (!currentContent) {
            addMessage('没有页面内容，请重新右键选择"用 AI 阅读此页"', false, false);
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

            if (error.message.includes('Failed to fetch')) {
                addMessage('连接失败，请确保服务端正在运行在 http://localhost:3001', false, false);
            } else {
                addMessage(`请求失败: ${error.message}`, false, false);
            }
        } finally {
            // 恢复输入和按钮
            questionInput.disabled = false;
            askButton.disabled = false;
            questionInput.focus();

            // 自动调整输入框高度
            autoResizeTextarea();
        }
    }

    // 清空对话
    function clearChat() {
        chatMessages = [];
        chatHistory.innerHTML = `
            <div class="welcome-message">
                <div class="ai-message">
                    <div class="message-avatar">🤖</div>
                    <div class="message-content">
                        <div class="message-text">你好！我是VoAgentic，你的智能阅读助手。我已经加载了页面内容，你可以问我关于这个页面的任何问题。</div>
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
