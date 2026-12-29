# Life of Pi · 少年派的奇幻漂流

![Three.js 实时鲸跃场景](docs/preview.jpg)

[下载离线体验版](https://raw.githubusercontent.com/irvingao-tech/life-of-pi-three.js/main/Life-of-Pi.html)

双击 Life-of-Pi.html，用支持 WebGL 2 的 Chrome 或 Edge 打开。单文件内嵌模型和音效，可离线使用。网页部署使用 dist 文件夹。参考 [黑帆之下](https://github.com/irvingao-tech/Caribbean_Black_Sails_ThreeJS) 的圆形展台、镜头和时间轴交互。

## 观看

- 播放故事或按空格，从夜海开始 16 秒循环。浏览器在首次播放后开启声音。
- 夜海、破水、鲸跃、回落可以定位画面。拖动进度条可倒看。重播从零开始。
- 故事使用固定机位，圆盘每 96 秒转一圈，暂停时停止，跨循环保持方向连续。切换自由探索后可拖动旋转、滚轮缩放。R 恢复固定机位。H 隐藏或显示界面。
- 设置中选择画质、速度、圆盘旋转，或开关水母与水花。较慢设备可选标准画质。

## 开发

Windows + Node 24 环境。第一次安装用 npm ci。执行 npm run dev 进行本地开发。执行 npm run offline 同时生成 dist 和单文件。安装 Chrome 后执行 npm test 和 npm run test:offline 检查生产版本、截图和断网播放。

- main.js 负责镜头、播放和音画同步。assets.js 加载 Meshopt GLB。breach.js 根据鲸鱼模型顶点展开鳍并取样水幕起点。whale-rig.js 在模型加载后创建骨骼和权重，motion.js 控制跃出、翻身和入水的路径。body-curve.js 按时间和脊椎位置插值各段切线，控制鲸身从头到尾的弯曲。
- model.js 构建救生艇、绳索、竹筏与乘员布局。surface.js 添加材质斑驳。ocean.js 负责海面波动、光照、粒子、透明侧壁和水母。
- public 内三件 GLB 为本次 Tripo HD v3.1 生成资产，2K 贴图，PBR。保留原始导出，鲸鱼姿态和多余尾鳍的过滤在运行时完成。
- public/tide.mp3 为本次 Sound 生成的海面环境与撞水音效混合。原始 WAV 和对应数据保留在工作区。没有打包电影片段或音轨。
- 实时画面采用程序化波浪、粒子和透明水幕。水母使用面向相机的透明纹理。鲸鱼使用 47 根骨骼和顶点蒙皮。人物与老虎仍使用静态模型加局部运动，浪花采用粒子近似。海面交界、背面及近距离可能看到穿插。
