# 两个人的跑法从哪来

`shared/places/runs.js` 里有两段跑步：`run`（她）和 `runMan`（他）。做法是：真人跑步的动作记录，取最匀的一圈，套到 Blender 里绑好骨的身体上，再把每根骨头怎么转读出来。

原来那段跑步来自动作游戏的动作库：上身前倾约 40 度，手臂张开，膝盖蹲得很深，像一只大猩猩（Jerry 2026-12-25 07:48）。`moves.js` 的 `jog`、`sprint` 就是它，别再拿来给人跑步用。

- **动作记录**：Open Motion Project，ACCAD / The Ohio State University，https://accad.osu.edu/research/motion-lab/system-data ，许可证 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)：可以用、可以改、可以公开，要写明作者。`runs.js` 开头和游戏“关于”里的那一句不能删。`.bvh` 原文件不放进仓库。
- **绑骨**：Blender 自带的 Rigify。腿是 IK（脚放在哪儿就踩在哪儿），手臂是 FK，躯干由胯和胸两个控制器带着弯。

## 重新做一遍

```
python3.13 -m venv venv && venv/bin/pip install bpy==5.3.1 numpy
venv/bin/python run.py <记录的文件夹> ../../shared/places/runs.js [<放 .blend 的文件夹>]      # 约 5 秒
```

文件夹里要四个 `.bvh`：`Female1_C03_Run`、`Female1_A01_Stand`（在 Female1_bvh.zip 里），`Male2_C3_Run`、`Male2_A1_Stand`（在 Male2_bvh.zip 里）。最后一个参数会存下两个 `.blend`，可以在 Blender 里打开看，也可以接着手调。

- `record.py`：读记录，把好几圈平均成一圈，左右拉匀，首尾接上。单独运行它，会报出一段记录跑得多快、多直，用来挑记录。
- `body.py`：按我们的身材（`duo.js` 的 `SHE`、`HE`）搭骨架，交给 Rigify 生成控制器。
- `run.py`：开头的 `RUNS` 是全部可调的数：手臂摆多大、肘弯多少、离身体多远，肋骨跟着转多少。她的手臂按记录的节奏重新摆过（前手只到胸口，后手不碰裙子），他的照记录，只往外让了 6 度。

## 看哪里

- 先从正面和背面看，再看侧面：侧面最容易骗过人。`node ../skirt.cjs look out.jpg --do run --from "0,6 180,12 90,6"`。
- 上身只前倾十来度（她平均 11 度，他 13 度，原来约 40 度）；手肘贴着腰摆；膝盖落地时只弯一点。
- 改完跑一遍 `node ../skirt.cjs check`，看腿有没有从裙子里穿出来。
- 记录里男生那组的躯干坐标轴是歪的，`record.py` 用站姿那段（`_Stand`）把它扶正。换别的记录也要带上同一个人的站姿。
