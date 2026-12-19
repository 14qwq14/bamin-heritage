# 八闽遗韵 · 福建非遗数字博物馆

「八闽遗韵」是我以福建非遗为主题做的**个人前端练手项目**。我用 HTML、CSS 和原生 JavaScript 把土楼做成可以拖动的环形导航，借此练习响应式布局、手势交互和页面切换动画。

![八闽遗韵首页，右侧土楼环形导航选中「非遗图鉴」](IMG/homepage.png)

## 本地运行

使用 Node.js 18 或更高版本，无需安装依赖。

```sh
git clone https://github.com/14qwq14/bamin-heritage.git
cd bamin-heritage
node server.js
```

打开 [博物馆首页](http://127.0.0.1:3030/index.htm)。Windows 用户也可以双击「启动博物馆.bat」自动打开浏览器。按 Ctrl+C 停止服务。端口冲突时可在 PowerShell 执行 `$env:PORT=3031` 后再运行 `node server.js`，访问地址中的端口相应改为 3031。

字体、图像、地图数据与脚本均随项目提供，断开互联网也能在本机演示。双击 index.htm 或用 5500 端口的 Live Server 预览时，留言和答题榜仅存于当前浏览器。建议使用上述 Node.js 服务及新版 Chrome 或 Edge 演示跨页动画与服务端数据保存。服务仅监听本机，在电脑浏览器中按 F12 打开设备模拟即可演示手机布局。

## 参观路线

- 首页 index.htm 以「一楼藏八闽，转步阅千年」为主题。沿土楼上下拖动，或用滚轮、方向键和八枚菱形刻度选厅。每厅相隔 45°。展签沿可见弧段排布，文字始终朝上。点当前展签或左侧主按钮入厅。
- 顺时针八站依次为非遗图鉴、八闽地图、数字展馆、匠心传承、知识竞答、非遗社区、我的印记和关于本馆。内容页右侧保留回廊，鼠标悬停或触摸展开。Esc 或关闭图标可回到阅读位置。
- 进入 heritage.html 搜索「茶」，点击藏品进入 detail.html，集章后到 user.html 查看记录。在 map.html 切换九市，museum.html 可放大插画，crafts.html 可查传承人及工序。about.html 为馆序。
- 在 quiz.html 完成八题并用昵称提交，后端根据答案重新算分。到 community.html 发布观展感受并点赞。刷新页面或重启服务，验证数据保存。
- 可在浏览器开发者工具的网络面板选择 Fetch/XHR 查看请求。留言和答题请使用昵称，不填写私人信息。

## 实现与文件

CSS/style.css 负责响应式布局。JS/courtyard.js 和 CSS/courtyard.css 实现转角、拖动吸附和换厅动画。HTTP 模式下通过 Fetch 加载新页的 main 区域，保留原有土楼、页眉与声音。文件模式使用独立页面跳转。JS/main.js 管理展品、印章与音效。JS/pages.js 实现各页交互。JS/data.js 与 JS/questions.js 在浏览器和 Node.js 两端共用。JS/map.js 提供九市轮廓，JS/regions.js 按城市名整理项目介绍与中国非遗网档案地址。切换工序、展馆和详情页展品时，网址同步记录展品编号，刷新后可以继续浏览。server.js 提供静态资源与 JSON 接口。

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | /api/items?q=泉州&type=传统技艺 | 搜索与筛选 |
| GET / POST | /api/comments | 读取留言、提交昵称和正文 |
| POST | /api/like | 按留言编号点赞 |
| GET / POST | /api/scores | 查询前十名、提交八题答案 |

data.json 保存最近一百条留言和前十名成绩。此作品按本机课程演示设计，无账号验证及公开社区审核功能。

## 文化与素材说明

土楼回廊串联八种技艺与表演。做青时如何判断动静、木偶肩腕怎样协调、漆器如何层层裱布，都能让参观者从具体动作中理解工匠对细节的追求。

- [福建省文旅厅非遗名录](https://wlt.fujian.gov.cn/zwgk/sjfb/fycx/fwzwhycdbxxmml/202003/t20200319_5219570.htm)、[非遗与旅游融合发展推荐目录](https://wlt.fujian.gov.cn/wldt/btdt/202409/P020250624350030178688.pdf)、[中国非物质文化遗产网](https://www.ihchina.cn/project.html) 可用于查阅项目背景。展名作了适合导览的简写，工序为教学摘要。
- [阿里云 DataV](https://geo.datav.aliyun.com/areas_v3/bound/350000_full.json) 提供福建九市轮廓，简化为文化导览示意图。
- 标题字使用 Google Fonts 的 Ma Shan Zheng 子集，许可见 CSS/OFL.txt。山水、土楼、展项均为 AI 生成的主题插画。背景音乐通过 Web Audio 合成。




