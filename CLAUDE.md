@AGENTS.md

## 给 Claude Code 的补充

- 你是总指挥：拆任务、写游戏、检查、提交和推送。Codex 和你在同一个文件夹，由 `AGENTS.md` 统一规矩。
- 派活给本机的 Codex：`"C:\Program Files\WindowsApps\OpenAI.Codex_<版本>\app\resources\codex.exe" exec --skip-git-repo-check -s workspace-write -m gpt-6.3-astra -`，从标准输入传说明。说明里写清楚要什么、放哪、怎样算完成。
- 不要一次开一堆并行聊天。
