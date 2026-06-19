# DeepSeek V4 Flash API 沙盒

一个基于浏览器的 DeepSeek API 交互沙盒，支持**对话补全**和 **FIM（Fill-In-the-Middle）补全**。

## 快速开始

1. 在项目根目录创建 `properties.txt` 文件（参考下方配置模板）
2. 用浏览器打开 `index.html`
3. 如果 `properties.txt` 配置正确，API Key 和右侧参数会自动加载

---

## 配置文件 `properties.txt`

项目使用 `properties.txt` 存储 API Key 和 UI 默认参数。
**该文件已加入 `.gitignore`，不会提交到 Git，请放心填写敏感信息。**

### 完整模板

将以下内容复制到 `properties.txt`，按需修改：

```ini
# DeepSeek API 配置
# 将你的 API Key 填写在等号后面，不要加引号
api-key=sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# 默认 UI 配置（首次启动或缓存为空时载入）
# 对话补全参数
model=deepseek-v4-flash
system-prompt=You are a helpful assistant
temperature=1
max-tokens=4096
top-p=1
stream=true
thinking=false
reasoning-effort=high
# 字体大小（像素）
font-size=14
```

### 参数说明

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
> 如需恢复默认值，点击左侧菜单栏的 **🧹 删除缓存** 即可从 `properties.txt` 重新加载。
