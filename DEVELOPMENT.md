# ACE RUSH 开发指南

浏览器和 GitHub Pages 使用根目录的 `index.html`。这个文件由构建脚本生成。日常修改请从 `src/`、`styles/`、`locales/` 或 `assets/` 入手，直接修改生成文件会在下次发布时被覆盖。

## 运行与发布

使用 Node.js 24.18 或更高版本和 npm。在仓库根目录运行。

```sh
npm ci
npm run check
```

双击 `dist/Ace-Rush.html` 可以离线试玩，联网后可使用共享榜和好友挑战。安装依赖只在开发时需要。游戏运行时不需要 Node、外部脚本或 CDN。

| 命令 | 作用 |
|---|---|
| `npm test` | 直接加载源码模块，运行规则、对局、回放、邀请和语言测试 |
| `npm run test:api` | 在内存 SQLite 中运行相邻 `../ace-rush-scores` 项目的真实路由和数据库迁移，核对 180 组击球记录 |
| `npm run build` | 将入口、样式、文案、头像、字体和 Three.js 打进 `dist/index.html` 与 `dist/Ace-Rush.html` |
| `npm run check` | 运行单元测试和构建，检查依赖环、脚本可解析性、内嵌资源和两个文件的一致性 |
| `npm run release` | 通过检查后更新仓库根目录的 `index.html`。本地存在相邻后端时也会运行接口测试 |
| `npm run format` | 用锁定版本的 Prettier 格式化源码和测试 |

将源码、测试和生成的 `index.html` 一起提交。GitHub Pages 从 `main` 的根目录发布。发布后确认原分享网址能打开，并对比线上文件与本次构建的 SHA-256。需要回退时，回退对应的 Git 提交，保留源码与生成文件配套。工作区上级目录如有单独的 `Ace-Rush.html` 快捷副本，发布后用 `dist/Ace-Rush.html` 更新该副本。

## 按改动定位

| 需求 | 优先查看 | 验证 |
|---|---|---|
| 调整蓄力时长、危险档、时机窗口 | [gameplay.js](src/config/gameplay.js)、[PowerShot.js](src/gameplay/PowerShot.js) | 719、720、800、801 毫秒边界，刻度、提示、三语说明 |
| 调整计分 | [scoring.js](src/config/scoring.js)、[Scoring.js](src/gameplay/Scoring.js) | 同步服务端规则，运行接口一致性测试 |
| 改球路、弹跳、压线 | [BallPhysics.js](src/gameplay/BallPhysics.js)、[LineJudge.js](src/gameplay/LineJudge.js) | 第一落点与轨迹一致，界内球弹出后仍算有效 |
| 自动跑位或新增跑位方式 | [CasualMode.js](src/modes/CasualMode.js)、[Movement.js](src/gameplay/Movement.js)、[Flight.js](src/core/Flight.js) | 相同输入回放、来球与回中路径 |
| 触屏、鼠标、键盘 | [Pointer.js](src/input/Pointer.js)、[Keyboard.js](src/input/Keyboard.js)、[Swing.js](src/input/Swing.js) | 补拍、长按未松、暂停和触控取消 |
| 对手名单和打法 | [opponents.js](src/config/opponents.js)、[Strategy.js](src/ai/Strategy.js)、[Shot.js](src/ai/Shot.js) | 头像冲突、轮换去重和来球可达性 |
| 首页、提示、结算、排行榜 | [页面模板](src/page.html)、[ui](src/ui/)、[样式](styles/) | 横竖屏、三语和小屏滚动 |
| 球场、球员、动画、镜头 | [scene](src/scene/) | 球场游览、切换镜头与返回首页 |
| 好友挑战、共享和存档 | [social](src/social/)、[services](src/services/) | 分享链接、追分目标锁定、本机离线与重试 |

## 一拍的执行顺序

