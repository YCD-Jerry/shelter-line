# 天上的云是怎么来的

游戏里的云是五张图（`shared/places/tex/` 的 `heaps-a.jpg heaps-b.jpg over-a.jpg over-b.jpg ice.jpg`），由这里的程序一次算好。程序先在空间里长出真的云形，再从上、右、左、后四个方向打光，把“每个方向的光有多少照到眼睛”存进图里。太阳、月亮、彗星在哪边，`shared/engine/clouds.js` 就把哪几个方向的光调亮，所以同一朵云白天是白的，黄昏烧红边，夜里发暗带一圈亮边。

**平时不用重算。** 一个地方要多少云、什么颜色，在 `places/lights.js` 的 `film` 里调（见 `shared/README.md`“天、云、水”）。只有想换云的形状或位置时才重算：

```bash
cd levels/your-name/tools/clouds; mkdir -p /tmp/cl
g++ -O3 -march=native -ffast-math -fopenmp clouds.cpp -o /tmp/cl/clouds
/tmp/cl/clouds heaps great.txt  2048 598 -1 34 /tmp/cl/great.raw     # 天边的大云：一条 120 度宽的带子，绕天空三遍
/tmp/cl/clouds heaps middle.txt 2048 239 -1 13 /tmp/cl/middle.raw    # 中间距离的
/tmp/cl/clouds heaps far.txt    2048 120 -1 6  /tmp/cl/far.raw       # 最远的一排
/tmp/cl/clouds over  over.txt   2048 1024      /tmp/cl/over.raw      # 头顶的碎云，约三分钟
/tmp/cl/clouds ice   1024                      /tmp/cl/ice.raw       # 高空的丝状云
T=../../shared/places/tex
python3 pack.py heaps 2048 $T/heaps /tmp/cl/great.raw 598 /tmp/cl/middle.raw 239 /tmp/cl/far.raw 120
python3 pack.py over  2048 $T/over  /tmp/cl/over.raw 1024
python3 pack.py ice   1024 $T/ice   /tmp/cl/ice.raw 1024
```

云海和单朵的云（`shared/engine/cloudsea.js`）用另外四张：`sea-a.jpg sea-b.jpg` 是一块能无缝拼接的云海，记着每一点多高、上下左右前后的光各照到多少；`puffs-a.jpg puffs-b.jpg` 是八朵单独的云，前四朵成团，后四朵被风撕碎。

```bash
g++ -O3 -march=native -ffast-math -fopenmp clouds.cpp -o /tmp/cl/clouds
/tmp/cl/clouds sea   1024          /tmp/cl/sea.raw
/tmp/cl/clouds puffs puffs.txt 512 /tmp/cl/puffs.raw
python3 pack.py sea   1024 $T/sea   /tmp/cl/sea.raw 1024
python3 pack.py puffs 2048 $T/puffs /tmp/cl/puffs.raw 1024
```

银河是 `milky.jpg`（第 2 章最后一幅用），由 `python3 milky.py` 画出来，只要 numpy 和 Pillow，约 5 秒。图里是远处看不清一颗一颗的光、尘埃带和最暗的星；看得清的星由 `ch2/level/lastsky.js` 画，跟着点击一颗颗亮。全是算出来的，不是照片。

鱼鳞云是 `fleece.jpg`：`python3 fleece.py ../../shared/places/tex/fleece.jpg [随机数]`，约十秒。一块能无缝拼接的小云，一排一排；红是哪里有云，绿是从一边照过来的光，蓝是云有多厚。随机数换一个，排法就换一种；要先拼成 2×2 看一眼有没有哪一朵特别显眼，不然天上会重复。

- 先看草稿：命令前加 `QUICK=1`，几秒钟就有。
- 一行一朵云，改 `*.txt`：方位、距离、云底高度、宽、高、深、随机数、轮次（1 最先出现，0 最后）。图的宽高和角度改了，`clouds.js` 里取图的那几行也要跟着改。
- 天边的大云每一朵都是完整的一块：长出来以后只留最大的那一块，掉在旁边的小块不画（`clouds.cpp` 的 `whole`），不然天上会有一粒粒小方块。换随机数挑形状时，先把同一种大小、七个随机数排成一圈画一张，挑山形的，不要挑方墩子和气球。
- 天边的大云（`heaps`）：同一个方位上，**先来的要站得比后来的近**，不然后来的还没出现，先来的就缺一口，看着像挂着钩子；`pack.py heaps` 会报出哪朵咬了哪朵。想把一朵挪近又不变样，就把距离、云底、宽、高、深按同一个比例缩小。一朵云在 `cum` 等于“1.04 减轮次”时出现，`skies.js` 的 `HEAPS` 会自动避开这几个数，加了新的轮次要一起改。
- 图里不能有噪点：“轮次”那一层会被一道很窄的门槛读，噪点会变成满天碎屑。
- 头顶的碎云（`over`）按十步增加，**每一步多出几朵完整的云，绝不出半朵**，不然天上全是撕开的纸片。谁在第几步来由 `whole.py` 定：先把一朵一朵分开（按厚薄和远近），再照 `over.txt` 的轮次取整；`pack.py over` 会把每一步来的云列出来。看着不对的，在 `whole.py` 顶上的 `CHOSEN` 里写“这个方位、这个高度的云第几步来”；换了 `over.txt`，这张表要重新挑。
- `over` 这张图宽 120 度，绕天空三圈，左右两边必须接得上：最后 16% 慢慢换成“早一圈”的那片天（`join`），连把云边吹弯的那阵风也要一起换，而且要跟着转 120 度。改了以后量一下最左、最右两列差多少：和图里相邻两列差不多（3 左右）才对，差到 20 天上就是一条竖切口。
- 一个方向的光要取好几条路的平均（`clouds.cpp` 里的 `ways`）：只走一条路，每个小鼓包都会在云壁上拖下一道竖影子，像滴下来的蜡。
