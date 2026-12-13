# 一颗星球，三段人生

一颗可以倒回时间的星球，一列环岛小火车，一台可以收信的收音机。三部用代码绘制画面、合成音乐的中文互动作品，由 AI 辅助创作。

| 星衍 · AION | 洄声岛 · Echo Isle | 第七频率 · Radio Seven |
| --- | --- | --- |
| ![风铃星](docs/aion.jpg) | ![环岛铁路](docs/isle.jpg) | ![像素灯塔](docs/radio.jpg) |
| 在第 80 年改变地貌，推演 1,000 种未来。 | 跟随列车找回三段回声，给一句话谱曲。 | 收齐七封信，导入《星衍》存档，接收第八封。 |

**[在线试玩三部曲](https://violet4310.github.io/aion-trilogy/)**　·　[观看 24 秒预告片（中英字幕）](https://youtube.com/shorts/9QwhVinYQyU)　·　[阅读《消失的风铃城》](https://violet4310.github.io/aion-trilogy/research.html)

## 开始体验

下载仓库后直接打开 `docs/index.html`，或访问仓库的 GitHub Pages 站点。各部作品可单独下载为 HTML。建议使用桌面浏览器和耳机，前两部需要 WebGL 2。存档、来信与音频的生成都在浏览器本地完成。

先看《星衍》的序章，再去《洄声岛》坐一圈车。回到《星衍》，打开问号菜单里的《南纬七度》。带着保存下来的网页，打开《第七频率》的「第八封信」。

《消失的风铃城》是交互研究报告，入口在首页右上角。所有人口、气候和迁移数字均来自虚构模型，不能用于现实预测。

## 目录

- `docs/` 内含首页、三个互动网页、实验报告和预览图。可直接部署，不依赖后端。
- `projects/aion/` 内含模拟、双星对照、研究、短片与配乐源码。
- `projects/isle/` 内含海岛场景、列车、邮局及影片源码。
- `projects/radio/` 内含像素画、收音机、电台音乐与存档解析源码。

## 本地构建

使用 Node.js 24，在相应项目目录运行 `npm ci` 和 `npm run build`。各目录的 README 包含演示、测试和导出说明。复制下列产物覆盖对应的部署文件后，提交更新。

| 构建产物 | 站点文件 |
| --- | --- |
| projects/aion/dist/星衍.html | docs/aion.html |
| projects/aion/analysis/fengling.html | docs/research.html |
| projects/isle/dist/洄声岛.html | docs/isle.html |
| projects/radio/radio/dist/第七频率.html | docs/radio.html |

## 发布

在仓库的 Settings → Pages 选择 Deploy from a branch，分支选 main，文件夹选 /docs。等待部署完成。大型影片和原声可作为 Releases 附件单独发布。三维引擎采用 Three.js，对应项目保留第三方许可。此仓库未为原创部分另行指定开放许可。