1. [主循环](src/core/Loop.js) 负责时钟、暂停与绘制。[对局](src/core/Rally.js) 推进开球、接球、回球、出界、换人和结束阶段。
2. 输入层分辨按下、松开和取消。球员跑位与挥拍分开处理。蓄力档位的起点按毫秒配置，满蓄力时仍属于黄档，超时才进入红档。配置同时驱动提示条、脚下刻度和规则说明。
3. 物理模块计算第一落点。出界只记失误。确认界内后，[奖励处理](src/core/Rewards.js) 更新本局计分、上传序列、难度和反馈。AI 没接到界内球时才加制胜奖励。
4. [结算](src/core/Finish.js) 保存本机纪录、刷新成绩和提交有效回球。上传编码 0、1、2 对应普通、好球、完美，制胜球在编码上加 3。服务端独立复算，不接受客户端自报总分。

## 维护约定

- [State.js](src/core/State.js) 分开保存应用、对局、玩家、挑战、画面和游览状态。一页只运行一场对局。挑战中的 friend / normal 表示追分来源，不能用作未来的跑位模式。
- 新的跑位方式可以复用现有计分和物理逻辑。休闲模式当前负责自动追球、回中和可及性策略。大师模式由手机感应驱动横移，星流仍在规划中。
- 保持 `ace-rush-rally-v3` 存档键、`?lang=` 和 `?challenge=` 兼容。跨版本调整成绩编码或榜单时，先设计后端迁移和旧客户端兼容，再更新前端。
- [旧版回放测试](tests/replay.test.js) 固定随机种子，每秒推进 120 步，对照旧版的 1,301 个采样点。玩法确实需要变化时，核查差异并单独评审新的期望值。
- Three.js 使用仓库中的固定版本和 [MIT 许可](vendor/three.LICENSE)，字形许可保存在字体 JSON 内。不要对压缩引擎、字体和二进制头像执行源码格式化。


## 大师模式

- [倾斜输入](src/input/Tilt.js) 按屏幕方向换算左右倾角，稳定采样一秒，平滑时间为 65 毫秒。横屏死区 2°，9° 满速。竖屏死区 3°，15° 满速。只在主动选择大师或恢复时请求权限。原始传感器值仅用于本地跑位。
- [横屏方向](src/input/Orientation.js) 在横握校准时固定方向并请求原生方向锁定。系统临时转为竖屏时旋转游戏布局，同步交换视口尺寸、媒体查询和安全区。结束感应时还原。横向偏移超过 45° 并保持至少 300 毫秒时中断。改动后运行[横屏测试](tests/landscape.test.js)。
- [校准界面](src/ui/Master.js) 负责试跑、失败回退、数据中断和恢复倒数。[球场提示](src/scene/Footwork.js) 使用实际判定区间。首次校准和前十球漏接只记匿名计数，沿用共享开关。
- [大师跑位](src/modes/MasterMode.js) 在对方击球时确定目标和固定 70% 辅助位移。手动速度上限 2.65 米/秒，最后 1 米减速，站稳后过滤残留倾斜。理想伸拍距离为 1.044 米，距身体左右各 1.594 米内为正常回击，最远可跨步接到 1.804 米。跑位目标用于引导，触球时按实际相对位置判定正反手和可及性。击球后 0.3 秒的回中保护用于消除上一拍的倾斜。改变参数后重跑 [大师对局](tests/master.test.js) 和 [感应测试](tests/tilt.test.js)。
- app.mode 表示已选玩法，match.mode 在开局锁定，challenge.boardMode 只控制查看的榜单。gameMode 传递 casual / master，独立于追分来源 normal / friend。大师本机榜使用单独存档。服务端通过模式区分选手身份和开局凭证，老数据默认为 casual。发布时先更新后端数据库和路由，再发前端。
- 真机验收请使用 HTTPS。分别测试两种横屏方向、竖屏、权限拒绝、断流、锁屏与恢复。用同一台手机验证重开跳过校准、切换玩法从零开始和跨模式挑战隔离。
