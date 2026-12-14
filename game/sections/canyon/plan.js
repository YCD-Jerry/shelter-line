// 主歌 1 canyon（第 17–24 小节，拍 64–96）的分镜数据。section.js 和 make_storyboard.py 共用这一份。
// 只放数据：PLAN 后面那段是纯 JSON（make_storyboard.py 用正则取出来），改的时候保持 JSON 格式。
//
// 坐标：u 沿楼梯总方向（(+X,+Z)/√2，镜头朝前），w 往屏幕右（(−X,+Z)/√2）。单位米。
// mesas：每句人声开头那一下，在线头前方 ahead 米、横向 lat 米的地方落一道光柱，升起一座台地。
//        section.js 搭场景时会检查它离路够不够远，不够就往前推。
// shots：每小节的镜头（dist 线头后多远、h 比线头高多少、yaw 绕线头转几度（+ = 往右）、aim 看线头上方多高、fov）。
export const PLAN = {
  "from": 64, "to": 96, "bars": [17, 24],
  "phrases": [65, 68.166667, 73.166667, 80, 84, 88.75, 95.25],
  "mesas": [
    { "beat": 65,        "ahead": 270, "lat": 10,  "kind": "mesa",  "s": 1.3 },
    { "beat": 68.166667, "ahead": 190, "lat": -40, "kind": "butte", "s": 1.0 },
    { "beat": 73.166667, "ahead": 190, "lat": 34,  "kind": "butte", "s": 1.1 },
    { "beat": 80,        "ahead": 250, "lat": -18, "kind": "mesa",  "s": 1.1 },
    { "beat": 84,        "ahead": 190, "lat": 36,  "kind": "mesa",  "s": 0.9 },
    { "beat": 88.75,     "ahead": 70,  "lat": -46, "kind": "butte", "s": 0.9 },
    { "beat": 95.25,     "ahead": 300, "lat": -40, "kind": "butte", "s": 2.3 }
  ],
  "tree": { "beat": 94.6, "lat": -7.5 },
  "breath": [[75.75, 80], [91.5, 95.25]],
  "shots": [
    { "bar": 17, "dist": 29, "h": 10,  "yaw": 0,   "aim": 3.0, "fov": 56 },
    { "bar": 18, "dist": 20, "h": 3.6, "yaw": -14, "aim": 2.2, "fov": 56 },
    { "bar": 19, "dist": 19, "h": 3.0, "yaw": 16,  "aim": 2.0, "fov": 56 },
    { "bar": 20, "dist": 18, "h": 1.9, "yaw": -30, "aim": 2.6, "fov": 52 },
    { "bar": 21, "dist": 21, "h": 4.2, "yaw": 10,  "aim": 2.2, "fov": 56 },
    { "bar": 22, "dist": 19, "h": 3.2, "yaw": -12, "aim": 2.0, "fov": 56 },
    { "bar": 23, "dist": 18, "h": 2.6, "yaw": 18,  "aim": 2.0, "fov": 56 },
    { "bar": 24, "dist": 17, "h": 2.2, "yaw": -4,  "aim": 2.4, "fov": 58 },
    { "bar": 24.8, "dist": 24, "h": 6,  "yaw": 22, "aim": 4.0, "fov": 62 }
  ]
};
