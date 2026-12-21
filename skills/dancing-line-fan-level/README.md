# 跳舞的线饭制关卡 skill（dancing-line-fan-level）

给 AI 用的一份"品味手册 + 自查流程"：让 Claude、Codex 这样的 AI 帮你做"跳舞的线"（Dancing Line）式的饭制节奏关卡时，少走我们走过的弯路。

**代码不是壁垒，审美才是。** 线自己走、点一下拐 90°、卡着音乐，这套玩法几百行代码就能跑。难的是好看、对味儿、手感对。这份 skill 从一个真实项目里提炼出来：一位第一次做游戏的制作人和几个 AI 一起，用六天、21 轮返工把一首歌的主体做成了 122 小节、近 5 分钟的网页 3D 关卡，并打磨成可以发出去的游戏。每一条规矩都曾经做错过、被人指出来、改过、再验证过。

## 里面有什么

| | |
|---|---|
| `SKILL.md` | 入口：第一次用先读什么、分工、工作流程、16 条审美底线、手感底线、自查、版权 |
| `references/` | 17 篇细节：官方关卡的规律、拉片、排路、画面、镜头、转场、点击回应、线在空中、谱面和手感、自查、和 AI 团队配合、失败博物馆（62 条"人说怪的时候"）、清单全过以后怎么再提一层质感、成品打磨、几个 AI 分区并行、完整的 21 轮例子、技术备忘 |
| `templates/` | 项目总说明、每次改完对照的 40 条清单、原作对照表、人的原话记录、给出图 AI 的说明、自查报告、谱面格式 |
| `scripts/` | 11 个自查工具：截图带数字、自动跑完全程、每个拐角有没有回应、世界在不在动、离线镜头模拟、空气、调色板、拼图、改前改后、按小节从原作取帧、谱面检查 |

## 怎么装

- **Claude Code**：把整个 `dancing-line-fan-level` 文件夹复制到 `~/.claude/skills/`（所有项目都能用），或者你项目里的 `.claude/skills/`。之后让 Claude 做跳舞的线关卡时它会自己读；也可以直接输入 `/dancing-line-fan-level`。
- **Claude 应用（网页、桌面）**：把这个文件夹打成 zip（zip 的第一层就是这个文件夹，`SKILL.md` 在它里面），在设置里上传为自定义 skill。
- **Codex**：把文件夹放进 Codex 会扫描的 skills 目录（见 [Codex 的 Agent Skills 文档](https://developers.openai.com/codex/skills)），或者在项目的 `AGENTS.md` 里写一句"做关卡前先读 `skills/dancing-line-fan-level/SKILL.md`"。
- **别的 AI**：让它先读 `SKILL.md`，用到哪篇再读哪篇。

自查工具要 Node.js + Playwright 和 Python（pillow、numpy），用法见 `scripts/README.md`。

## 许可和版权

- 这份 skill（文字、模板、工具）用 MIT 许可，见 `LICENSE`：随便用、改、转发，保留版权声明就行。
- 这份 skill 里没有任何歌、歌词、原作画面或官方关卡的截图，只有文字和自己写的工具。
- 用它做关卡时也一样：歌、原作画面、歌词原文不进仓库、不进游戏、不进可分享的页面；模型自己做；饭制作品不商用，写清楚出处。

## English summary

A skill for AI agents (Claude Code, Codex, others) that help fans make "Dancing Line" style rhythm levels. Its point: code is not the hard part, taste is. It was distilled from a real fan level (122 bars of web 3D, 21 rounds of review by its maker over six days) and contains: a workflow with gates (source study, hand-tapped chart, concept target, greybox, section-by-section build, self-review before showing the human); sixteen aesthetic rules with measurable checks (every tap answered with a reason; the path hinted by piles of things, never walls; a crane-like camera that never cuts; scene changes as a sweep passing through the picture; a line that is always smooth, jumping only in the air; one shared "medium" and air over every material; dense, grouped, finely modelled props; follow the source first, then beauty); a failure museum of 62 symptoms with causes and fixes; a method for the late stage when the maker says "something is still off" (contact shade, directional light, one hand per scene, detail sized for the camera); a release-polish guide (words for the player, loading and revive, result card, settings and audio-delay calibration, optional guide line, stage select, languages, credits); rules for several agents working in parallel by zone; templates (project brief, 40-item re-check list, source map, feedback log, concept brief, review report, chart format); and eleven review tools (Playwright + SwiftShader stills with metrics, full auto and no-tap runs, a per-tap answer check, world-motion diff, offline camera simulation, air and palette checks, contact and before/after sheets, frame extraction from a picture-only source video, a chart checker), all tested on the real level. Text is in Chinese. License: MIT (see `LICENSE`).
