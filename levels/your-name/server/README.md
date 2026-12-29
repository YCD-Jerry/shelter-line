# 排行榜的服务器

`board.js` 是一个 Cloudflare Pages Function，配一个 D1 数据库。只有“从头到尾”四首一次完美走完的人能写昵称；榜按走完的先后排。昵称规则写在 `../shared/board.js`，网页和服务器用同一份。

存的只有：每次开始和走完的时间，还有昵称。不存地址、设备和别的个人信息。“完美”是玩家自己的网页说的，服务器只能查时间：开始到走完少于 13 分钟的不收，一次通关只能写一个名字。

## 上线（在登录了 Cloudflare 的电脑上，每一步只做一次）

1. 建数据库：`npx wrangler d1 create your-name-board`，记下它给的 `database_id`。
2. 打包时加两个参数：`node tools/single.cjs … --board /api/your-name/board --server <网站根目录>`。它会在网站根目录写好 `functions/api/your-name/board.js`（`functions` 要和首页同级，不能放进 `your-name/`）。
3. Pages 项目 → 设置 → 绑定 → 加 D1，变量名 `BOARD`，选刚建的库。表会在第一次访问时自己建好。
4. 用 `npx wrangler pages deploy` 上传。**网页后台里拖文件夹上传，不会带上 functions。**
5. 查：打开 `https://ycdjry.com/api/your-name/board`，应该看到 `{"total":0,"rows":[]}`。

撤下一个名字：`npx wrangler d1 execute your-name-board --remote --command "DELETE FROM names WHERE name = '名字'"`。

本地试：`node tools/board.cjs`（46 项规则和次序），`node tools/board.cjs serve 8799` 让网页连着试。
