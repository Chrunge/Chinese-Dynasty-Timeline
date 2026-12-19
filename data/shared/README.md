# 中国历史基础资料库

两站在这里共用政权、人物、事件、地名和史源。已有的十一卷原件与传记总集仍放在上一级，`shared/` 保存跨卷对照和补录。每条事实只在对应原件修改。首次使用可先看[两站架构图](../../docs/ARCHITECTURE.md#架构图)。

| 修改内容 | 编辑位置 | 注意事项 |
| --- | --- | --- |
| 政权与君主 | [分卷](../README.md)、[政权编号](polities/identities.json)、[中断与复国](polities/interruptions.json) | 分清在位、即位和任职。后凉与后梁、武周与吴周各有编号。西秦与唐的中断按公元年份记载，年表保留交接年，地图按年末选图 |
| 人物 | 分卷、[传记总集](../中国历代非君主人物传记全书.json)、[异名和补充人物](people/identities.json) | 人名不能作为主键。用卷名和任期号关联补充人物，如晋文公对应重耳。履历和传记章节分别编号。`parallelStages` 将同一段经历的不同卷记述关联为一组，核对年份和约年标记。分卷边界只限制定位 |
| 史事 | 分卷、[同一事件的各卷地址](events/events.json)、[史事定位](places/event-sites.json) | 共用事件按明确的对照表归并，原页面地址保留。合叙多年的条目只在有依据时定位到一个节点 |
| 地名 | [秦汉](places/gazetteer.json)、[三国至清](places/medieval-places.json)、[先秦史事地点](places/event-sites.json)、[古今沿革](places/locations.json)、[现代地点补充](places/medieval-modern.json) | 坐标顺序为经度、纬度。同名异地分开，如武昌在不同年代可指今鄂州或今武汉 |
| 史源 | 分卷和传记原书目、[地名与沿革书目](sources/historical-sources.json)、[三国至清补充书目](sources/medieval-references.json) | 共用书目编号对应一个地址，可保留各卷引文标题。专题、疆域内部的同号书目分别识别 |

## 如何传给两站

[构建程序](../../lib/foundation.mjs)按分卷处理实际承位年、人物履历及出处，把原件摘要、分卷记录和对照表写入 `dist/history-core.json`。内部连续坐标的 1、0、-1 依次表示前1年、公元1年和公元2年。任期用卷名和本卷编号定位，人物用稳定人物编号，史事与政权用 `uid` 跨卷查询。保留各卷叙述和来源。

地图从西周起，秦汉地图从前221年起。夏商卷和秦汉卷较早的条目仍在年表。地图额外收录的地点、史事、驻地和选图时段由地图项目维护。两站共用的事件在地图端只写编号和本卷叙述。

## 修改与验收

1. 在本仓库根目录运行 `node build.mjs`、`node build.mjs --check` 和 `npm test`。只改展示文字也要检查原有编号和链接。
2. 在[山河纪年](https://github.com/Chrunge/Chinese-Dynasty-Map-Timeline)根目录运行 `node build.mjs --sqlite`、`node build.mjs --check --sqlite` 和 `node --test`。地图默认读取相邻的 `02-中国朝代时间线`。自定义路径时将环境变量 `DYNASTY_HISTORY_ROOT` 指向本仓库根目录。
3. 双击两站各自的 `dist/index.html`，用同一名称或年份核对。例如搜索“孔明”找诸葛亮，查看赤壁之战的关联人物，在690年对照唐与武周。
4. 两站分开发布。先更新年表主库，再发布依赖该版本的地图。网页读取各自的静态文件，已发布版本不会自动跟随另一站更新。
