# 下载版：Windows 安装包和安卓 APK

把 `game/v3`（网页上那一版）原样装进两个能下载的应用里。游戏本身一行没改；这里只有"外壳"和打包脚本。

| 成品 | 是什么 | 要求 |
|---|---|---|
| `Shelter-<版本>-windows-setup.exe` | 一键安装：装进 `%LOCALAPPDATA%\Programs\Shelter`，开始菜单和桌面有快捷方式，不要管理员权限。游戏跑在 Electron（自带的 Chromium）里，不靠电脑上的浏览器 | Windows 10 / 11，64 位 |
| `Shelter-<版本>-android.apk` | 全屏 WebView，不要任何权限（连网络都不要；只有"点击震动"用的震动） | 安卓 7.0 以上，系统 WebView 要是近几年的 |

给 Jerry 自己用的带短片版的歌和通关音效；GitHub 上公开的不带歌。都是打开就能玩，不用选音乐文件。**音频只在打包时放进去，永远不进仓库。**

## 一条命令打两个包

```bash
pack/build.sh 路径/Shelter.mp3 路径/clear.mp3 2.0.0
```

成品在 `pack/out/`（不进仓库）。歌的位置写 `-` 就打不带歌的版本（公开下载用这种）：打开就能玩，没有音乐，不问玩家要文件，节拍由游戏自己的时钟走；通关音效还在。步骤：

1. `stage.py`：从 `game/v3/index.html` 顺着 import、import map、`new URL(..., import.meta.url)`、`fetch('...')` 找出游戏真正加载的文件，复制出来；歌放到游戏第一个去找的位置 `audio/shelter_film_version.mp3`（`main.js` 的 `localUrl`），去掉封面图；通关音效放到 `audio/clear.mp3`（`main.js` 的 `music.cue`），游戏要用却没给时会停下来报错。新加的分段文件会自动带上。安卓版再在页面最前面加一个 `app-android.js`。
2. `android/build.sh`：不用 Gradle，直接用 Android SDK 的 aapt2、d8、zipalign、apksigner。
3. `windows/build.sh`：下载 Electron（核对 SHA-256），改名成 `Shelter.exe`，用 resedit 换图标和名字（纯 JS，不用 Wine），再用 NSIS 做安装包。

## 网页包：放到自己的网站上

```bash
pack/web.sh 路径/clear.mp3 2.0.4
```

出 `pack/out/Shelter-2.0.4-web.zip`，不带歌。里面的 `shelter/` 整个传上去就能玩，放在哪个文件夹、哪个网址都行；网址是 https 时能添加到主屏幕、断网打开。

## 需要的工具

- Python 3（重画图标还要 Pillow 和 numpy）、Node.js、`curl`、`unzip`、`zip`、`ffmpeg`（可选，去掉 mp3 封面图）
- 安卓：JDK 17 以上；Android SDK 的 `build-tools;35.0.1` 和 `platforms;android-35`（`ANDROID_SDK` 指向它，默认 `~/sdk`）
- Windows：`makensis`（NSIS 3；Debian / Ubuntu 的 `nsis` 包，或者设 `MAKENSIS`）；`pack/windows` 里 `npm ci` 一次（resedit）
- Electron 版本：`ELECTRON_VERSION`，默认 45.8.2，下载后放在 `pack/.cache`

## 图标

粉线拐两个弯，走进一扇亮着的门（Shelter：有个能回去的地方）。`python3 pack/icon/make_icon.py` 一次出全部尺寸，约 2 分钟：画面在 `icon/render.mjs`（一个很小的光线追踪，不用装东西），要改颜色、镜头、线的走法就改里面的 `SCENES`。16–24 像素用只拐一个弯的简化版，两个弯在那么小时会糊成一团。安卓自己裁形状，所以给它的是四周多留一圈的整张画。网页的标签页和手机主屏图标在 `game/v3/ui/icon-48.png`、`icon-180.png`，也由它生成。

## 安卓签名（重要）

每一版 APK 都必须用**同一把钥匙**签，手机才能直接覆盖升级（换了钥匙就得先卸载，记录会丢）。
打包前设两个环境变量：

```bash
export SHELTER_KEYSTORE=路径/shelter-release.p12   # 钥匙名 shelter
export SHELTER_KS_PASS=钥匙密码
```

正式钥匙不在仓库里（仓库是公开的），在 Claude 的 Shelter project 文件夹 `pack-keys/` 里。不设的话脚本会临时做一把测试用的钥匙，只能自己试，别发出去。

## 外壳做了什么

**Windows（`windows/app/main.js`）**
- 游戏从 `app://shelter/` 这个固定地址读出来，不上网；记录和设置（localStorage）存在 `%APPDATA%\Shelter`，升级、重装都还在。
- F11 或 Alt+Enter 切全屏（和游戏设置里的全屏是同一个开关）；"关于作者"的链接用电脑的浏览器打开。
- 只能开一个窗口；显卡画不了 WebGL 的电脑会退回用 CPU 画（慢，但能玩）；慢显卡编译着色器太久时不会被当成死机中断，画图的进程万一停了，页面会自己重新载入一次。

**安卓（`android/`）**
- 游戏文件在 APK 的 `assets/www` 里，从 `https://appassets.androidplatform.net/` 读出来（专门留给应用的地址，不会上网）。
- 一直全屏、屏幕不灭；转屏、折叠不会让游戏重新加载；音量键调游戏音量。
- 返回键：和电脑上的 Esc 一样（玩的时候暂停 / 继续，别的画面打开 / 关上设置）；在标题页、什么都没打开时，返回键退到后台。
- 刘海和挖孔屏：画面铺满，右上角的按钮和底下的进度条让开摄像头（`--app-st` 等四个边距，`index.html` 的样式会读）。
- 游戏设置里的"全屏"一行不显示（本来就全屏）。
- 切到别的应用就暂停（和网页一样）。
- 向屏幕要最高的刷新率（`fastScreen`），画面节奏由游戏自己保持均匀。清单里**故意不写自己是游戏**：安卓 15 起，游戏默认只给 60 帧，WebView 里的页面又没办法申请更高。

改游戏不用动这里；改完游戏重新跑一遍 `pack/build.sh` 就是新的下载版。发新版时记得把版本号往上加（安卓靠它判断能不能覆盖安装）。

## 同一个外壳装别的游戏：《你的名字》

`pack/apps/yourname/` 只放和 Shelter 不一样的东西：名字和编号（`app.env`、`app.json`、`res/`）、图标（`make_icon.py`）、安卓返回键（`app-android.js`）。外壳、签名、工具都共用。四首歌在包里，断网能玩。

```bash
pack/apps/yourname/build.sh 网页包文件夹 1.0.0                                  # 就是传到网站上的那个文件夹
python3 pack/apps/yourname/site.py 网站根目录 pack/out/YourName-1.0.0-windows-setup.exe pack/out/YourName-1.0.0-android.apk
```

第二条把安装包放进网站：Cloudflare Pages 单个文件最多 25 MiB，所以切成小块放在 `yourname/get/`，由一个小函数（`functions/yourname/download/`）在下载时拼回一个文件。必须在网站根目录里运行 `npx wrangler pages deploy .`，网页后台拖文件夹不会带上函数。版本号每次往上加。
