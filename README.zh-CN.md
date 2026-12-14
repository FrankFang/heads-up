# heads-up

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-6f42c1)](https://github.com/FrankFang/heads-up)
[![Last commit](https://img.shields.io/github/last-commit/FrankFang/heads-up)](https://github.com/FrankFang/heads-up/commits/main)

[English](README.md) · 简体中文

一个给 Claude Code 的旁路观察者。每五个已答复的回合，它会 fork 当前会话——用的是会话自己的模型和 prompt cache，不会重建第二份 transcript——让"第二双眼睛"判断：**这次会话里有没有一件你很可能还不知道的事**。留下来的那条会画成 prompt 上方的带边框卡片：

## 为什么有这个项目

Claude Code 有一个叫做 **You should know** 的内置插件，但一旦使用第三方 LLM，内置插件就无法开启，所以有了 heads-up：它是一个普通集市插件，能在会话所用的任何模型上工作。

## 安装

在终端会话的 prompt 里输入：

```
/plugin install heads-up --marketplace FrankFang/heads-up
```

回答 `y` 添加 marketplace，然后选择安装范围。在 shell 里，等价的安装命令是：

```
claude plugin install heads-up --marketplace FrankFang/heads-up
```

```
╭────────────────────────────────────────────────────────────╮
│ ⚑ Heads up: Sessions drop after 30 days                    │
│ The cleanup job deletes anything older than 30 days from   │
│ the sessions table. The June report reads 90 days back,    │
│ so it will quietly shrink. Raise RETENTION_DAYS first.     │
│ 1: more  2: known  3: chat  0: dismiss                     │
╰────────────────────────────────────────────────────────────╯
```

观察者从不与主 agent 对话，也从不阻塞回合：agent 稳定之后检查才以 fire-and-forget 方式运行；一个没有工具调用的窗口完全不花模型调用。

## 它标记什么

每条笔记带两种标签之一，因为两者的判断标准不同：

- **Heads up**——关于这次会话里发生了什么：一个被悄悄做出的决定、一个被当作"已完成"呈现但其实可能错误或未经验证的结果、一个会误导你的数字。代价很快会到来。
- **You should know**——关于你正在做的东西实际上是怎么运作的：一个系统、一个设计、一个会改变你下一步的边界情况。代价来得更慢。

要过门槛，笔记必须有落在你身上的具体后果；一周之后、忘掉这段对话，它仍然要讲得通（用真实的名字，而不是"第一个选项"）；而且它必须是助手不会马上自己说出来的东西。风格上的挑剔、泛泛的建议、你已经解释过的内容，一律拒绝。大多数检查以沉默结束——这是有意设计的。

## 卡片

- **两个长度，一次回复。** `body` 是卡片；`detail` 是观察者在同一次回复里写好的更完整版本，所以 `1 more` 只是一次重绘，不调用模型。任何内容都不会替换 prompt 输入框。
- **按钮。** `1 more` · `2 known` · `3 chat` · `0 dismiss`。展开后这一行变成评分：`1 understood` · `2 chat` · `3 not relevant` · `4 not helpful` · `b ‹ short` · `0 dismiss`。可以点击，也可以在 prompt 区域获得焦点时（ctrl+x tab）按对应按键。
- **评分分开计数。** `not relevant` 还会永久屏蔽该主题；`not helpful` 不会，所以写得不好的笔记可以换个更好的说法再回来。
- **`chat`** 会关闭卡片，并把它作为引用放进 prompt 输入框；引用的第一行说明这不是你写的、只能作为背景信息。终端转义序列和控制字符会先被剥掉，你已经输入的内容会保留。

## 命令

| 命令 | 作用 |
|---|---|
| `/heads-up` | 列出本次会话的笔记 |
| `/heads-up check` | 立即检查一次 |
| `/heads-up more` / `fold` | 展开笔记 / 回到短版 |
| `/heads-up simpler` / `less` | 用更通俗的话 / 一句话重新解释这条笔记 |
| `/heads-up chat` | 把笔记引用进 prompt |
| `/heads-up known` | "我已经知道了"——这个主题以后不再提 |
| `/heads-up dismiss` | 隐藏当前笔记 |
| `/heads-up understood` / `notrelevant` / `nothelpful` | 按展开行的方式给它评分 |
| `/heads-up on` / `off` | 开启 / 关闭自动检查 |
| `/heads-up status` | 查看设置和你目前的评分统计 |

## 记忆与成本

启用标志、你标记为已知的主题、最近 30 天已推送过的主题，以及四个评分计数，都保存在插件自己 store 里的一个 JSON 值中（`~/.claude/plugins/store/`）。所以完全重复的笔记跨会话也会被丢掉，而同一想法的改写仍然能进来。标记为 known 的主题会在之后的每次检查里传给观察者，避免它再次提出。

一次检查就是一次不带 effort 设置的 `$.model.fork`：这样在所有 provider 上都能保持会话的 prompt cache 可读。fork 意味着观察者会收到会话 transcript——请选择你本来就信任其 provider 的会话模型。

## 开发

```
claude plugin test .        # 用假的 surface 运行 hooks/heads-up.test.tsx
claude plugin validate .    # 检查 manifest、hooks 以及它编译的类型
```

测试覆盖触发节奏、廉价的沉默路径、卡片的两种长度、评分、按主题永久屏蔽、`chat` 的防注入头，以及卡片按钮保持横向排列。

## 许可证

MIT——见 [LICENSE](LICENSE)。
