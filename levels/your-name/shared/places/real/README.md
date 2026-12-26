# real/：真的东京，一块一块切出来的

每个文件是一小块城市：每栋楼的位置、轮廓、退台、高度、用途，和从空中照片里取的墙色、屋顶色。只有数字，没有贴图。`places/realcity.js` 的 `real()` 把它们搭起来，外墙由 `skyline.js` 画。

| 文件 | 站在哪里 | 朝哪看 | 谁在用 |
|---|---|---|---|
| `west.js` | 新宿警察署后面的圆环信号灯路口 35.69263, 139.69449 | 罗盘 110° | `signals.js`、`farwest.js`（天边西新宿的脚下） |
| `west-side.js` | 同上，右边那条路两旁再远一点的楼 | 110° | `signals.js` |
| `west-ground.js` | 同上，只有地面：地块和路中间的岛（半米为单位），圆环的位置和大小 | 110° | `signals.js` |
| `shintoshin.js` | 西新宿的新都心步道桥 35.693548, 139.697288 | 204.2° | `shintoshin.js` |
| `shintoshin-ground.js` | 同上，只有地面：地块和路中间的岛 | 204.2° | `omekaido.js` |
| `chuo.js` | 西新宿中央通り 35.69086, 139.69468 | 255.5°，正对都厅 | `avenue.js` |
| `south.js` | 新宿站南口 35.68918, 139.70058 | 254° | `southexit.js` |
| `sendagaya.js` | 千驮谷站前 35.68116, 139.71160 | 277° | `sendagaya.js` |
| `yotsuya.js` | 四谷站 35.68487, 139.73057 | 10° | `moat.js` |
| `aoyama.js` | 信浓町天桥 35.67975, 139.72050 | 157°，顺着外苑东通り往南，到六本木 | `aoyama.js` |
| `keyaki.js` | 六本木榉树坂的连络天桥 35.659201, 139.729895 | 92.7°，正对东京塔 | `keyakizaka.js` |
| `wakaba.js` | 四谷若叶、须贺町的坡上 35.68220, 139.72638（切法：`--ahead -70,1250 --side 190 --flare 0.62 --wards 新宿区,港区 --low 220:6,460:12,750:25,1000:40`） | 300°，朝新宿 | `templelane.js` |

## 切一块新的

```
mkdir /tmp/plateau && cd /tmp/plateau && npm i draco3d sharp
LIB=/tmp/plateau node levels/your-name/tools/plateau.mjs 名字 --at 纬度,经度 --turn 朝哪看 --ahead -170,1500 --side 200 --flare 0.62 --wards 新宿区,渋谷区 --low 240:14,420:32,700:55
```

- `--low 距离:高度`：离得越远，只留越高的楼。一块留 150 到 300 栋就够，几万个三角形。
- 切好先看地图对不对，再在游戏里和照片比：地图、街景照片只用来看，不进仓库。
- 有名的楼用 `landmarks.js` 的手工模型，在 `real()` 里写进 `but` 去掉实测的那一栋。
- 近处的东西都是真人的两倍大，所以真楼近处用 `k: 1.9`，天边用 0.5 左右。

## 出处（必须写）

数据来自国土交通省 Project PLATEAU 的 3D 城市模型（千代田区、港区、新宿区、涩谷区，2025 年度；地面用的是同一套数据里的道路），公共数据许可 1.0，和 CC BY 4.0 兼容。可以改、可以用，要写出处，并说明加工过：每个文件开头有一行，游戏的“关于”里也有一行（`engine/i18n.js` 的 `credits`），不要删。

> 出典：国土交通省 PLATEAU（https://www.mlit.go.jp/plateau/）3D都市モデルを加工して作成
