# 路人的动作从哪来

路人走路、跑步、站着的样子，来自真人的动作记录 **100STYLE**（Ian Mason、Sebastian Starke、Taku Komura），https://zenodo.org/records/8127870 ，许可证 **CC BY 4.0**：可以用、可以改、可以放进公开仓库，要写明作者。只有动作，没有任何人的脸和身材。

- `fetch.py`：只从网上那个大压缩包里取需要的几个文件，不用整个下载。
- `cut.py`：切成 21 段能接上的循环，写成 `shared/places/folkmoves.js`（约 108 KB，作者写在文件开头）。

```
python3 -I fetch.py <文件夹> <名字> ...        # 名字见下面；用 list 看包里有什么
python3 -I cut.py <文件夹> ../../shared/places/folkmoves.js
```

需要的文件：每种动作的 `.bvh`，加上 `Frame_Cuts.csv`。名字在 `cut.py` 靠近中间的那张表里（`Neutral_FW`、`Proud_FW`、`HandsInPockets_ID` ……）。

改动过的地方：一段走路是同一个人好几步的平均，左右拉匀，首尾接上；站姿取六秒，首尾接上；关节改成 VRM 的名字，轴和世界平行。
