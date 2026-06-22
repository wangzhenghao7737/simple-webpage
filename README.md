# DeepSeek V4 Flash API 沙盒

一个基于浏览器的 DeepSeek API 交互沙盒，支持**对话补全**和 **FIM（Fill-In-the-Middle）补全**。

## 快速开始

1. 将 `properties-template.txt` **重命名**为 `properties.txt`（或直接创建 `properties.txt`）
2. 打开 `properties.txt`，将 `api-key` 后的值替换为你自己的 DeepSeek API Key，并按需调整其他 UI 参数
3. 用浏览器打开 `index.html`
4. 如果配置正确，API Key 和右侧参数会自动加载

---

## 配置文件

项目使用 `properties.txt` 存储 API Key 和 UI 默认参数。
**该文件已加入 `.gitignore`，不会提交到 Git，请放心填写敏感信息。**

### 快速配置

项目已提供模板文件 `properties-template.txt`，你只需：

1. **重命名文件**：将 `properties-template.txt` 改为 `properties.txt`
2. **填写 API Key**：将 `api-key=YOUR_API_KEY_HERE` 替换为你的真实 Key
3. **自定义 UI 参数**（可选）：修改 `model`、`temperature`、`system-prompt` 等参数

```
properties-template.txt  ──重命名──►  properties.txt  ──修改内容──►  完成配置
```

### 配置参数说明

| 参数 | 说明 | 示例值 |
|------|------|--------|
| `api-key` | 你的 DeepSeek API Key（**必填**） | `sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx` |
| `model` | 模型名称 | `deepseek-v4-flash` / `deepseek-v4-pro` |
| `system-prompt` | 系统提示词 | `You are a helpful assistant` |
| `temperature` | 温度值 (0–2) | `1` |
| `max-tokens` | 最大输出 Token 数 | `4096` |
| `top-p` | Top P 采样 (0–1) | `1` |
| `stream` | 是否启用流式响应 | `true` / `false` |
| `thinking` | 是否启用思考模式 | `true` / `false` |
| `reasoning-effort` | 推理强度（思考模式下生效） | `high` / `max` |
| `font-size` | 聊天区域字体大小（像素） | `14` |

> **提示**：在浏览器中通过右侧菜单栏调整参数后，设置会自动保存到 `localStorage`。
> 如需恢复默认值，点击左侧菜单栏的 **🧹 删除缓存** 清除浏览器缓存，关闭页面后重新打开即可从 `properties.txt` 加载默认设置。

---

## 错误日志

`properties.txt` 中的 `error-log` 属性控制异常时的控制台输出行为：

| `error-log` 值 | 异常时行为 |
|----------------|-----------|
| `true`（默认） | Toast 弹窗提示 **+** `console.log` 输出时间、来源和原因 |
| `false` | **仅** Toast 弹窗提示，不输出控制台日志 |

无论 `error-log` 为何值，**出现异常时始终会显示 Toast 弹窗提示**。

### 控制台日志格式

当 `error-log=true` 时，在浏览器开发者工具控制台（F12 → Console）中可查看：

```
[2026-06-22T10:30:00.000Z] [chatCompletion] HTTP 401: Invalid API Key
```

格式：`[时间] [异常来源] 描述信息`

| 部分 | 说明 |
|------|------|
| `时间` | ISO 8601 格式，精确到毫秒 |
| `异常来源` | 如 `chatCompletion`、`fimCompletion`、`loadSettings` 等 |
| `描述信息` | 异常简要原因 |

### 查看与关闭

- **查看日志**：按 `F12` → Console（控制台）面板
- **关闭日志**：将 `properties.txt` 中 `error-log` 改为 `false`
- **清空控制台**：在 Console 面板点击 `🔄` 按钮或输入 `console.clear()`
