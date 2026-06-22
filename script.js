/**
 * DeepSeek V4 Flash API 沙盒 - 主脚本
 * 功能：对话补全 & FIM 补全
 */
(function () {
    'use strict';

    // ========================================================================
    // DOM 引用
    // ========================================================================
    const $ = (id) => document.getElementById(id);

    const apiKeyInput = $('apiKeyInput');
    const statusDot = $('statusDot');
    const chatMessages = $('chatMessages');
    const chatInput = $('chatInput');
    const sendBtn = $('sendBtn');
    const systemPrompt = $('systemPrompt');
    const chatModel = $('chatModel');
    const chatTemp = $('chatTemp');
    const chatTempVal = $('chatTempVal');
    const chatMaxTokens = $('chatMaxTokens');
    const chatTopP = $('chatTopP');
    const chatTopPVal = $('chatTopPVal');
    const chatStream = $('chatStream');
    const chatThinking = $('chatThinking');
    const reasoningGroup = $('reasoningGroup');
    const reasoningEffort = $('reasoningEffort');
    const thinkingHint = $('thinkingHint');
    const tempGroup = $('tempGroup');
    const topPGroup = $('topPGroup');
    const clearMessagesBtn = $('clearMessagesBtn');
    const clearChatBtn = $('clearChatBtn');
    const clearCacheBtn = $('clearCacheBtn');
    const fontSizeInput = $('fontSizeInput');
    const fontSizeInc = $('fontSizeInc');
    const fontSizeDec = $('fontSizeDec');

    const fimPrompt = $('fimPrompt');
    const fimSuffix = $('fimSuffix');
    const fimMaxTokens = $('fimMaxTokens');
    const fimModel = $('fimModel');
    const fimTemp = $('fimTemp');
    const fimTempVal = $('fimTempVal');
    const fimTopP = $('fimTopP');
    const fimTopPVal = $('fimTopPVal');
    const fimStream = $('fimStream');
    const fimEcho = $('fimEcho');
    const fimSendBtn = $('fimSendBtn');
    const fimClearBtn = $('fimClearBtn');
    const fimCopyBtn = $('fimCopyBtn');
    const fimOutput = $('fimOutput');

    const toastContainer = $('toastContainer');

    // ========================================================================
    // 常量
    // ========================================================================
    const SETTINGS_KEY = 'deepseek_chat_settings';

    // ========================================================================
    // 状态
    // ========================================================================
    let abortController = null;
    let isGenerating = false;
    let chatHistory = [];
    let msgCounter = 0;

    // ========================================================================
    // 工具函数
    // ========================================================================

    /** 获取 API Key，若为空则弹出提示 */
    function getApiKey() {
        const key = apiKeyInput.value.trim();
        if (!key) {
            showToast('请先在顶部输入 API Key', 'error');
            return null;
        }
        return key;
    }

    /** 显示 Toast 通知 */
    function showToast(msg, type = 'info') {
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.textContent = msg;
        toastContainer.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transition = 'opacity 0.3s';
            setTimeout(() => el.remove(), 300);
        }, 3000);
    }

    /** 更新连接状态指示点 */
    function updateStatus(online) {
        statusDot.classList.toggle('online', online);
    }

    /** 错误日志开关（从 properties.txt 读取，默认 true） */
    let errorLogEnabled = true;

    /** 异常时通过 console.log 输出时间与简要原因；Toast 由调用方处理 */
    function logError(context, message) {
        if (!errorLogEnabled) return;
        const now = new Date().toISOString();
        console.log(`[${now}] [${context}] ${message}`);
    }

    /** HTML 转义 */
    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    /** 滚动到底部 */
    function scrollToBottom(el) {
        requestAnimationFrame(() => {
            el.scrollTop = el.scrollHeight;
        });
    }

    /** 自动调整 textarea 高度 */
    function autoResize(el) {
        el.style.height = 'auto';
        el.style.height = Math.min(el.scrollHeight, 150) + 'px';
    }

    /** 将字体大小应用到聊天消息区域 */
    function applyFontSize() {
        const val = parseInt(fontSizeInput.value, 10);
        if (val > 0) {
            chatMessages.style.fontSize = val + 'px';
        }
    }

    /** 验证字体输入值，确保为正整数 */
    function validateFontSize(val) {
        const num = parseInt(val, 10);
        if (isNaN(num) || num < 1) {
            showToast('字体大小必须为正整数', 'error');
            fontSizeInput.value = 14;
            return false;
        }
        return true;
    }

    // ========================================================================
    // 参数持久化（localStorage 缓存，不含 API Key）
    // ========================================================================

    /** 收集当前聊天参数设置 */
    function collectChatSettings() {
        return {
            model: chatModel.value,
            systemPrompt: systemPrompt.value,
            temperature: chatTemp.value,
            maxTokens: chatMaxTokens.value,
            topP: chatTopP.value,
            stream: chatStream.checked,
            thinking: chatThinking.checked,
            reasoningEffort: reasoningEffort.value,
            fontSize: fontSizeInput.value,
        };
    }

    /** 将聊天参数保存到 localStorage */
    function saveSettings() {
        try {
            const settings = collectChatSettings();
            localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
        } catch {
            /* 存储失败静默忽略 */
        }
    }

    /** 将设置对象应用到 UI 控件 */
    function applySettingsToUI(s) {
        if (!s) return;
        if (s.model) chatModel.value = s.model;
        if (s.systemPrompt != null) systemPrompt.value = s.systemPrompt;
        if (s.temperature != null) {
            chatTemp.value = s.temperature;
            chatTempVal.textContent = parseFloat(s.temperature).toFixed(2);
        }
        if (s.maxTokens != null) chatMaxTokens.value = s.maxTokens;
        if (s.topP != null) {
            chatTopP.value = s.topP;
            chatTopPVal.textContent = parseFloat(s.topP).toFixed(2);
        }
        if (s.stream != null) chatStream.checked = s.stream;
        if (s.thinking != null) {
            chatThinking.checked = s.thinking;
        }
        if (s.reasoningEffort) reasoningEffort.value = s.reasoningEffort;
        if (s.fontSize) {
            fontSizeInput.value = parseInt(s.fontSize, 10) || 14;
            applyFontSize();
        }

        // 根据加载后的 thinking 状态同步 UI
        updateThinkingUI();
        // 同步对话框标题（流式/非流式）
        updateChatSubtitle();
    }

    /** 从 properties.txt 解析默认设置 */
    async function loadDefaultsFromFile() {
        try {
            const resp = await fetch('properties.txt');
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const text = await resp.text();
            const get = (key) => {
                const m = text.match(new RegExp('^' + key.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&') + '\\s*=\\s*(.+)$', 'm'));
                return m ? m[1].trim() : null;
            };
            return {
                model: get('model') || 'deepseek-v4-flash',
                systemPrompt: get('system-prompt') || 'You are a helpful assistant',
                temperature: parseFloat(get('temperature')) || 1,
                maxTokens: parseInt(get('max-tokens'), 10) || 4096,
                topP: parseFloat(get('top-p')) || 1,
                stream: get('stream') === 'true',
                thinking: get('thinking') === 'true',
                reasoningEffort: get('reasoning-effort') || 'high',
                fontSize: parseInt(get('font-size'), 10) || 14,
            };
        } catch {
            logError('loadDefaultsFromFile', '读取 properties.txt 失败');
            return null;
        }
    }

    /** 从 localStorage 恢复聊天参数到界面；缓存为空时从配置文件载入默认值 */
    async function loadSettings() {
        try {
            const raw = localStorage.getItem(SETTINGS_KEY);
            if (raw) {
                const s = JSON.parse(raw);
                applySettingsToUI(s);
                return;
            }

            // 缓存为空 → 从 properties.txt 加载默认值并写入 localStorage
            const defaults = await loadDefaultsFromFile();
            if (defaults) {
                applySettingsToUI(defaults);
                localStorage.setItem(SETTINGS_KEY, JSON.stringify(defaults));
                showToast('已从配置文件加载默认设置', 'info');
            }
        } catch {
            logError('loadSettings', '恢复聊天参数设置失败');
        }
    }

    // ========================================================================
    // 标签切换
    // ========================================================================
    document.querySelectorAll('.sidebar .nav-item[data-tab]').forEach((item) => {
        item.addEventListener('click', () => {
            document.querySelectorAll('.sidebar .nav-item').forEach((n) => n.classList.remove('active'));
            item.classList.add('active');
            document.querySelectorAll('.tab-content').forEach((t) => t.classList.remove('active'));
            document.getElementById('tab-' + item.dataset.tab).classList.add('active');
        });
    });

    // ========================================================================
    // 滑块联动 & 自动保存
    // ========================================================================
    chatTemp.addEventListener('input', () => {
        chatTempVal.textContent = parseFloat(chatTemp.value).toFixed(2);
        saveSettings();
    });
    chatTopP.addEventListener('input', () => {
        chatTopPVal.textContent = parseFloat(chatTopP.value).toFixed(2);
        saveSettings();
    });
    fimTemp.addEventListener('input', () => {
        fimTempVal.textContent = parseFloat(fimTemp.value).toFixed(2);
    });
    fimTopP.addEventListener('input', () => {
        fimTopPVal.textContent = parseFloat(fimTopP.value).toFixed(2);
    });

    // ========================================================================
    // 思考模式切换
    // ========================================================================
    /** 切换思考模式联动 UI */
    function updateThinkingUI() {
        const enabled = chatThinking.checked;
        reasoningGroup.classList.toggle('disabled-by-thinking', !enabled);
        thinkingHint.classList.toggle('visible', enabled);
        tempGroup.classList.toggle('disabled-by-thinking', enabled);
        topPGroup.classList.toggle('disabled-by-thinking', enabled);
        saveSettings();
    }

    chatThinking.addEventListener('change', updateThinkingUI);

    // ========================================================================
    // 消息渲染
    // ========================================================================

    /** 简易 Markdown 格式化 */
    function formatContent(text) {
        let html = escapeHtml(text);
        // 代码块
        html = html.replace(
            /```(\w*)\n([\s\S]*?)```/g,
            '<pre style="background:var(--bg-primary);padding:12px;border-radius:6px;overflow-x:auto;font-size:0.85rem;margin:8px 0;"><code>$2</code></pre>'
        );
        // 行内代码
        html = html.replace(
            /`([^`]+)`/g,
            '<code style="background:var(--bg-primary);padding:2px 6px;border-radius:3px;font-size:0.85rem;">$1</code>'
        );
        // 加粗
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
        // 换行
        html = html.replace(/\n/g, '<br>');
        return html;
    }

    /** 渲染聊天消息（含思考内容） */
    function renderChatMessage(contentEl, content, thinking) {
        let html = '';

        if (thinking) {
            html += `<div class="thinking-block">
                <div class="thinking-header" onclick="this.nextElementSibling.classList.toggle('open')">🤔 思考过程 (点击展开/收起)</div>
                <div class="thinking-body">${escapeHtml(thinking)}</div>
            </div>`;
        }

        if (content) {
            html += formatContent(content);
        }

        contentEl.innerHTML = html;
        scrollToBottom(chatMessages);
    }

    /** 添加 Token 用量信息 */
    function addTokenInfo(contentEl, usage) {
        const div = document.createElement('div');
        div.style.cssText =
            'color:var(--text-muted);font-size:0.75rem;margin-top:12px;padding-top:8px;border-top:1px solid var(--border);';
        div.textContent = `⚡ ${usage.prompt_tokens || '?'} 输入 → ${usage.completion_tokens || '?'} 输出 (总计 ${usage.total_tokens || '?'})`;
        contentEl.appendChild(div);
    }

    /** 添加消息到聊天区域 */
    function addMessage(role, content, placeholder = false) {
        const id = `msg-${++msgCounter}`;
        const div = document.createElement('div');
        div.className = `message ${role}`;
        div.dataset.msgId = id;

        const roleLabel = { user: '你', assistant: 'DeepSeek', system: '系统' };
        let html = `<div class="role-badge">${roleLabel[role] || role}</div>`;
        html += `<div class="msg-content">${
            placeholder
                ? '<div class="typing-indicator"><span></span><span></span><span></span></div>'
                : escapeHtml(content)
        }</div>`;

        if (role === 'assistant' && !placeholder) {
            html += `<button class="copy-btn" onclick="window.copyMsgContent(this.parentElement)">📋 复制</button>`;
        }

        div.innerHTML = html;
        chatMessages.appendChild(div);
        scrollToBottom(chatMessages);
        return id;
    }

    /** 复制消息内容（全局函数，供内联 onclick 调用） */
    window.copyMsgContent = function (msgEl) {
        const content = msgEl.querySelector('.msg-content')?.innerText || '';
        navigator.clipboard
            .writeText(content)
            .then(() => showToast('已复制到剪贴板', 'success'))
            .catch(() => showToast('复制失败', 'error'));
    };

    // ========================================================================
    // 对话补全 - API 调用
    // ========================================================================

    /** 流式请求对话补全 */
    async function streamChatCompletion(apiKey, body, contentEl) {
        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
                Accept: 'text/event-stream',
            },
            body: JSON.stringify(body),
            signal: abortController.signal,
        });

        if (!response.ok) {
            const errText = await response.text();
            let errMsg;
            try {
                const err = JSON.parse(errText);
                errMsg = err.error?.message || err.message || errText;
            } catch {
                errMsg = errText;
            }
            throw new Error(`HTTP ${response.status}: ${errMsg}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullContent = '';
        let thinkingContent = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith('data: ')) continue;
                const data = trimmed.slice(6);
                if (data === '[DONE]') continue;

                try {
                    const chunk = JSON.parse(data);
                    const delta = chunk.choices?.[0]?.delta || {};
                    const finishReason = chunk.choices?.[0]?.finish_reason;

                    if (delta.reasoning_content) {
                        thinkingContent += delta.reasoning_content;
                    }
                    if (delta.content) {
                        fullContent += delta.content;
                    }

                    renderChatMessage(contentEl, fullContent, thinkingContent);

                    if (finishReason && chunk.usage) {
                        addTokenInfo(contentEl, chunk.usage);
                    }
                } catch {
                    /* skip parse errors */
                }
            }
        }

        // 处理 buffer 剩余内容
        processRemainingBuffer(buffer, (chunk) => {
            const delta = chunk.choices?.[0]?.delta || {};
            if (delta.reasoning_content) thinkingContent += delta.reasoning_content;
            if (delta.content) fullContent += delta.content;
            renderChatMessage(contentEl, fullContent, thinkingContent);
            if (chunk.usage) addTokenInfo(contentEl, chunk.usage);
        });
    }

    /** 非流式请求对话补全 */
    async function nonStreamChatCompletion(apiKey, body, contentEl) {
        body.stream = false;
        const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
                Accept: 'application/json',
            },
            body: JSON.stringify(body),
            signal: abortController.signal,
        });

        if (!response.ok) {
            const errText = await response.text();
            let errMsg;
            try {
                const err = JSON.parse(errText);
                errMsg = err.error?.message || err.message || errText;
            } catch {
                errMsg = errText;
            }
            throw new Error(`HTTP ${response.status}: ${errMsg}`);
        }

        const result = await response.json();
        const choice = result.choices?.[0];
        const content = choice?.message?.content || '';
        const reasoning = choice?.message?.reasoning_content || '';

        renderChatMessage(contentEl, content, reasoning);

        if (result.usage) {
            addTokenInfo(contentEl, result.usage);
        }
    }

    /** 发送聊天消息 */
    async function sendMessage() {
        const text = chatInput.value.trim();
        if (!text || isGenerating) return;

        const apiKey = getApiKey();
        if (!apiKey) return;

        // 添加用户消息
        addMessage('user', text);
        chatInput.value = '';
        autoResize(chatInput);

        // 构建 messages 数组
        const systemText = systemPrompt.value.trim();
        const messages = [];
        if (systemText) {
            messages.push({ role: 'system', content: systemText });
        }
        chatHistory.forEach((m) => messages.push({ role: m.role, content: m.content }));
        messages.push({ role: 'user', content: text });

        // 添加 AI 占位符
        const assistantMsgId = addMessage('assistant', '', true);
        const msgContentEl = document.querySelector(`[data-msg-id="${assistantMsgId}"] .msg-content`);
        if (!msgContentEl) return;

        isGenerating = true;
        sendBtn.disabled = true;
        sendBtn.innerHTML = '<span>生成中…</span>';

        const isStreaming = chatStream.checked;

        const body = {
            model: chatModel.value,
            messages,
            max_tokens: parseInt(chatMaxTokens.value) || 4096,
            temperature: parseFloat(chatTemp.value),
            top_p: parseFloat(chatTopP.value),
            stream: isStreaming,
        };

        if (chatThinking.checked) {
            body.thinking = { type: 'enabled' };
            body.reasoning_effort = reasoningEffort.value;
        } else {
            // 显式关闭思考模式（API 默认开启，必须显式传递 disabled）
            body.thinking = { type: 'disabled' };
        }

        abortController = new AbortController();

        try {
            if (isStreaming) {
                await streamChatCompletion(apiKey, body, msgContentEl);
            } else {
                await nonStreamChatCompletion(apiKey, body, msgContentEl);
            }

            // 保存对话历史
            const assistantContent = msgContentEl.innerText || msgContentEl.textContent;
            chatHistory.push({ role: 'user', content: text });
            chatHistory.push({ role: 'assistant', content: assistantContent });

            updateStatus(true);
        } catch (err) {
            if (err.name === 'AbortError') {
                msgContentEl.innerHTML += '\n\n<em style="color:var(--text-muted);">[已取消]</em>';
                showToast('已取消生成', 'info');
            } else {
                const errMsg = err.message || '请求失败';
                msgContentEl.innerHTML = `<span style="color:var(--red);">错误: ${escapeHtml(errMsg)}</span>`;
                showToast('请求失败: ' + errMsg, 'error');
                logError('chatCompletion', errMsg);
                updateStatus(false);
            }
        } finally {
            isGenerating = false;
            sendBtn.disabled = false;
            sendBtn.innerHTML = '<span>发送</span><span style="font-size:1.1rem;">→</span>';
            abortController = null;
            scrollToBottom(chatMessages);
        }
    }

    // ========================================================================
    // FIM 补全 - API 调用
    // ========================================================================

    /** 处理 SSE buffer 中剩余的数据行 */
    function processRemainingBuffer(buffer, onChunk) {
        if (!buffer.trim()) return;
        const trimmed = buffer.trim();
        if (!trimmed.startsWith('data: ')) return;
        const data = trimmed.slice(6);
        if (data === '[DONE]') return;
        try {
            const chunk = JSON.parse(data);
            onChunk(chunk);
        } catch {
            /* skip */
        }
    }

    /** 流式请求 FIM 补全 */
    async function streamFim(apiKey, body) {
        const response = await fetch('https://api.deepseek.com/beta/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
                Accept: 'text/event-stream',
            },
            body: JSON.stringify(body),
            signal: abortController.signal,
        });

        if (!response.ok) {
            const errText = await response.text();
            let errMsg;
            try {
                const err = JSON.parse(errText);
                errMsg = err.error?.message || err.message || errText;
            } catch {
                errMsg = errText;
            }
            throw new Error(`HTTP ${response.status}: ${errMsg}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let fullText = '';
        let usageInfo = null;

        function renderFimOutput() {
            let display = fullText;
            if (usageInfo) {
                display += `\n\n---\n⚡ Tokens: ${usageInfo.prompt_tokens || '?'} 输入 → ${usageInfo.completion_tokens || '?'} 输出 (总计 ${usageInfo.total_tokens || '?'})`;
            }
            fimOutput.innerHTML = `<pre style="white-space:pre-wrap;word-break:break-word;margin:0;">${escapeHtml(display)}</pre>`;
        }

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                const trimmed = line.trim();
                if (!trimmed || !trimmed.startsWith('data: ')) continue;
                const data = trimmed.slice(6);
                if (data === '[DONE]') continue;

                try {
                    const chunk = JSON.parse(data);
                    const text = chunk.choices?.[0]?.text || '';
                    if (text) fullText += text;
                    if (chunk.usage) usageInfo = chunk.usage;
                    renderFimOutput();
                } catch {
                    /* skip */
                }
            }
        }

        processRemainingBuffer(buffer, (chunk) => {
            const text = chunk.choices?.[0]?.text || '';
            if (text) fullText += text;
            if (chunk.usage) usageInfo = chunk.usage;
        });

        renderFimOutput();
    }

    /** 非流式请求 FIM 补全 */
    async function nonStreamFim(apiKey, body) {
        body.stream = false;
        const response = await fetch('https://api.deepseek.com/beta/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
                Accept: 'application/json',
            },
            body: JSON.stringify(body),
            signal: abortController.signal,
        });

        if (!response.ok) {
            const errText = await response.text();
            let errMsg;
            try {
                const err = JSON.parse(errText);
                errMsg = err.error?.message || err.message || errText;
            } catch {
                errMsg = errText;
            }
            throw new Error(`HTTP ${response.status}: ${errMsg}`);
        }

        const result = await response.json();
        const text = result.choices?.[0]?.text || '';
        let display = text;
        if (result.usage) {
            display += `\n\n---\n⚡ Tokens: ${result.usage.prompt_tokens || '?'} 输入 → ${result.usage.completion_tokens || '?'} 输出 (总计 ${result.usage.total_tokens || '?'})`;
        }
        fimOutput.innerHTML = `<pre style="white-space:pre-wrap;word-break:break-word;margin:0;">${escapeHtml(display)}</pre>`;
    }

    /** 发送 FIM 补全请求 */
    async function sendFim() {
        if (isGenerating) return;
        const apiKey = getApiKey();
        if (!apiKey) return;

        const prompt = fimPrompt.value.trim();
        if (!prompt) {
            showToast('请输入 Prompt', 'error');
            return;
        }

        isGenerating = true;
        fimSendBtn.disabled = true;
        fimSendBtn.innerHTML = '<span>生成中…</span>';
        fimOutput.innerHTML = '<div class="typing-indicator" style="padding:20px;"><span></span><span></span><span></span></div>';

        const suffix = fimSuffix.value.trim() || null;
        const isStreaming = fimStream.checked;

        const body = {
            model: fimModel.value,
            prompt,
            max_tokens: parseInt(fimMaxTokens.value) || 1024,
            temperature: parseFloat(fimTemp.value),
            top_p: parseFloat(fimTopP.value),
            stream: isStreaming,
            echo: fimEcho.checked,
        };
        if (suffix) body.suffix = suffix;

        abortController = new AbortController();

        try {
            if (isStreaming) {
                await streamFim(apiKey, body);
            } else {
                await nonStreamFim(apiKey, body);
            }
            updateStatus(true);
        } catch (err) {
            if (err.name === 'AbortError') {
                fimOutput.innerHTML = '<div class="placeholder">[已取消]</div>';
                showToast('已取消生成', 'info');
            } else {
                const errMsg = err.message || '请求失败';
                fimOutput.innerHTML = `<div style="color:var(--red);padding:16px;">错误: ${escapeHtml(errMsg)}</div>`;
                showToast('请求失败: ' + errMsg, 'error');
                logError('fimCompletion', errMsg);
                updateStatus(false);
            }
        } finally {
            isGenerating = false;
            fimSendBtn.disabled = false;
            fimSendBtn.innerHTML = '<span>生成补全</span><span style="font-size:1.1rem;">✨</span>';
            abortController = null;
        }
    }

    // ========================================================================
    // 事件绑定
    // ========================================================================

    // -- 聊天 --
    chatInput.addEventListener('input', () => autoResize(chatInput));

    chatInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    sendBtn.addEventListener('click', sendMessage);

    // -- 更新对话框标题（流式/非流式） --
    const chatSubtitle = $('chatSubtitle');
    function updateChatSubtitle() {
        chatSubtitle.textContent = '对话补全 · ' + (chatStream.checked ? '流式响应' : '非流式响应');
    }

    // -- 聊天参数变更自动保存 --
    chatModel.addEventListener('change', saveSettings);
    systemPrompt.addEventListener('change', saveSettings);
    chatMaxTokens.addEventListener('change', saveSettings);
    chatStream.addEventListener('change', () => {
        updateChatSubtitle();
        saveSettings();
    });
    reasoningEffort.addEventListener('change', saveSettings);

    // -- 字体大小控制 --
    fontSizeInc.addEventListener('click', () => {
        let val = parseInt(fontSizeInput.value, 10) || 14;
        val = Math.min(val + 1, 72);
        fontSizeInput.value = val;
        applyFontSize();
        saveSettings();
    });

    fontSizeDec.addEventListener('click', () => {
        let val = parseInt(fontSizeInput.value, 10) || 14;
        val = Math.max(val - 1, 1);
        fontSizeInput.value = val;
        applyFontSize();
        saveSettings();
    });

    fontSizeInput.addEventListener('change', () => {
        const val = fontSizeInput.value.trim();
        if (!validateFontSize(val)) return;
        applyFontSize();
        saveSettings();
    });

    fontSizeInput.addEventListener('input', () => {
        // 实时预览，输入过程中也应用
        const val = parseInt(fontSizeInput.value, 10);
        if (!isNaN(val) && val > 0) {
            chatMessages.style.fontSize = val + 'px';
        }
    });

    // 页面加载时默认应用字体大小
    applyFontSize();

    function clearMessages() {
        chatMessages.innerHTML = `
            <div class="message system">
                <div class="msg-content">对话已清空。开始新对话吧！</div>
            </div>`;
        chatHistory = [];
    }

    clearMessagesBtn.addEventListener('click', clearMessages);
    clearChatBtn.addEventListener('click', () => {
        // 切换到聊天标签
        document.querySelectorAll('.sidebar .nav-item').forEach((n) => n.classList.remove('active'));
        document.querySelector('.sidebar .nav-item[data-tab="chat"]').classList.add('active');
        document.querySelectorAll('.tab-content').forEach((t) => t.classList.remove('active'));
        document.getElementById('tab-chat').classList.add('active');
        clearMessages();
    });

    clearCacheBtn.addEventListener('click', () => {
        localStorage.removeItem(SETTINGS_KEY);
        chatMessages.innerHTML = `
            <div class="message system">
                <div class="msg-content">缓存已清除。UI 参数将随页面关闭重置为默认值。</div>
            </div>`;
        chatHistory = [];
        showToast('缓存已清除，UI 参数将随页面关闭重置', 'success');
    });

    // -- FIM --
    fimSendBtn.addEventListener('click', sendFim);

    fimClearBtn.addEventListener('click', () => {
        fimOutput.innerHTML = '<div class="placeholder">点击「生成补全」查看结果…</div>';
    });

    fimCopyBtn.addEventListener('click', () => {
        const text = fimOutput.innerText || fimOutput.textContent;
        if (!text || text === '点击「生成补全」查看结果…') {
            showToast('没有可复制的内容', 'info');
            return;
        }
        navigator.clipboard
            .writeText(text)
            .then(() => showToast('已复制到剪贴板', 'success'))
            .catch(() => showToast('复制失败', 'error'));
    });

    fimPrompt.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
            e.preventDefault();
            sendFim();
        }
    });

    // -- 全局 Escape 取消 --
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && abortController && isGenerating) {
            abortController.abort();
        }
    });

    // -- API Key --
    apiKeyInput.addEventListener('input', () => {
        const key = apiKeyInput.value.trim();
        updateStatus(key.length > 10);
    });

    // -- 从 properties.txt 读取 API Key 和 error-log 配置 --
    (async function loadConfigFromFile() {
        try {
            const resp = await fetch('properties.txt');
            if (!resp.ok) throw new Error('HTTP ' + resp.status);
            const text = await resp.text();

            // 读取 API Key
            const keyMatch = text.match(/^api-key\s*=\s*(.+)$/m);
            if (keyMatch) {
                const key = keyMatch[1].trim();
                if (key && key !== 'YOUR_API_KEY_HERE') {
                    apiKeyInput.value = key;
                    updateStatus(true);
                }
            }

            // 读取 error-log 开关
            const logMatch = text.match(/^error-log\s*=\s*(.+)$/m);
            if (logMatch) {
                errorLogEnabled = logMatch[1].trim().toLowerCase() === 'true';
            }
        } catch {
            logError('loadConfig', '读取 properties.txt 失败');
            console.log('📄 未检测到 properties.txt 或无法读取，请手动输入 API Key');
        }
    })();

    // -- 清理 localStorage 中可能残留的旧 API Key --
    localStorage.removeItem('deepseek_api_key');

    // -- 从 localStorage 恢复聊天参数设置 --
    loadSettings().catch(() => {});

    console.log('🚀 DeepSeek API 沙盒已启动');
    console.log('💡 提示: API Key 不会被缓存，请妥善保管');
})();
