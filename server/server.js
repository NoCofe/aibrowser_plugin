const express = require('express')
const cors = require('cors')
const OpenAI = require('openai')
require('dotenv').config()

const app = express()
const port = 3001

// 中间件
app.use(cors())
app.use(express.json({ limit: '50mb' }))

// 初始化 OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
})

// 健康检查
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    apiKeyConfigured: !!process.env.OPENAI_API_KEY
  })
})

// AI 聊天接口
app.post('/api/chat', async (req, res) => {
  try {
    const { content, question, url, title } = req.body

    if (!content || !question) {
      return res.status(400).json({ error: '缺少必要参数' })
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({ error: '未配置 OpenAI API Key' })
    }

    // 设置响应头为流式传输
    res.setHeader('Content-Type', 'text/plain; charset=utf-8')
    res.setHeader('Transfer-Encoding', 'chunked')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    // 构建系统提示
    const systemPrompt = `你是一个专业的网页内容阅读助手。请根据用户提供的网页内容，用中文回答用户的问题。

要求：
1. 回答要准确、有条理
2. 如果问题与网页内容无关，请礼貌地说明
3. 可以适当总结和提炼关键信息
4. 保持友好和专业的语调

网页信息：
标题：${title || '未知'}
URL：${url || '未知'}
`

    // 调用 OpenAI API
    const stream = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `网页内容：\n${content}\n\n问题：${question}` }
      ],
      stream: true,
      temperature: 0.7,
      max_tokens: 5000
    })

    // 流式返回结果
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || ''
      if (content) {
        const data = JSON.stringify({ content })
        res.write(`data: ${data}\n\n`)
      }
    }

    res.write('data: [DONE]\n\n')
    res.end()

  } catch (error) {
    console.error('OpenAI API 错误:', error)
    
    if (!res.headersSent) {
      res.status(500).json({ 
        error: '服务器错误',
        message: error.message 
      })
    } else {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`)
      res.end()
    }
  }
})

// 错误处理中间件
app.use((error, req, res, next) => {
  console.error('服务器错误:', error)
  res.status(500).json({ error: '内部服务器错误' })
})

// 启动服务器
app.listen(port, () => {
  console.log(`🚀 VoAgentic 服务端运行在 http://localhost:${port}`)
  console.log(`🔑 OpenAI API Key 状态: ${process.env.OPENAI_API_KEY ? '已配置' : '❌ 未配置'}`)
  console.log(`🔗 健康检查: http://localhost:${port}/health`)
})
