# 更新日志 / Changelog

本包遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/) 与 [语义化版本](https://semver.org/lang/zh-CN/)。

本包的版本线**从 0.1.0 开始**：`dsh-nonead-ursim` 是一个独立的 DSH 插件，不延续它从中分离出来的
那份代码库的版本编号。此前那段历史已原样归档到 `CHANGELOG-archive.zh.md`；该文件在准备 0.1.1 时
**已从本仓库移除**（可从导入源码的那个提交 `4c91704` 取回），并且从未进入过发布包。

## [0.4.3] - 2026-12-27

### 变更

- **适配 DSH 0.4.0-rc.1 宿主族。** npm 现行的 `@deepseek-ai/dsh` / `dsh-tools` 候选版
  **0.4.0-rc.1** 随附 `cordis ~4.3.0`（实装 **4.3.0**）与 `schemastery ~3.21.0`（实装
  **3.21.0**）—— 两个新三元组。`dsh` / `dsh-tools` / `engines.dsh` 的支持窗口保持
  **`>=0.2.2 <0.5.0`**（0.3.28 起、用户指定：小于 0.5.0），0.4.0-rc.1 落在窗口内、无需改动；
  `cordis` / `schemastery` 按惯例在 `package.json` 与 lock 根条目的 `peerDependencies`
  **各补一条同三元组 `^` 比较子**（`^4.3.0`、`^3.21.0`），显式钉住 rc.1 宿主的两个新族。
- `test/host-peer-matrix.test.mjs` 钉住新族：`0.4.0-rc.1`（dsh / dsh-tools，窗口内放行）、
  `4.3.0`（cordis）、`3.21.0`（schemastery）。
- lib 代码零改动：插件只消费 `schemastery` 与 `dsh-tools` 的 `defineTool`，没有宿主版本分支；
  0.4.0-alpha.1 → 0.4.0-rc.1 同谱系，value-schema DSL 与路由 / bundle 契约不变（实测见下）。

### 验证

- 用 npm 现装的 **0.4.0-rc.1 宿主**（cordis 4.3.0 / schemastery 3.21.0 / dsh-tools 0.4.0-rc.1）
  跑 `scripts/check-host-compat.mjs`：**5/5 项通过**（4 条 peer + `engines.dsh`）、**89/89**
  工具经宿主真实 value-schema DSL 注册、六条 twin 路由、注册上报与 `dsh.client` /
  `__ModuleLoader__` bundle 契约全部通过，退出码 0。
- 对本机已装 **0.4.0-alpha.1** 宿主（Nonead DSH Desktop 4.0.1）复跑 `npm run verify:host`：
  同样全部通过 —— 新增比较子只放宽声明，不影响旧族判定。
- `npm run check` 退出码 0；`npm test` **62 项 —— 62 通过 / 0 失败 / 0 跳过**。

## [0.4.1] - 2026-12-25

### 修复

- **自动探测现在能找到 DSH Desktop 4.x 随附的内置 Python。** `lib/python-bin.js` 过去只查旧的
  `<DSH_HOME>/dsh-runtimes/<runtime>/dependencies/python/` 布局，而 Desktop 4.x 没有这个目录 ——
  它的运行时位于安装目录下
  `<安装目录>/resources/runtime/<arch>/<runtime>/dependencies/python/`。因此在 PATH 上的
  `python` / `py -3` 是不带 `numpy` 的 Python 3.12 的机器上，尽管 Desktop 自带了可用的解释器，
  仿真开关仍会报「找不到可用的 Python 解释器」。
- `desktopResourcesDirs` 从宿主线索定位安装目录 —— `process.execPath`（Desktop 以 Node 方式运行
  插件时即 Desktop 可执行文件）、`process.resourcesPath` 以及 `DSH_INSTALL_DIR` /
  `DSH_NODE_EXECUTABLE` / `DSH_DESKTOP_NODE_EXECUTABLE` 环境变量；
  `desktopRuntimeCandidates` 枚举 `<resources>/runtime/<arch>/<runtime>/dependencies/python/`
  （Windows 为 `python.exe`，其它平台为 `bin/python3`），优先宿主架构，且只保留实际存在的路径。
  旧的 `<DSH_HOME>/dsh-runtimes` 候选仍排在前面；显式钉死的 `pythonBin` 仍绝不回退到任何候选。
  解析缓存键现在包含这些宿主线索。
- `AUTO_PYTHON` 的错误提示现在同时列出两代内置运行时布局。

### 验证

- `node --test test/python-bin.test.mjs`：21 个用例全部通过，覆盖分别凭各条宿主线索定位 Desktop 4.x
  资源目录、旧布局优先、资源缺失，以及缓存随线索失效。
- 在真实 Desktop 进程里实测自动探测（`ELECTRON_RUN_AS_NODE`，清掉 `PYTHON*` / `DSH_*` 解释器线索，
  `DSH_HOME` 指向不存在的目录）：仅凭 `process.execPath` 就解析到 Desktop 内置 Python 3.12
  （来源：DSH 内置运行时）。
- `npm run check` 退出码 0；`npm test` **62/62**（0 失败 / 0 跳过）；`verify:models` 14 个 GLB /
  20.86 MB / 0 条问题；`verify:host` 对已安装宿主 5/5 项通过、89/89 工具注册成功。
- 在受影响的本机上，把 profile 的 `nonead-ursim.config.pythonBin` 指向 Desktop 内置解释器并热重载后，
  宿主工具 `ursim_ping` 返回 `pong` 与 `{"python":"3.12.14","urbasic":true}`；随后 `ursim_sim_start`
  成功开启离线 UR5e 仿真（`127.0.0.1`），返回 `simulated: true` / `active: true`。未做 GUI 面板人工点验，
  也未连接真机。

## [0.3.28] - 2026-12-25

### 变更

- **`dsh` / `dsh-tools` / `engines.dsh` 的支持窗口改为单一范围 `>=0.2.2 <0.5.0`**（用户指定：
  0.2.2 及以上、含 0.3.x 与 0.4.x 谱系、小于 0.5.0）。十一条比较子的 `||` 列表被替换；
  `cordis` / `schemastery` 的逐族比较子列表原样保留。
- 数值窗口内的预发布宿主（0.2.3-alpha.4、0.3.0-rc.3/4、0.4.0-alpha.1）一律放行 ——
  `verify:host` 的 peer 求值改为带 `includePrerelease: true`，与宿主对 `engines.dsh` 的求值参数
  一致。下界 0.2.2 以下的旧族（0.1.x、0.2.0-rc.2、0.2.1-*、0.2.2-alpha/rc）与 0.5.0+ 移出窗口；
  矩阵测试对它们逐条**判负**，边界不会被悄悄放宽。
- `test/host-peer-matrix.test.mjs` 按两套语义重写：窗口包的范围必须逐字等于 `>=0.2.2 <0.5.0`
  并对钉住的版本列表满足/判负；比较子包保留同三元组 `^` 断言。`0.3.0-rc.4` 钉为受支持族
  （远端发版会话在 0.3.27 发布前实测过）。
- 仓库旧 dev 副本（`dsh` 0.2.0-rc.2）现在落在窗口之下：`verify:host:legacy` 报出窗口边界而非
  通过。两份 README 同步更新。

### 验证

- `npm run check` 退出码 0；`npm test` **62/62**（0 失败 / 0 跳过）。
- 对本机已装 0.4.0-alpha.1 宿主的 `verify:host`：**5/5 项通过** —— 4 条 peer 加 `engines.dsh`
  （全部对 `>=0.2.2 <0.5.0` 求值）、**89/89** 工具经宿主真实 value-schema DSL 注册、六条 twin
  路由、注册上报与 `dsh.client` / `__ModuleLoader__` bundle 契约全部通过。退出码 0。
- 矩阵测试 **8/8**：窗口语义、lock/package 一致、engines 与 peer 逐字一致、以及每个钉住族的真实
  `satisfies`（窗口包带 `includePrerelease`）。

## [0.3.27] - 2026-12-24

### 变更

- **适配 DSH 0.4.0-alpha.1 宿主族。** Nonead DSH Desktop 4.0.1（由
  `nonead-dsh-desktop-essentials` b1f569e0 构建）搭载 `@deepseek-ai/dsh` / `dsh-tools`
  0.4.0-alpha.1、`cordis` 4.2.2-alpha.3、`schemastery` 3.20.2-alpha.3。`dsh` / `dsh-tools`
  只需新增 0.4.x 谱系预留 `^0.4.0-0` —— 与 0.4.0-alpha.1 同 `major.minor.patch` 三元组，
  放行整条 0.4.x 谱系 —— 与既有比较子并列写入 `package.json`、lock 根条目与 `engines.dsh`；
  `cordis`（4.2.2）与 `schemastery`（3.20.2）跳到了新三元组，各补**一条**比较子
  （`^4.2.2-alpha.3`、`^3.20.2-alpha.3`）。不替换任何范围；每个受支持族都保留比较子。
- `test/host-peer-matrix.test.mjs` 钉住新族：`0.4.0-alpha.1`、`0.4.0`、`4.2.2-alpha.3`、
  `4.2.2`、`3.20.2-alpha.3`、`3.20.2`。
- **已发布的 `0.3.27` tarball 是 `0.3.24` 的产物换上了版本行。** `0.3.24` 的 tarball 已经在
  npm 上，再发一次会被拒绝（`cannot publish over the previously published versions: 0.3.24`），
  而且那次发版早于本仓库的适配提交落地 —— 所以版本行（`package.json`、`package-lock.json`、
  两份更新日志与 README 的回归记录）推进到 `0.3.27`，而上面的 0.4.0-alpha.1 适配留给下一次
  发布。**那份已发布产物里没有任何源码、schema、提示词、测试或素材改动**。
- 远端标签 `v0.3.26` 与 `v0.3.27` 之前都指向 `0.3.24` 的提交 `6212864`；`v0.3.27` 已移到
  发版提交。`0.3.26` 从未发布到 npm，其标签保持原位不动。

### 验证

- 对本机已装 0.4.0-alpha.1 宿主的 `verify:host`（从 `resources/app.asar` 读出，经桌面可执行
  文件自举）：**5/5 项通过** —— 4 条 peer 加 `engines.dsh`（此前这五项在该宿主上全部失败）、
  **89/89** 工具经宿主真实 value-schema DSL 注册、六条 twin 路由、注册上报与
  `dsh.client` / `__ModuleLoader__` bundle 契约全部通过。退出码 0。
- 用同一脚本复核向下兼容：rc.3 宿主（0.3.0-rc.3 / cordis 4.2.1 / schemastery 3.20.1）与仓库
  旧 dev 副本（dsh 0.2.0-rc.2 / cordis 4.0.4 / schemastery 3.18.4）均仍报全部通过。
- 对材料化的 0.4.0-alpha.1 契约包复核：插件只 import `@deepseek-ai/schemastery` 与
  `@deepseek-ai/dsh-tools`；`defineTool` 仍在 dsh-tools `lib/index.js` 导出，
  `sidebar.right.*` 槽位仍由 `dsh-client-ui-sidebar-right` 提供；不依赖 0.4.x 新包
  （`dsh-hmr`、`dsh-acp-app`、`dsh-sdk-app`、`dsh-tool-fs`、`dsh-headless`、`dsh-schedule`、
  `dsh-tool-pwsh` 等）。
- `npm run check` 退出码 0；`npm test` **62 项 —— 62 通过 / 0 失败 / 0 跳过**
  （51 个测试文件 + 11 道门禁）；`npm run verify:models` 接受全部 14 个 GLB（20.86 MB，0 条问题）。
- `npm run verify:host` 对 rc.4 宿主（`dsh` / `dsh-tools` **0.3.0-rc.4**、`cordis` 4.2.1、
  `schemastery` 3.20.1）：4/4 项 peer 检查、`engines.dsh` 通过、**89/89 工具**经宿主真实 DSL
  注册成功、六条 twin 面板路由齐全 —— 全部通过。
- `npm publish --dry-run` 打包出 `dsh-nonead-ursim-0.3.27.tgz`（51 个文件，15.5 MB 压缩 /
  24.0 MB 解包，shasum `5ab75fe27d4d7c2065163954027d5891859727cf`），`prepublishOnly` 门禁全绿。

## [0.3.26] - 2026-12-17

### 变更

- **把 DSH 0.3.0-rc.3 宿主族钉进兼容矩阵。** Nonead DSH Desktop 3.0.4 搭载 `@deepseek-ai/dsh` /
  `dsh-tools` 0.3.0-rc.3、`cordis` 4.2.1、`schemastery` 3.20.1。不需要补新的 peer 比较子：
  `^0.3.0-0`（为整条 0.3.x 谱系预留）、`^4.2.0-alpha.1`、`^3.20.0-alpha.1` 已经放行这些版本。
  本版不新增范围、不改代码；它记录这一族已实测，并把文档里的窗口移到它。
- 兼容矩阵同时钉住本机已装宿主族 `dsh` / `dsh-tools` 0.2.3-alpha.4、`cordis` 4.2.0-alpha.3、
  `schemastery` 3.20.0-alpha.3（由 `^0.2.3-alpha.2` 覆盖）。

### 验证

- 对 rc.3 宿主的 `verify:host`（0.3.0-rc.3 / cordis 4.2.1 / schemastery 3.20.1，取自 Nonead DSH
  Desktop 3.0.4 `vendor/dsh-runtime/0.3.0-rc.3` 的 tarball）：**4/4 项 peer 检查**、`engines.dsh`、
  **89/89** 工具经宿主真实 value-schema DSL 注册、六条 twin 路由、注册上报与
  `dsh.client` / `__ModuleLoader__` bundle 契约全部通过。对本机已装宿主
  （`dsh` / `dsh-tools` 0.2.3-alpha.4、`cordis` 4.2.0-alpha.3、`schemastery` 3.20.0-alpha.3，
  从 `resources/app.asar` 读出）同一条检查同样通过。
- rc.3 契约复核：保留 `defineTool`；sidebar-right 的 `sidebar.right.*` 槽位（插件用到
  `sidebar.right.pane.tab`、`sidebar.right.tab.guide`）与 tab 注册表 `register` 形状未变；
  `dsh.client` 清单结构未变（`platform` 必填字符串，`inject` / `external` 字符串数组，
  `immediately` 布尔值）。
- `npm run check` 退出码 0；`npm test` **62 项 —— 62 通过 / 0 失败 / 0 跳过**（51 个测试文件 +
  11 道门禁）。

## [0.3.25] - 2026-12-10

### 修复

- **Windows 上的 Store 别名 `python` 不再让仿真开关直接失败。** `pythonBin` 的缺省值是 `python`，
  而在 `python` / `python3` 是 Microsoft Store 执行别名桩
  （`%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe`）的机器上，这个名字解析到的是一个只打印
  「Python was not found…」并以 **9009** 退出的启动器。worker 被对着它 spawn，面板因此只报
  `UR worker exited (code=9009, signal=?)`。新增 `lib/python-bin.js`：**不信任名字，只信任实测** ——
  候选解释器必须能启动、能 `import numpy`、版本 ≥ 3.8。顺序为 `DSH_URSIM_PYTHON` / `UR_PYTHON` /
  `PYTHON` → `python3` → `python` → `py -3`（Windows；先把启动器解析成它真正要跑的
  `sys.executable`）→ `<DSH_HOME>/dsh-runtimes/<runtime>/dependencies/python/` 下的 DSH 内置运行时。

### 变更

- `pythonBin` 语义：缺省 `python` = **自动探测**；写任何其它值 = 硬要求，按原样探测，失败时连同
  探测原因一起报错，**不会**被悄悄换成别的解释器。
- 解析失败时错误信息是 `UR worker 无法启动：…` 并列出每个候选及各自的原因 —— Store 桩会直接写成
  「exit 9009: Python was not found…」，而不是一个光秃秃的退出码。`stats().python` 报告实际使用的解释器。
- `scripts/run-tests.mjs` 复用同一个解析器，并把选中的解释器以 `UR_PYTHON` 传给每个测试子进程；
  在 `python` 只是别名的机器上，`npm test` 不再整批跳过那 17 个依赖 Python 的用例。
- `npm run check:ops`、`npm run test:python`、`npm run verify:models` 也不再直接调 `python`：
  改走 `scripts/check-ops.mjs` / `scripts/python-run.mjs` 复用同一条解析链路。此前在本机上
  `npm run check` 会在 `check:ops` 第一步以 9009 退出。

### 验证

- 新增 `test/python-bin.test.mjs`（10 例）：9009 桩被拒且原因带退出码、缺 numpy 时给
  `pip install -r requirements.txt` 提示、版本下限、优先级（环境变量 > PATH > 内置运行时）、
  内置运行时回落、显式路径硬报错、缓存。
- 在出问题的那台机器上：解析器选中内置运行时 Python 3.12.14，真实 worker 对 `ursim_ping` 回
  `{"python":"3.12.14","urbasic":true}`，`ursim_sim_start(model: ur12e)` → `sim_status` →
  `sim_stop` 全程往返正常。

## [0.3.24] - 2026-12-07

### 变更

- **把 0.3.23 的那份产物换到正确的版本行上重新发布。** 线上 `0.3.23` 的 tarball 是从提交 `dfc7182`
  打出来的（该版本的 `gitHead` 记录的正是它），但同一提交上早已打好 `v0.3.24` 标签，而
  `package.json` 仍写着 `0.3.23` —— 两者叠加的结果是 **0.3.24 永远发不出去**，版本号总比自己的
  标签落后一次发布。本版把版本行（`package.json`、`package-lock.json` 与两份更新日志）移到
  `0.3.24`。**没有任何源码、schema、提示词、测试或素材改动**：与 0.3.23 相比，发布包只在版本行、
  两份更新日志与 README 的回归记录上有差异。另有 4 个文件在 0.3.23 里是以 LF 交付的（`LICENSE`、
  `lib/index.js`、`lib/tool-defs.js`、`python/ur_sim.py`），本版按 Windows `core.autocrlf=true`
  检出的 CRLF 打包，逐字节比对前请先归一化行尾。请把本版当作一次打包修正，而不是一组新功能。

### 验证

- `npm run check`（39 项）、`npm test`（50 个测试文件 + 11 项门禁）与 `npm run verify:host` 全部通过。
  `verify:host` 对的是正在运行的 Nonead DSH Desktop 2.3.6 宿主 —— `@deepseek-ai/dsh` /
  `dsh-tools` **0.2.3-alpha.4**、`cordis` 4.2.0-alpha.3、`schemastery` 3.20.0-alpha.3：4/4 peer
  检查、`engines.dsh`、**89/89 工具**经宿主真实 DSL 注册成功，六条 twin 面板路由齐全。
- `npm publish --dry-run` 打包出 `dsh-nonead-ursim-0.3.24.tgz`，`prepublishOnly` 门禁全绿，说明真正
  上传之前的路径已经验证过。

## [0.3.23] - 2026-11-30

### 变更

- **把 DSH 0.2.3-alpha.3 宿主族钉进兼容矩阵。** Nonead DSH Desktop 2.3.6 装的是
  `@deepseek-ai/dsh` / `dsh-tools` 0.2.3-alpha.3、`cordis` 4.2.0-alpha.2、`schemastery` 3.20.0-alpha.2。
  这一族**不需要新增比较子**：`^0.2.3-alpha.2`、`^4.2.0-alpha.1`、`^3.20.0-alpha.1` 已经放行它们 ——
  semver 只在「范围内存在同 `major.minor.patch` 三元组的比较子」时放行预发布版本，而 alpha.3 与
  alpha.2 同属 `0.2.3` 三元组、只是预发布标识递增。因此本版不加范围、不改代码，只把「这一版确实
  实测过」写进矩阵，并把文档里的窗口右端点移到它。

### 验证

- `npm run verify:host` 对运行中的 2.3.6 宿主：**4/4 项 peer、`engines.dsh`、89/89 工具**、六条面板路由、
  注册上报、`dsh.client` 与 bundle 契约全部通过。
- 本插件绑定的 8 个包（dsh、dsh-tools、`dsh-client-ui-sidebar-right`、`dsh-client-ui-slots`、
  `dsh-client-modules`、`dsh-app-boot`、cordis、schemastery）在 0.2.3-alpha.2 → alpha.3 之间逐文件比对：
  `cordis` 4.2.0-alpha.2 与 `schemastery` 3.20.0-alpha.2 **只有 `package.json` 变化**（产物逐字节相同）。
- 对 `v0.2.3-alpha.2` 升级指南 30 项做了与本插件相关的契约复核：`dsh-tools` 的 `defineTool` 保留，只改了
  两个本插件未引用的错误类名；六个 `sidebar.right.*` slot 名与 tab-registry 的 `register` 形状未变
  （`tab-registry.d.ts` 唯一差异是类型导入多了 `/client` 后缀）；本插件不 import 任何 `@deepseek-ai/*`
  客户端包，结构选择器也只命中自己的 `ursim-twin-*` 节点，因此 slot 包裹层与 React 19 的改动不适用。
- `npm run check`、`npm test`、`npm run verify:models` 均通过。

## [0.3.22] - 2026-11-27

### 修复

- **补齐 registry 上 0.3.21 缺失的文档。** 已发布的 `dsh-nonead-ursim@0.3.21` 带着 `engines.dsh`、
  `verify:host:legacy` 与本次全部代码，但包内 `CHANGELOG.md` / `CHANGELOG.zh.md` 仍是 0.3.20 那一版
  （没有 `[0.3.21]` 条目），`README.md` / `README.zh.md` 的宿主支持范围也还停在 `0.2.2-alpha.3`。
  npm 上已发布的版本不可覆盖，因此本版只同步文档，不改任何代码。

### 验证

- `npm run check` 退出码 0。
- 逐文件比对发布包与仓库 HEAD：`package.json`、`lib/index.js`、`lib/client.js`、`lib/tool-defs.js`、
  `lib/twin-routes.js`、`cordis.patch.yml`、`python/ur_worker.py`、`python/ur_sim.py` 全部一致，
  差异只落在 4 份文档上 ⇒ 0.3.21 的功能内容与本版相同。

## [0.3.21] - 2026-11-27

### 新增

- **声明 `engines.dsh`，把宿主支持窗口写到新核心真正读取的位置。** DSH 0.2.3-alpha.2 的兼容门禁
  **先读插件清单的 `engines.dsh`**，只有它未声明才回落到逐个 peer 判定（宿主源码注释给了具体理由：
  只读 peer 的判定在 62/2796 对 (package, runtime) 上过于宽松 —— `dsh-file-explorer-kit`、
  `dsh-workspace-kit` 根本没有 dsh peer）。本插件此前只有 `engines.node`，等于把窗口漏在门禁之外；
  现在 `engines.dsh` 与 `@deepseek-ai/dsh` 的 peer 范围完全一致（含 `^0.2.3-alpha.2`，并向 0.3.x
  全谱系预留 `^0.3.0-0`）。npm 只校验 `node` / `npm` 两个 engine，因此这条声明对 npm 安装与旧核心都无副作用。

### 变更

- **宿主自检增加 `engines.dsh` 断言，并新增 `npm run verify:host:legacy`。**
  `scripts/check-host-compat.mjs` 现在按宿主同样的参数（`semver.satisfies(运行时版本, 范围,
  { includePrerelease: true })`）评估这条声明，不一致直接 FAIL。`verify:host` 仍针对已安装宿主，
  `verify:host:legacy` 用仓库自带的旧 dev 副本（`dsh` 0.2.0-rc.2 / `cordis` 4.0.4 /
  `schemastery` 3.18.4）跑同一条检查 —— 向下兼容从「手工跑过两次」变成一条可复跑的命令。
- `test/host-peer-matrix.test.mjs` 增加两条断言：lock 根条目的 `engines` 必须与 `package.json` 一致；
  `engines.dsh` 必须覆盖全部受支持宿主版本（含全部预发布族），否则该宿主上插件会被拒载。

### 验证

- `npm run verify:host`（真宿主 0.2.3-alpha.2 / cordis 4.2.0-alpha.1 / schemastery 3.20.0-alpha.1）：
  peer 4/4、`engines.dsh` PASS、89/89 工具、6 条路由、客户端 bundle 契约 PASS。
- `npm run verify:host:legacy`（0.2.0-rc.2 旧 DSL）：同样全绿 ⇒ 向下兼容有实测证据，不只是声明。
- `npm run check` 退出码 0；`test/host-peer-matrix.test.mjs` 8/8 通过。

## [0.3.20] - 2026-11-27

### 修复

- **发布门禁在 Windows 上假红，卡住了 `npm publish` 的 `prepublishOnly`。** `docs/tool-matrix.md` 是
  `node scripts/tool-matrix.mjs --write` 的生成物，而校验侧对它做**逐字节**比较。在
  `core.autocrlf=true` 的 Windows 上，git 会按 CRLF 检出这一文件，于是内容与 blob 完全一致
  （`git status` 报 ` M`、`git diff` 为空）、门禁却判「生成物与代码不一致」—— 把「检出方式」误判成
  「生成物落后于代码」。两侧兜底：`.gitattributes` 把 `docs/tool-matrix.md` 与 `docs/tool-matrix.json`
  钉成 `text eol=lf`（管**新检出**；刻意不用 `-text`，否则在 Windows 上编辑这份文件会把 CRLF 提进 blob），
  `scripts/tool-matrix.mjs` 读入后先做 CRLF→LF 归一化再比较（管**已有检出**）。这与 `lib/client.js`
  早先那次假红是同一根因，注释里已经记过一次，这次把同样的两层防线补到了生成物上。

### 变更

- **`version` 字段回到规范 semver。** `package.json` / `package-lock.json` 三处由 `v0.3.19` 改回
  `0.3.20`：`npm pack` 实测会把该字符串**原样**写进 tarball 名（`dsh-nonead-ursim-v0.3.19.tgz`），
  说明 npm 不做归一化，发布元数据会跟着变成非规范的 `v…`。git 标签仍是 `v0.3.20` —— `v` 前缀只属于标签。

## [0.3.19] - 2026-11-27

### 变更

- **推进版本线，无行为变化。** 版本由 0.3.18 推进到 0.3.19：工具集（89 个）、受门禁 op（50 个）、
  peer 范围与客户端产物都与 0.3.18 一致。宿主适配的改动由 0.3.18 的提交承载，该版本正式承接它。

## [0.3.18] - 2026-11-26

### 变更

- **适配 `@deepseek-ai/dsh` 0.2.3-alpha.2。** peer 范围按新版本族各补一条比较子 —— `dsh` 与
  `dsh-tools` 补 `^0.2.3-alpha.2`，`cordis` 补 `^4.2.0-alpha.1`，`schemastery` 补
  `^3.20.0-alpha.1` —— 因为 semver 只放行「范围内存在**同** `major.minor.patch` 三元组比较子」的
  预发布版本：`^0.2.2-rc.2` 到不了 `0.2.3-alpha.2`，而 `^0.3.0-0` 的起点在它之上。所有旧版本族逐条保留。

### 验证

- **先测真宿主、再改范围，不是改完再看。** 运行中的安装是 Nonead DSH Desktop 2.3.4（`dsh` /
  `dsh-tools` 0.2.3-alpha.2、`cordis` 4.2.0-alpha.1、`schemastery` 3.20.0-alpha.1）；
  `npm run verify:host` 报告 **4/4 项 peer 通过 + 89/89 工具**经宿主真实 DSL 注册、6 条面板路由齐全、
  客户端 bundle 契约成立。0.2.2-rc.5 → 0.2.3-alpha.2 的产物也做了逐文件比对而不是假定兼容：
  7 个 `sidebar.right.*` 槽位名完全一致，tab 注册契约（`register` / `get` / `guide`）未变，
  cordis 4.2 唯一的破坏性变更（`ctx.root` 改为 `Context.root` 符号）在本插件中**没有任何调用点**。

### 修复

- **三处此前遗留的宿主表述滞后。** `README.md` / `README.zh.md` 仍写实测宿主为 0.2.2-rc.2 /
  0.2.2-alpha.3，`scripts/check-host-compat.mjs` 仍把 89 个工具的表称作「当前的 87 个」，
  `test/host-peer-matrix.test.mjs` 也没收录产物已被验证逐字节相同的 0.2.2-rc.3 / rc.4 / rc.5 三族。
  现在全部与实际测量一致。
- **两份 README 的测试计数把划分写错了。** 英文写「the 50 Node test files」、中文写「仅 Node 32」，
  而 `test/test-manifest.json` 实际是 33 个 Node 测试文件 + 17 项依赖 Python 的用例 —— 合计 50 个。
  回归段同时换成本次的真实数字（61 项、61 通过 / 0 失败 / 0 跳过）与本次实测的宿主版本。

## [0.3.17] - 2026-11-13

### 新增

- **侧边栏卡片有了图标。** 16×16 的线描协作臂 —— 底座横板、立柱、大臂、小臂与实心腕关节 —— 全部用
  `currentColor` 描边，因此随卡片文字颜色走，也跟着宿主的状态配色变，不需要额外传参。它刻意只画
  **一个**图形：先前几稿把臂配上虚线的「数字孪生」重影、虚线圆弧或播放三角，而在宿主实际渲染的
  22–26 px 上，第二个元素不是与臂粘连（重影只离 3 px，糊成一块灰），就是缩成一个认不出的点。
  `src/client/tab-icon.js` 的文件头记下了这些被淘汰的方案与原因，免得下一次又从零试一遍。宿主没有
  React 时抛明确的 `TypeError`，不再留一张空白卡片。

### 变更

- **卡片标题跟随界面语言。** 中文为 拓德UR仿真器，英文为 *Nonead UR Simulator*，ja / de / fr / es /
  pt / ru 各有本地措辞，八种语言都在 `src/client/strings.js` 与 `src/client/locales/*.js` 里。标题
  是以 thunk 的形式交给宿主 tab 注册表的，切换界面语言时会重新读取，无需重新注册。
  `test/strings.test.mjs` 钉住这套取值：两种语言万一算出同一个标题，用例就失败 —— 漏翻不会悄悄溜过去。
- **推进版本线**，让图标与本地化标题作为正式版本发布。工具集（89 个）、六条孪生路由与 peer 范围都与
  0.3.16 一致。
## [0.3.16] - 2026-11-13

### 变更

- **推进版本线，让 0.3.15 的侧边栏修复作为正式版本发布。** 行为无变化：客户端产物、工具集（89 个）、六条孪生路由与 peer 范围都与 0.3.15 一致。该修复最初是以 0.3.15 构建并部署进本地 profile 的；此版本的作用是把同一份内容换成一个从未被任何 profile 以快照形式装过的版本号发出去。

## [0.3.15] - 2026-11-13

### 修复

- **右侧栏的插件卡片重新可见**（用户要求：「同时适配一下侧边栏插件，现在还是看不到插件卡片」）。此前客户端半**从未注册过任何东西**：它把宿主自带的一张引导卡深度克隆进 `[data-sidebar-right-guide="true"]`，再把原生列内联隐藏。而那个容器归 React 所有，且当前 profile 装了 `dsh-better-sidebar` —— 它通过 `sidebar.right.tab.guide` 席位接管引导页正文，卡片来自**宿主 tab 注册表**（`ctx.sidebarRightTabs`）。因此一个不在那棵 React 树里的 DOM 节点既不会被列为卡片、又会在下一次重渲染时被抹掉 —— 正是用户看到的现象。现在改为官方注册，与宿主随包发布的引导类型走同一条路：用 `ctx.sidebarRightTabs.register({ id, kind, priority: 'extension', keepMounted, title, guide: [{ id, order, title, description }] })` 登记卡片与类型，用 `ctx.slots.inject('sidebar.right.pane.tab', …)` → `ctx.slots.register({ name: 'sidebar.right.pane.tab', key: id }, Body)` 登记页正文，标题交给注册表。**仅当**宿主两个服务都不存在时才退回原来的 DOM 注入；`globalThis.__URSIM_TWIN__.mode` 会记录实际生效的是哪条路（`sidebar-right-tab` / `right-dock-dom`）。两处登记按**反序**释放（先正文、再席位、最后类型）—— 先撤类型会让宿主立刻丢弃该页，而它的正文还挂着。
- **页正文经由宿主的 React 渲染**，因此客户端 bundle 现在把 `react` 外置（`--external:react`）而不再打包第二份 —— 重复的 React 正是运行时 "Invalid hook call" 的来源。组件用 ref 持有容器，WebGL 面板按「每个 tab 挂载一次、卸载时释放」工作，不再每次渲染重建。

### 变更

- **宿主兼容窗口扩到 0.2.1 … 0.3.0**（用户要求：「插件需要适配 0.2.1 到 0.3.0，当前是 0.2.2-rc.2」）。运行中的宿主实装 `@deepseek-ai/dsh` / `dsh-tools` **0.2.2-rc.2**、`cordis` **4.1.0**、`schemastery` **3.19.0**，声明的范围一个都没覆盖。本次为 dsh / dsh-tools 补 `^0.2.1-rc.1`、`^0.2.2-rc.1`、`^0.2.2-rc.2` 与 **`^0.3.0-0`**，为 cordis 补 `^4.1.0`、schemastery 补 `^3.19.0`，同时保留此前全部版本族。`0.3.0` 本身尚未发布（npm `next` 仍是 `0.2.2-rc.2`），故用 `^0.3.0-0` 预留整条 0.3 线**并含预发布** —— 朴素的 `^0.3.0` 会把 `0.3.0-rc.x` 挡在外面。与以往一样，`package.json` 与 `package-lock.json` 根条目写同一份声明。
- `dsh.client.inject` 现在声明 `@deepseek-ai/dsh-client-ui-slots` 与 `@deepseek-ai/dsh-client-ui-sidebar-right`，由宿主保证客户端半运行前这两个服务已就绪；并补上 `dsh.manifestVersion: 1`（当前加载器并不强制它，声明是为了与其他 bundle 的文档口径一致）。

### 新增

- **`src/client/sidebar-native.js`** —— 官方席位：类型 + 引导卡 + 页正文；释放幂等，服务缺失时通过 `onUnavailable` 交回 DOM 回退；`title` / `description` 是本地化 thunk（`strings.js` 的 `dockLabel` / `dockDescription`），每次调用重读语言，切语言无需重新注册。
- **`test/sidebar-native.test.mjs`**（7 个用例）钉住登记形状、挂载/卸载生命周期、释放顺序，以及「半套登记」的失败面（缺 `sidebarRightTabs` / 缺 `slots` / 前置条件不满足时必须什么都不留下，且只在确实需要回退时调用 `onUnavailable`）。
- `test/host-peer-matrix.test.mjs` 另钉 `0.2.1-rc.1`、`0.2.2-rc.1`、`0.2.2-rc.2`、`0.3.0`、`cordis 4.1.0`、`schemastery 3.19.0`。

### 未改动

- 工具、路由、仿真 op 与提示文案均无改动；工具注册仍是 **89/89**，6 条 twin 路由不变；两个服务都不存在的宿主继续用原来的 DOM 注入入口。

## [0.3.14] - 2026-11-04

### 变更

- **按当前 DSH 版本重新核对宿主兼容，并保持向后兼容**（用户要求：「本插件需要适配当前的版本，同时兼容之前的版本」）。运行中的宿主（Nonead DSH Desktop）实装 `@deepseek-ai/dsh` / `dsh-tools` **0.2.2-alpha.3**、`cordis` **4.0.6-alpha.2**、`schemastery` **3.18.6-alpha.2**，而声明的范围停在上一代 —— 于是 `verify:host` 的 4 项 peer 断言全红，功能项却全绿（89/89 工具、6 条路由、客户端 bundle 契约）。本次为 `0.2.2-alpha.3`、`4.0.6-alpha.2`、`3.18.6-alpha.2` 各补一条比较子，并**保留此前全部版本族**（`^0.1.2-rc.1`、`^0.1.7-rc.2`、`^0.2.0-rc.2`、`^0.2.1-alpha.5`、`^4.0.2`、`^4.0.5-alpha.2`、`^3.18.2`、`^3.18.5-alpha.2`）—— 曾经支持的宿主不会再变成不支持。`package.json` 与 `package-lock.json` 根条目写同一份声明，因为 `npm ci` 以锁文件为准。必须逐族补比较子的原因：semver 只放行「范围内存在**同一** `major.minor.patch` 三元组比较子」的预发布版本，所以 `^0.2.1-alpha.5` 永远匹配不到 `0.2.2-alpha.3`。
- **`npm run verify:host` 在打包形态的宿主上开箱可用**。运行中的程序把模块放在 `resources/app.asar`，普通 Node 根本读不进去，于是这条检查以前要么找不到宿主、要么悄悄退到仓库自带的 `@deepseek-ai/dsh-tools` dev 副本上。现在两种安装形态都能识别：常见位置落空时逐盘扫描 `<安装目录>/resources/app.asar`（本机装在 `D:\Software\Nonead DSH Desktop`）；命中打包宿主时用宿主自己的可执行文件加 `ELECTRON_RUN_AS_NODE=1` 重跑自己 —— 也就是插件实际加载的那个运行时。若最终仍只能用仓库 dev 副本，会明确标注，而不是静默通过。

### 新增

- **`test/host-peer-matrix.test.mjs`** 钉住受支持的宿主版本矩阵（dsh / dsh-tools `0.1.2-rc.1` → `0.2.2-alpha.3`，cordis `4.0.2` → `4.0.6-alpha.2`，schemastery `3.18.2` → `3.18.6-alpha.2`）以及 `package.json` ↔ `package-lock.json` 的 peer 一致性：以后升级宿主既不会悄悄丢掉旧族，也不会只改两个文件中的一个。

### 未改动

- 工具、路由、仿真 op、面板行为与提示文案均无改动；工具注册仍是 **89/89**，6 条 twin 路由不变。

## [0.3.13] - 2026-11-02

### 变更

- **版本线推进**（用户要求）：**代码与 `0.3.12` 完全一致**，本版只推进版本号 —— `package.json` 的 `version` 与 `package-lock.json` 的两处根条目（顶层 `version` 与 `packages[""].version`）一起到 `0.3.13`。同时把 0.3.12 发布后落在 `main` 上的四处 README 文档整理归入本版说明：把 npm 发布标注提到 H1 下方独立一行、顶部改用 npm 版本徽章、状态徽章扩展到 11 个、顶部增加中文 / English 语言切换链接。工具、路由、仿真 op、面板行为与提示文案均无改动，已装 0.3.12 的用户无需为此版重新安装。

## [0.3.12] - 2026-10-28

### 新增

- **面板界面支持 8 种语言，并跟随桌面程序的语言设置**（用户要求）。语言包括简体中文、英文、日语、西班牙语、法语、德语、俄语与巴西葡萄牙语；`pt-BR` 与桌面端的 `pt` 共用一套词条，繁体中文仍归入简体中文（有繁体词条时再细化）。语言**不是猜的**：桌面端的语言服务切换语言时会把活动语言写进 `<html lang>`（`zh` 写成 `zh-CN`，其余直接写 id），面板优先读它，其次读原生壳注入的 `__DSH_LOCALE__`，最后才退回 `navigator.language` —— 所以在桌面端切语言，面板就跟到同一种语言；认不出的语言回退中文（对中文用户绝不退化成英文）。切换**不需要刷新页面**：面板改用 `liveStrings()`（每次取值按当前 `<html lang>` 解析的 Proxy），下一次渲染就是新语言。每种语言 143 个键（含安全模式 / 机器人模式 / 程序状态三组枚举表），8 套键集合逐一对称；测试钉住三件事：8 套键对称且值类型一致、所有插值键在每种语言都能产出文本（且不丢型号 / IP / 关节名）、西文语言里不得残留中文。客户端 bundle 因多带 6 套词典从 727.2 KB 增大到 801.3 KB。

## [0.3.11] - 2026-10-21

### 修复

- **机械臂运动期间面板不再报「数据已停止更新 / 通道停滞」**（用户反馈：长时间运行仍会出现，但比修复前少很多）。根因是帧路径在新鲜推送已到位时**仍会向单线程 worker 提交读**，共三处：① 型号缓存过期后**每一帧**都重读 `get_robot_model`，每次都排队满 2.5 s 才超时，而失败**不写负缓存** ⇒ 下一帧继续重试，一次性 2.5 s 卡顿就此变成持续卡顿；② 每 2 s 一次的详情节拍（`status` + `get_target_values`）在运动期各占一个 `twin-read` 槽位 2.5 s，把位姿读挤到排队；③ `io` / `registers` 两路读根本没有上限。修复：仿真推送行直接带 `model`（worker 侧零成本，`ur_sim` 本来就知道型号），运动期间帧路径的 worker 往返降到 **0 次**；型号读限时 250 ms，失败时退回上一次已知型号（型号是静态事实），并退避 5 s；详情与 I/O 改成「**有缓存就直接给缓存、刷新丢到后台**」，一次也不让位姿帧等它们（后台刷新按 2 s 最小间隔节流，失败只记退避、绝不冒泡成 `frame-error`）；`registers` 读同样按详情预算限时；单次读超时不再把整帧降级成 `stale` 回放。验收（真 worker + 真仿真 `run_sequence` 连续运动 15 s）：SSE **176 帧 / 零 `stale` / 零 `frame-error` / 最大帧间隔 110 ms**，帧内 worker 往返 **0 次**，延迟 p50 2 ms；推送 20 Hz、龄期最大 51 ms、零缺失。

## [0.3.10] - 2026-10-21

### 变更

- **版本线维护**（用户要求）：无功能性变更 —— 仓库内容与 `v0.3.9` 完全一致。本版只推进版本号：`package.json`，以及 `package-lock.json` 的两处根条目（包本身早已从 0.3.1 走到 0.3.9，锁文件根条目却一直停在 `0.3.1`）。这样后续修复可以直接作为 `0.3.11` 发布、不必重编号，锁文件根条目也终于与清单一致。工具、路由、面板行为与提示文案均无改动。

## [0.3.9] - 2026-10-20

### 变更

- **回零位形按现场要求重定义**（用户要求）：面板 `回零` 按钮现在把六关节送到 **机座 0°、肩部 -90°、肘部 0°、手腕1 -90°、手腕2 0°、手腕3 0°**，原来手腕2 是 -180°。关节角只在**一处**落地 —— `lib/index.js` 里 `home` 分支旁边的冻结常量 `HOME_JOINTS`（弧度），面板仍然只发 `{mode:"home"}`，仿真与真机两条路径解析出同一个位形；按钮 title（`controlsHomeTitle`，中英各一条）在同一次改动里同步更新，提示文字不会再写着一个手实际不去的位姿。

## [0.3.8] - 2026-10-20

### 变更

- **控制轨的「数据通道停滞」提示也搬出控制轨**（用户反馈）。0.3.6 只挪走了红色报错栏，`数据通道停滞：控件已暂停，恢复后自动解禁` 仍显示在右轨顶部。提示节点（`data-ursim-ctl-note`）现在与报错节点挂在 HUD 同一个槽位里，位置是 3D 视图下方 `机器人 UR12e · 127.0.0.1` 的右侧；挂载点由 `mountRightRail` 新增的可选参数 `noteHost` 决定（不给时仍挂回轨内，单独使用控制轨不受影响）。两个节点都保留 `:empty { display: none }`，通道正常时身份行不多显示任何东西；槽位只收缩不撑破那一行，过长文本以省略号收尾。
## [0.3.7] - 2026-10-20

### 变更

- **面板默认值按现场习惯调整**（用户要求）：`坐标系` 分段控件默认选 **基座系**（原来工具系），位置点动步长默认 **1 mm**（原来 5 mm），3D 视图底部那颗 `基座系` 图层按钮默认**选中**（原来关闭）。按钮的 `aria-pressed` 与场景对象的可见性现在同源于模块级 `LAYER_DEFAULTS`，因此不会再出现"按钮显示关闭、画面里却画着"的表里不一；`幽灵臂` 维持原本默认开，`可达范围` / `受力` 仍默认关。点动按钮的 title 随新默认值重算，例如 `沿基座系 X 轴正方向移动 1 mm`。
## [0.3.6] - 2026-10-20

### 变更

- **控制轨的报错栏搬出控制轨，挪到 HUD 身份行右侧**（用户要求）。面板命令被拒或失败时的红字不再出现在右轨顶部，改为显示在 3D 视图下方那行 `机器人 UR12e · 127.0.0.1` 的右侧，与面板自身的系统报错行**各占一个槽位、同一行共存**（插件级故障与控制轨命令失败可以同时读到）。挂载点由 `mountRightRail` 新增的可选参数 `errorHost` 决定（不给时错误节点仍挂回轨内，既有调用与测试不受影响）；HUD 里的槽位只收缩不撑破那一行，过长的文本以省略号收尾。

## [0.3.5] - 2026-10-20

### 变更

- **控制轨按示教器参考图重新对齐**（用户看到运行截图后反馈）。四处调整，均不删减功能：`步长 mm` / `步长 °` 标签移到按钮列的**左侧**（固定 40 px 标签列，文字因此像参考图那样折成两行）；`Z+` / `Z−` 与 `RZ+` / `RZ−` 高度加到 44 px，看起来是宽按钮而不是盘格；关节行由 52 / 30 / 1fr / 30 / 60、间距 8 px 改为 **44 / 30 / 1fr / 30 / 52、间距 6 px**，滑块多出约 24 px，同时 ± 按钮保持 30 × 30 命中区；右列由 104 收到 **96 px**、位姿轴标签由 26 收到 **22 px**，六个位姿输入框各宽约 8 px。轨宽仍是 500 px。

## [0.3.4] - 2026-10-20

### 变更

- **单条控制轨由 600 px 收窄到 500 px**（用户再次反馈后）。这次是整轨重算，不只是改外宽：装「坐标系 / 步长」的右列由 172 收到 **104 px**，点动盘因此仍能两盘并排，按钮 60 → **54 px**（500 − 1 边框 − 20 内边距 − 104 右列 − 10 列间距 = 365 px 可用；2 × (3 × 54 + 2 × 6) + 10 = 358 px）。关节行改为 52 / 30 / 1fr / 30 / 60、间距 8 px，± 步进键 30 px。
- **`步长 mm` 与 `步长 °` 改为上下堆叠**，不再左右并排（`.ursim-twin-ctl-steps` 改为纵向 flex，两块各自保留竖排步长按钮）。其余不动：版式顺序、收起态 24 px、点动与长按行为都保持原样。

## [0.3.3] - 2026-10-20

### 变更

- **单条控制轨由 700 px 收窄到 600 px**（用户看到实物后的反馈）。点动盘随之重算：按钮 64 → **60 px**，一块盘 = 3 × 60 + 2 × 6 = 192 px，两盘并排 2 × 192 + 10 = 394 px，仍能装进 397 px 的左列（600 − 1 边框 − 20 内边距 − 172 右列 − 10 列间距）。其余不动：版式顺序、172 px 的「坐标系 / 步长」右列、关节行 56 / 32 / 1fr / 32 / 64、收起态 24 px 都保持原样。
## [0.3.2] - 2026-10-20

一次覆盖宿主、worker、面板、文档与门禁的全量审查，修复 33 项缺陷。其中 4 项用户能直接感知：松手后速度流可能还在续发、打开面板可能杀掉 worker、仿真状态会跨线程撕裂、README 承诺的测试语义与实现不符。在修复之外，面板由两条控制轨合并为一条 700 px 控制轨，版式对齐示教器。

### 修复

- **松手后机械臂可能继续动。** 速度流原先只由按钮级的 `pointerup`/`pointerleave`/`pointercancel` 停止；在窗口外松手（切窗口、拖出可视区、切标签页）会留下每 100 ms 续发 25 mm/s 的定时器。现在窗口级 `pointerup`、`blur`、`visibilitychange` 一定结束长按。
- **打开面板可能杀掉 Python worker。** 只读遥测与 I/O 写沿用默认 `killOnTimeout: true`，一次面板轮询排在长指令后面就会把子进程杀掉：仿真内存态全丢，真机模式下更会切断唯一能发 `stopj` 的通道。面板路径改用短预算 + `killOnTimeout: false`。
- **仿真状态会跨线程撕裂。** 推送线程（每 50 ms 的 `snapshot` → `advance`）与命令线程对同一批字段做无锁读-改-写：某一帧可能跳到段末再弹回，重叠积分会翻倍速度。`VirtualRobot` 现在用 `RLock` 串行化 advance/plan/twist/stop/status/snapshot。
- **`POST /twin/sim` 空 body 会静默关掉仿真。** `enabled` 取的是 `body.enabled === true`，于是 `POST {}` 或 `null` 落进停止分支还回 `200`。非对象 body 或非布尔 `enabled` 一律 `400`，路由错误也返回真实状态码而不是一律 `200`。
- **`ursim_disconnect` 不判目标就清仿真登记**：`real` 模式下断真机也会把仿真标记为停用并落盘，随后点动 403、I/O 409。现在只在目标确实是仿真时重置。
- **`set_digital_out` 把 `"false"` 读成 `true`** —— `bool("false")` 是 `True`。布尔参数改为严格解析（只认 `true`/`false`/`1`/`0`），缺参回 `BADARG` 而不是崩溃。
- **顺时针 `movec` 丢失起始姿态**：负向扫掠时带符号比例被钳到 0，起始圆弧段被跳过。改为按符号归一化。
- **`ursim_jog_rotate` 的 `delta_rad` 没有上界**：仿真里 `1e4` 会拆成 25 000 段 `move_cartesian` 加 settle 且无超时，worker 永久卡死。增量上界改为 π。
- **旋转插值跨 ±π 走长路**（逐分量折角）；改为合成相对旋转、对旋转向量做球面插值 —— 跨 ±π 的 `movel` 走短路径，且终点姿态精确。
- **序列化失败会静默杀死 worker。** `respond()` 把 `json.dumps(..., allow_nan=False)` 放在自己的 try 之外，stdin 又是 `errors="strict"`：回包里一个 NaN 或一个坏字节就让进程结束、调用方拿不到任何错误。现在回包降级为 `SERIALIZE` 错误对象，stdin 用 `errors="replace"`。
- **`ursim_stop` 之后 50 ms 内 `is_steady` 为假**：`stop()` 把时间轴重置成最小段长而不是 0。
- **`wait_steady` 的 300 s 允许值超过宿主 60 s 调用死线**，合法的长等待会先被宿主杀掉；`run_sequence`/`speedj`/`speedl` 的 `t` 有同样错配。宿主超时改为按请求秒数推算，并以配置上限封顶。
- **`ursim_list_programs` 对真机永远不可能成功**（`RejectPolicy` + 空 known_hosts 会拒绝所有主机），且失败路径不关连接。现在会加载系统 known_hosts、所有路径都关闭连接，并在主机密钥未知时打印确切的 `ssh-keyscan` 命令。
- **`_sim_settle` 超时后仿真里机械臂还在动**（回包说失败、轨迹继续走）。现在超时即按当前姿态冻结。
- 其它：协议 `null` 行不再在 readline 回调里抛异常；重启定时器被跟踪、dispose 后清理且 `_spawnOnce` 拒绝再启动；`spawn` 加 `windowsHide`；`shutdown` 的定时器 `unref` 并清理；`readJsonBody` 拒绝非对象 JSON；`sendJson` 跳过已关闭的 socket；`jog_rotate`/`set_speed_scaling` 补上缺失的门禁用例；`tool-matrix` 校验现在真的读它声称校验的 Markdown 生成物。
- **面板：** 忙时提交位姿/关节会被静默丢弃（输入先被清空）—— 现在给出可见拒绝并保留输入；错误行驻留超过一帧；HUD 行不再以 10 Hz 重写 `aria-live`；画布补 `:focus-visible` 轮廓；关节 ± 按钮从 26 px/2 px 放大到 32 px/12 px（原来一次误触就是真下发 1°）；位姿输入只接受普通十进制（`0x10`/`1e3` 曾被当成 16/1000 下发）；窄栏补容器查询；`refreshIo` 丢弃乱序回包；mode 角标不再每帧重写。
- **文档与打包：** README 路由表补上 `POST /nonead-ursim/twin/jog`（并修掉被 GFM 丢弃的 3 单元格畸形行）；不存在的版本引用（`0.6.0`/`5.0`/`^0.2.4`）改为事实表述；`run-tests.mjs` 有跳过项时退出码非 0（可用 `--allow-skip` 显式接受），与 README「跳过绝不算通过」一致；`check-package-metadata` 改为精确匹配 `files` 条目；发布包补 `LICENSE-AGPL-3.0.txt`、排除 `lib/client.js.map`（15.5 MB，原 16.2 MB）；`prepublishOnly` 覆盖完整检查与测试。

### 新增

- `docs/test-report-2026-10-20.md`：v0.3.1 回归记录 —— 四层验证、59/59 项、89/89 工具经宿主真实 DSL 注册、6 条面板路由、14 个模型资产，以及仿真端到端冒烟矩阵。2026-10-19 的报告已标记为 v0.2.4 历史存档。

### 变更

- **面板从两条控制轨合并成一条。** 左轨（点动盘、步长、参考系、回零）与右轨（位姿数值、六关节）合并为单条 **700 px** 控制轨，按用户给的示教器版式从上到下排：只读读数 → `TCP 位姿` 六格 + 右侧竖排 `坐标系` → 位置/方向两块方向盘 → 六行关节滑块。功能一项没减；舞台从 `180 | 3D | 350` 三栏改成 `3D | 700px` 两栏，收起状态仍记在 localStorage 里（旧数据里的 `left` 键被忽略，不会被当成"未设置"重置）。
- 点动与位姿/关节提交现在共用**同一把运动闸门**（`createMotionLock`）：原先两条轨各有一个 busy 标志，按住点动的同时输入位姿可以同时下发。点动按钮 64×64、盘间距 6 px，参考系与步长分段控件在右侧竖带里竖排，`data-ursim-jog-mode` 同时写在轨正文上，整块面板因此只有一个"步进 / 速度流"状态位。

## [0.3.1] - 2026-10-19

点动手感与面板版式的一版：按住点动键**连续平滑运动**（不再一步一步挪），左右轨按内容加宽，左轨去掉多余控件。

### 新增

- **按住点动 = 连续速度流。** 短按仍走一步（精确微调）；按住 250 ms 后切换成速度流（平移 25 mm/s、旋转 15°/s，每 100 ms 续一条），松手立即停。这是示教器的手感，而不是把步子排得更密 —— 后者每条 `movel` 各自起停，肉眼依旧顿挫。
- **仿真侧速度语义。** 虚拟机器人在 `advance()` 里按时间积分 twist（首帧 dt=0、单帧 clamp 0.1 s），角速度按基座系左乘 / 工具系右乘合成后逆解；新增的 `speedl` 与既有 `stopl` 都能驱动它。**看门狗**：400 ms 内没收到新的速度指令就自动归零 —— 浏览器崩溃或切后台时机械臂自己停，这是刻意选择的失败方向。
- **`/nonead-ursim/twin/jog` 新增两种 mode**：`velocity`（`twist` 六元 + `frame` + `ttlMs`，ttl 钳 100–2000 ms）与 `stop`。

### 变更

- 面板左右轨加宽：左轨 128 → **180 px**、右轨 176 → **350 px**；点动按钮放大到 52×52 并写清轴与方向（`X+`/`Y−`/`RX+` 这类），分区标题带单位，右轨位姿改成 3 列×2 行、关节行数值列固定宽。
- **左轨去掉「速度倍率」控件**（它当初为运行中调速而加，而实际手感更取决于速度流）。该能力仍在：用工具 `ursim_set_speed_scaling`。

### 修复

- **按住点动只走一步。** 根因是「忙」时把正在按住的按钮设成 `disabled`：被禁用的元素收不到 `pointerup`、浏览器随之发 `pointercancel`，长按定时器当场被清掉。改为只在不可用时真禁用，忙状态用 `aria-disabled` + CSS 表达，并加上指针捕获（`setPointerCapture` / `lostpointercapture`）。
- 左轨 `3×52 + 2×6 = 168` 比可用宽度 167 多 1 px，被 `overflow-x: hidden` 裁掉；盘内 `gap` 改为 **5**。
- `docs/tool-matrix` 里 `speedl` 仍标 `unsupported`，而仿真现已实现它；重新生成后为 `simulated`。

## [0.3.0] - 2026-10-19

仿真面板从「只能看」变成「能控」的一版：左轨点动、右轨位姿与关节，以及支撑它们的一条写路由与两条新工具。所有控制都**只对离线仿真生效**，真机控制仍只能走受审批门禁保护的工具调用。

### 新增

- **面板实时控制。** 左轨是 TCP 位置/方向点动（点一下走一步）、步长 1/5/10 mm 与 1/2/5°、回零、速度倍率 10%–100%；右轨是 TCP 位姿数值输入与六关节滑块。拖动滑块时只在**本地**跑正解预览（不产生流量），松手才下发 —— 否则一次拖动会变成几十条运动指令，仿真里看着顺滑、真机上就是几十次起停。
- **宿主写路由 `POST /nonead-ursim/twin/jog`**，承载六种 mode（`cartesian` 平移、`rotate` 绕轴增量旋转、`pose` 绝对位姿、`joint` 关节目标、`home` 回零、`speed` 速度倍率）。信任栅栏与既有写路由同一套；**仿真守卫由宿主自己判定**（`isOfflineSimTarget`），不看客户端传来的任何字段：非仿真目标一律 403 `SIM_ONLY`。守卫排在 body 解析**之前**是刻意的 —— 真机部署收到畸形 body 时若先回 400，面板会把「这里根本不许写」误读成「参数写错了，改改再试」。
- **`ursim_jog_rotate`**：绕 rx/ry/rz 轴增量旋转 TCP，`delta_rad` 非零有限，`frame` 取 `tool`（默认）/`base`。真机与仿真共用同一份几何，base 系用严格左乘合成 —— 逐次点动的旋转是累积的，用「角度相加」近似会在反复点动后漂出几度的姿态偏差。
- **`ursim_set_speed_scaling`**：速度倍率 0.01–1.0（面板层再夹到 10%–100%）。仿真**原地改**控制器状态、不重建实例，所以运行中调速不会把机械臂弹回初始位形；真机发 `set_speed_slider` 并回读**实测**值。真机静止时读回 0 属正常，不代表设置失败。

### 修复

- **`_matrix_to_rotvec` 的一般分支在 π 附近放大误差。** 旧式 `θ/(2 sinθ)` 在 θ→π 时分母趋零，姿态误差被放大到 1e-4 量级（点动角度越大越明显）；改为「反对称向量归一化 × θ」，同一组输入不再依赖分母的数值健康度。
- **仿真纯旋转的大增量会假失败。** 一次旋转超过 0.5 rad 时，逐点求逆解会撞上 `MAX_IK_STEP_RAD` 而被判 `SIM_UNREACHABLE` —— 明明可达的目标被连续性门拦下。现在纯旋转按 ≤0.4 rad 拆段，连续性门守的仍是「每一步都小」，而不是「整段必须小」。

### 变更

- 工具面 87 → **89**，op 88 → **90**，受审批门禁的 op 48 → **50**：两条新 op 都能让机械臂动（`jog_rotate` 还会改写后续所有运动的参考姿态），因此都进 `APPROVAL_OPS`。
- 面板「离线仿真」区的下拉改名**起始倍率**：它只在**建仿真时**生效并会重建实例，与左轨运行中的速度倍率不是同一件事 —— 同名会让用户以为拖它能给当前机器人调速。

## [0.2.5] - 2026-10-19

只改声明的补丁版：运行时行为与 0.2.4 相同，但包现在声明了它实际被安装使用的宿主版本族。

### 修复

- **peer 范围补上本机宿主实际使用的版本族。** 运行中的宿主（Nonead DSH Desktop 2.1.6）实装
  `@deepseek-ai/dsh` / `dsh-tools` `0.2.1-alpha.5`、`cordis` `4.0.5-alpha.2`、`schemastery` `3.18.5-alpha.2`，
  而原 `^0.2.0-rc.2` / `^4.0.2` / `^3.18.2` 一条都匹配不到 —— semver 规定预发布版本只能被三元组相同的
  区间放行。补齐后对已安装宿主的 `verify:host` 报 4 项 peer 全过、87/87 工具注册；功能项本来一直是绿的，
  只是声明面过期。
- 修正两处"承诺了插件做不到的事"的文案：无仿真语义的拒绝文案原让用户用 `ursim_connect` 指向 URSim 的 IP
  （而 sim 模式下该地址会被结构性拒绝），现改为指向 `motionMode=real` + `realRobotIps` 白名单；
  `ursim_sim_stop` 不再声称"仿真会回到真机"。两处都由 `test/sim-only.test.mjs` 的断言钉住。

### 文档

- 新增 [`docs/test-report-2026-10-19.md`](./docs/test-report-2026-10-19.md)：记录 0.2.4 的四层验证结果
  —— `npm run check` 全通过、`npm test` **59/59**（48 个测试文件 + 11 道门禁，0 失败 0 跳过）、
  `verify:host` **87/87** 工具经宿主真实 DSL 注册、`verify:models` 14/14 模型通过，以及 UR12e 离线仿真的
  端到端冒烟；同时写明复现命令与**真机未覆盖边界**（力控、安全状态位、程序加载/执行、URScript、传送带）。
- README / README.zh 的「健康检查 / 测试」一节补上最近一次完整回归的结论与上述报告入口，
  使「怎么验」与「验出了什么」在同一处可查。

## [0.2.4] - 2026-10-17

一次由全项目审核驱动的加固版：四个只读审查分别覆盖宿主半边、Python worker/仿真、浏览器面板、
工程与发布面。下面每条修复都配了一个在旧代码上会失败的测试。

### 修复

- **面板的寄存器行不再在约 100 ms 后消失。** `renderIo` 原用 `ioBody.textContent = …`（会移除全部子节点），
  而 `renderRegisters` 是追加一行 ⇒ 1 Hz 的 HUD 节拍把刚显示的寄存器抹掉。现在 `ioBody` 拆成两个固定
  子节点（数字位 / 寄存器），各自独立更新。
- **读类准入不再有竞态，且一帧的扇出不再超过闸门。** 原准入在 `await` 之前完成，同一 tick 的批量读能全部
  通过（8~16 个读即可占满全部槽位，把 `stopj`/`stopl`/`stop_program` 挤成 `WORKER_BUSY`）。现在准入同步
  占槽，一帧内的读串行发出（整帧只占 1 个读槽）；`readIo` 某一拍失败时回退到上一笔成功读数，不再整块
  变成错误行。
- **取消请求不再无差别杀掉 Python 子进程。** 慢审批与"尚未派发就取消"过去会拆掉空闲的 worker（真机上
  等于丢掉 RTDE 会话，而控制器仍在执行）。现在 `onAbort` 尊重 `killOnTimeout`，且只在 payload 已写入后
  才杀；超时文案明确写出"控制器侧动作可能仍在继续"。门禁类工具在宿主 deadline 上另有审批余量（下发预算
  不变）。
- **`ursim_connect` / `ursim_disconnect` 会登记它们隐式启动/停止的仿真生命周期** ⇒ 门禁的仿真目标豁免、
  面板 I/O 写路由、子进程重建后的自愈三条承诺重新与 worker 一致（两条路径也不再给出不同型号）。
- **运动失败如实上报。** 当到位确认失败（含"控制器从未开始执行脚本"）时，信封原为 `ok: true` + `data.ok: false`；
  现在为 `ok: false` 并带 `NOT_EXECUTED` / `NOT_CONNECTED` / `TIMEOUT`；成功路径逐字节未变。
- **逆解多起点兜底加了连续性门。** 兜底解可能距上一航点 5.3~6.7 rad，即仿真"已到达"却走了一条真机走不了的
  路径。现在兜底解必须在 `MAX_IK_STEP_RAD = 0.5` 内（有一次局部重解机会），否则整条以 `SIM_UNREACHABLE`
  失败。
- **worker 的 stdin 改为 UTF-8。** 中文 Windows 下 `sys.stdin` 是 GBK，非 ASCII 参数被静默损坏，回包时才
  抛 `UnicodeEncodeError`（**副作用已发生**）。现在 spawn 带 `PYTHONUTF8=1`，worker 侧也把 stdin 重配为 UTF-8。
- **`real` 模式下 `ursim_connect`/`ursim_disconnect` 可用**：保留回环地址仍表示仿真（结构性保证不变），
  白名单内其它地址现在会建立/释放真机会话，而不是报令人困惑的 `SIM_BADARG`。

### 变更

- 工具描述**按运行模式生成**：real 模式下 `ip` 标注为必填且需在白名单内（golden 更新 85 处，非描述字段零变化）。
- 两份 README 的受门禁 op 清单改由 `check-doc-tools.mjs` **与 `APPROVAL_OPS` 双向对账**，并补上原先遗漏的
  7 个 H-1 op。
- `engines.node` 改为 `>=22.15`（`verify:host` 的真实门槛）；CI 用 Node 22 + `npm ci`，不再用
  `continue-on-error` 掩盖 `verify:host`；`npm test` 跑 **11** 道门禁（新增 `tool-matrix` 与
  `check-doc-links`），两份 README 的数字更正为 48 个测试文件 / 17 Python / 31 Node。
- 新增 `package-lock.json`（提交进仓库的产物只有在 esbuild 版本被钉住时才逐字节可复现）。
- 第三方**许可全文**随包发布：MIT（URBasic、three.js）与 BSD-3-Clause（UR 图形文档）全文进
  `THIRD_PARTY_NOTICES.md`，另加 `LICENSE-AGPL-3.0.txt`。
- 安装示例不再含作者本机 GitLab 路径；绝对路径门禁能识 `X:/…`、`/home/…`、`/Users/…`，并把 vendored 里
  一条被注释掉的上游示例路径登记为有据的例外。

验证：`npm run check` exit 0；`npm test` 59/59（48 测试文件 + 11 门禁）；`verify:host` 87/87。
## [0.2.3] - 2026-10-15

### 变更

- **运动默认不再需要人工确认。** `requireApprovalForMotion` 默认值改为 `false`，门禁成为**显式开启**的能力
  （设成 `true` 即恢复）。门禁本身一字未改：开启时每一条受门禁的指令（`APPROVAL_OPS`）仍然会暂停等待确认，
  且未组合审批服务 / 无代理 / 应答不是 `allowed-once` 时依旧 **fail-closed**（拒绝且不下发）；**仿真目标**
  （`motionMode: 'sim'` + 保留回环地址）在任何情况下都豁免。
- 该默认值由**三处**共同声明、必须一致：Config schema 的 `z.boolean().default(false)`、代码兜底
  `config.requireApprovalForMotion ?? false`、随包发布的 `cordis.patch.yml`。`scripts/check-approval-gate.py`
  新增一条检查，任一处写成 `true` 即构建失败 —— 已用"临时把随包取值改成 true ⇒ exit 1 ⇒ 原样还原"验证过
  这条守卫真的会咬，产品默认不会悄悄漂移。
- README / README.zh / 面板对齐设计稿改述为"门禁可选开启"。0.1.0 段的 CHANGELOG 与带日期的审计存档属于
  历史记录，刻意未动。

验证：`npm run check` exit 0（87 工具 / 88 op）；`npm test` 57/57（0 失败 0 跳过）；
`scripts/check-host-compat.mjs` 报 87/87 个工具经宿主真实值 schema DSL 注册成功。
## [0.2.2] - 2026-10-15

### 新增

- **`ursim_run_sequence` —— 一次调用跑完整段多段轨迹。** 传入一个有序的段列表
  （`{"type":"joint","q":[…]}` / `{"type":"cartesian","pose":[…]}`）加一对 `v`/`a`（可选整段 `t`），
  它把这些段作为**一条连续轨迹**执行：离线仿真里每段转成关节航点后拼成一条折线、整条折线只排
  **一次**时间剖面（`ur_sim.VirtualRobot.run_sequence` → 恰好一次 `_plan`），所以**段与段之间不起停**
  —— 20 段是一次加速一次减速，而不是 20 次启停。直线段按 1 cm 细分并逐点求逆解（每个点以上一点为
  种子）；任何一个点无解都让**整条序列**失败，绝不悄悄跳过。
  真机路径把同样的段发成 URScript `movej`/`movel`（带 `a`/`v` 与可选交融半径 `r`）；整段 `t` 在真机
  路径上**不建模**，回包会明说（`t_ignored`）。
- `ursim_draw_circle` / `ursim_draw_square` / `ursim_draw_rectangle` / `ursim_draw_star` 新增可选
  `v` / `a` / `t`。此前它们的速度写死（`a=1.0, v=0.25`），想把一个图形拉长只能靠
  `ursim_sim_start(speed_scaling=…)` 把整个仿真调慢。默认值保持不变，既有调用行为与以前逐字节相同。
- `ursim_run_sequence` 纳入运动门禁（`APPROVAL_OPS` / `MUST_BE_GATED`）；待审批摘要会如实报出段数与
  段类型（关节/直线），不假装这条序列有单一目标位姿。

### 变更

- 工具表 86 → **87** 个。`docs/tool-schemas.golden.json`、`docs/tool-matrix.json`、`docs/tool-matrix.md`
  按源码重新生成；其余 81 个工具的 schema 逐字节未变。

验证：`npm run check` exit 0（87 工具 / 88 op；两份 README 的表与总数一致）；`npm test` 57/57
（0 失败 0 跳过）；`scripts/check-host-compat.mjs` 报 **87/87** 个工具经宿主真实值 schema DSL 注册成功。
## [0.2.1] - 2026-10-15

### 变更

- **数据停滞提示改为与身份行同一行。** 「数据已停止更新 …」过去独占一行，现在与「机器人 <型号> · <IP>」
  同一行、排在身份文字之后（身份行 `display: flex`，两者都不换行、超长各自省略）。两者语义没变 ——
  身份行回答"是哪一台"，提示回答"数据通道怎么样" —— 只是不再各占一行。
- 身份文字改为行内独立的 `<span data-ursim-twin-identity-text>` 子节点。这不是装饰：DOM 里给
  `textContent` 赋值会**移除该元素的全部子节点**，所以把身份文字直接写在行上，会把刚并进去的提示删掉
  （HUD 约 10 Hz 刷新，实机上等于看不到）。现在有一条面板测试按结构钉住"同一行"。

说明：版本按维护者要求直接 `0.1.17 → 0.2.1`，`0.2.0` 未单独发布。

验证：`npm run check` exit 0；`npm test` 57/57（0 失败 0 跳过）；重建产物可由 `src/client/**` 逐字节复现。
## [0.1.17] - 2026-10-15

### 修复

- **面板的 I/O 与寄存器永远读不出值。** `/state` 路由只把 `detail` 转给读取逻辑，把 `io` / `reg` /
  `from` / `count` 全丢了 —— 于是 `wantsIo` / `wantsRegisters` 恒为 false，返回的帧里根本没有
  `io` / `registers` 字段，面板那两块只能空着（或一直停在"读取中…"上）。0.1.16 修的是同一条路上的
  op **名字**，这是第二处**独立**缺陷：**一处要参数被转发，一处要名字写对。**
  URL→查询对象的翻译现在是一个**纯函数白名单** `twinStateQuery`，路由与单测共用它 —— 之前的单测都是
  **直接调用读取逻辑**、从不经过路由，这正是"面板什么都看不到、四道门却全绿"的原因。

验证：用真 worker、按路由的两种转发方式对照 —— 旧转发得到 `body.io = undefined` /
`body.registers = undefined`；新转发得到 `body.io = {digital_out[16], digital_in[16], analog_in[0,0],
simulated, note}` 与 `body.registers = {set:int, from:0, count:8, values:[0,…]}`。
`npm run check` exit 0；`npm test` 57/57。
## [0.1.16] - 2026-10-15

### 修复

- **面板的 I/O 一行永远读不出值。** `lib/twin-routes.js` 读数字输出用的 op 名是 `get_digital_out_bits`
  （照**工具**名 `ursim_get_digital_out_bits` 写的），而 worker 真正实现的是 `get_digital_output_bits`。
  一个未知 op 就足以拖垮整行：`readIo` 的四次读在 `Promise.all` 里，于是 `body.io` 退化成 `{error}`、
  面板显示"读不到"。寄存器那条宿主侧一直是好的 —— 它被同一行错误盖住了。面板测试也伪造了同一个错名，
  所以四道门全绿；现在 `check-worker-ops.py` 会把**宿主以字面量调用的每一个 op 名**（含绕过工具表的
  孪生路由）与 worker 的 `HANDLERS` 对账，这类笔误静态就能抓住。
- **动画一顿一顿，面板常驻「数据已停止更新 Ns · 正在重试」。** SSE 的 detail 慢节拍（每 2 s 一帧）在
  **帧路径**上 await 两次 worker 往返（`status` + `get_target_values`）。worker 是单线程 stdin 队列，
  机器人运动时这两次读会一直排队到 twin 读预算（2500 ms）耗尽 —— 每两秒就卡一帧，而且永不停止。
  现在详情是**有界等待**（`TWIN_DETAIL_BUDGET_MS`，400 ms）+ 上一笔缓存 + 同一台机器人去重：worker
  空闲时语义不变，读失败仍如实写 `detail.error`。
- **仿真帧不带连接代次。** 推送循环的 `conn` 取 `ROBOT_CONN_SEQ`，仿真没有这条记录 ⇒ 宿主读到
  `undefined` ⇒ 退回每 `TWIN_MODEL_TTL_MS`（10 s）重读一次型号 —— 又是一次会排在运动后面的读。
  仿真帧现在发 `round(sim.created_at, 3)`：同一次仿真内恒定，重启即变化。
- **自愈探针会杀掉正在执行运动指令的 worker。** `heal()` 的 `sim_status` 探针改为
  `killOnTimeout: false`：探针超时不等于进程死了。

### 变更（仅开发工具，不属于发布包）

- `scripts/check-client-bundle.mjs` 在比对哈希前归一化行尾：`core.autocrlf=true` 时逐字节比较会把
  CRLF 检出误判成"产物落后"（提交 blob 与重建产物其实逐字节相同），在 Windows 上产生过假红。
- `scripts/check-doc-links.mjs` 把 `python/sitecustomize.py` 记入有意缺失 —— 该文件是被**有意删除**的，
  引用它的审计报告原文为不改动证据而保留。

验证：`npm run check` exit 0；`npm test` 57/57（含 Python）；面板取数用真 worker 复跑（置位数字输出后
读回、`digital_in` / `analog_in` / 寄存器都有值）；宿主帧路径在运动期间实测（45 帧、平均 224 ms、0 帧
stale）。

## [0.1.15] - 2026-10-15

### 修复（仅开发工具，运行时无变化）

- **`npm run verify:host` 现在开箱可用。** 这条宿主 API 兼容性自审（peer 版本、用宿主**真实** DSL 编译
  全部工具 schema、路由形状、客户端装载契约）过去一跑就报"请显式传宿主 node_modules 路径"：它的候选
  路径写死了产品目录名（`C:\Program Files\DSH Desktop\…`），而本机安装目录是 `Nonead DSH Desktop`
  ⇒ 每个候选都落空，这道自审实际上从未执行过 —— 而**跑不起来的检查比查出问题更糟**，因为它挡的正是
  "工具静默消失"。现在它会扫常见安装根下任意含 DSH 的目录，**不带参数**即报 `result: 全部通过`
  （86/86 工具经宿主 DSL 注册）。
- 本版**对发布出去插件没有任何改动**：`scripts/` 不属于发布包（见 package.json 的 `files`）。升版本号只
  是为了让这处工具修复可追溯。

## [0.1.14] - 2026-10-15

### 修复

- **代码审核：两处"同一规则、两处实现"的漂移。** 两条都是靠**扫已知的失败类型**（重复常量、调用方
  自己重实现阈值、没有调用方的能力）找出来的，不是重读 diff：
  - **回环地址写了两遍。** `lib/index.js` 有自己的一份 `SIM_IP`，`lib/twin-io.js` 又写了一份（理由
    是"避免 import 环"）。只改一处会让面板的 I/O 写**静默打到另一个地址** —— 这类漂移最难发现，因为
    两边都"看起来对"。现在地址放在零依赖模块 `lib/sim-ip.js` 里（正因为零依赖才不会成环），两个文件
    都从它 import；并有测试把写路径钉在这个真源上。
  - **面板自己重实现了模块的阈值。** 奇异点提示行用硬编码的 `hint.limitDeg > 5` 判断"是否贴限位"，
    而真正的阈值是 `manipulability.js` 的 `LIMIT_MARGIN_DEG`。修法不是"让面板 import 常量"，而是
    **让模块直接给结论**（`limitNear`）—— 规则只存在一处；边界（5° 算、5.1° 不算）由测试钉住。

### 说明

- 0.1.13 加的 `io` 写动词**当前面板里没有调用方**（用到它的 I/O 页在 0.1.14 里、已按要求回退）。
  它被**有意保留** —— 它是 0.1.13 已发布并写进 CHANGELOG 的能力 —— 但在这里记一笔，免得后来者当
  死代码删掉。

## [0.1.13] - 2026-10-15

### 新增

- **面板能写 I/O 了（设计方案 P1 的宿主半边）。** 面板原先只能通过那条唯一写路由开关仿真，现在还能写
  **数字输出**（布尔）与**模拟输出**（工程单位下的有限数，可选 `full_scale` 10 V / 20 mA）—— 正好是
  参考 I/O 页真正会写的两样东西。三条刻意的限制：
  - **只在离线仿真运行时受理**（否则 `409 SIM_NOT_RUNNING`）。面板写通道**不面向真机**：真机 I/O 仍走
    工具，那里有审批门与声明面白名单 —— 面板上多一个按钮，不能变成绕过门禁的路。
  - **参数白名单 + 当不可信输入校验**（`lib/twin-io.js`）：只认 `digital_out` / `analog_out`，`n` 必须是
    0-15 的整数（标准端 0-7 加可配置端 8-15），值的类型随种类而定。把它抽成纯模块（而不是写在路由里）
    正是为了**可单测**：路由那一层因此薄到不需要自己的测试。
  - 写这层校验时抓到两个真实的宽容点，对任何写入型接口都值得记住：`Number('')` 与 `Number(null)` 都
    等于 **0**，于是"没传端口"会被悄悄解读成"写 0 号端口"。现在两者都被拒，并有测试钉住。

## [0.1.12] - 2026-10-15

### 修复

- **断连时收尾 C1/C4 状态（0.1.11 的回归）。** 0.1.11 加了奇异点行与超限连杆着色，但断连分支只清了旧的
  HUD 行 —— 于是有两条陈旧信息会残留：风险行还挂着上一次位姿的「⚠ 奇异点 · 腕 1.2°」，而被染红的那节
  连杆**继续红着** —— 重连到另一台机器人、甚至换了型号之后仍然红，可那个关节早已不是超限的那个。现在
  行（文本、等级、title）与着色都会一并清掉，并且同时重置「上次渲染」缓存 —— 没有这个重置，下一帧会因
  "结果没变"而完全跳过重新渲染与重新着色。

## [0.1.11] - 2026-10-15

### 新增

- **奇异点与可操作度提示（路线图 C1）。** 3D 画面能显示机械臂**在哪**，却看不出**它离"动不了"还有多
  近**：UR 的腕部奇异点（第 5 关节 ≈ 0，腕部三轴共线）在画面上和普通位姿一模一样，可到了那里逆解
  会发散、笛卡尔指令会突然要求关节高速旋转。现在 HUD 里多一行，给出三样东西，全部在客户端用**画面
  同一份正解**算出：**腕角**、**归一化可操作度** `|det J| / 臂展³`、以及**离最近关节限位的余量**
  （越过 near 阈值转琥珀、越过 at 阈值转红）。
  - 雅可比用的是**解析几何雅可比**（位置行 `z × (p_end − p)`、角速度行 `z`，直接读 `fkChain` 的
    连杆矩阵）—— 不做数值微分，也不额外求 FK。
  - 阈值是**标定出来的，不是拍脑袋**：`scripts/calibrate-manipulability.mjs` 在 14 个型号上各采样
    4000 个位姿并扫描腕角。标定过程中有两个值得记住的发现：**只用位置**雅可比**完全看不见** UR 的
    腕部奇异（`|q5|` 从 0.5° 到 90°，σ_min/臂展 只从 0.2766 变到 0.2413 —— 退化在角速度行里）；以及
    关节轴若取 `links[i-1]` 而不是 `links[i]`，会丢掉那个 90° 的固定变换，让 `det J` 恒为 0。最终
    阈值（`at = 0.001`、`near = 0.004`）落在"普通位姿分别有 3% 与 10% 会命中"的位置。
- **超限关节在 3D 里着色（路线图 C4）。** HUD 早就会说"J2 超限"，可画面上六根长得差不多的连杆看不出
  是**哪一节**。现在对应那节会被染红。材质在**第一次着色时克隆**（GLB 材质在多实例间共享，染红一个
  面板不能把另一个也染红），关节回到限位内时把原来的自发光值逐字段还原。

## [0.1.10] - 2026-10-14

### 新增

- **仿真态落盘：跨宿主重启存活（路线图 E2）。** 宿主一直记着"应该有一台什么仿真"，以便在 Python
  子进程被替换时重建它 —— 但那份记忆只在进程内，于是**重开 DSH 或重载插件**就把它弄丢了，自愈
  也无从谈起（表现是"刚才还开着，现在一切从头开始，而且没有任何说明"）。现在它写到磁盘：
  `<DSH_HOME>/plugin-data/dsh-nonead-ursim/sim-state.json`，原子写（临时文件 + rename），可用
  `simStateFile` 改路径、`persistSimState` 关闭（默认开）。
  - 落盘的是**意图**而不是"最后一帧画面"：`enabled: true` 加型号、起始姿态与速度倍率。关掉仿真时
    写的是 `enabled: false`，所以**用户明确关掉的仿真同样跨重启保持关闭** —— 这与进程内自愈原本
    就承诺的语义一致。而上次还开着的，加载时会再建一台（一次 `sim_start`，有日志）。
  - 落盘是加分项，绝不让插件挂掉：数据目录只读、文件不存在、JSON 损坏、格式版本不认识、或
    `enabled: true` 却没有型号 —— 全部降级成"没有记忆"（后两种各留一条告警）；写入全程 try/catch，
    失败只记日志。
  - `GET /nonead-ursim/twin/sim` 现在还返回 `remembered` 与 `restore_error`，恢复失败时面板会在仿真
    栏里说明原因，不再留下"这里为什么没有仿真？"无人回答。

## [0.1.9] - 2026-10-14

### 新增

- **面板里的 I/O 与寄存器读数。** 补上最后一处"有功能没入口"：仿真自 0.1.5 起就有 I/O 与寄存器的内存
  态、`ursim_get_digital_out_bits` 等也读得到，但面板里什么都看不到。现在展开新的 **「I/O 与寄存器」**
  折叠块即可读到 16 路数字输出、16 路数字输入、两路模拟输入（位串按 `00000000 00000001` 渲染，正好是
  标准端与可配置端两段），以及 int / double / bit 寄存器各 8 个值。
  - **按需读**：折叠着时一个请求都不发；展开时数字位一次请求、每片寄存器各一次，之后数字位以 1 Hz 刷新
    （只要它保持展开）。寄存器是**逐下标 getter**（int 全读 24 次、bit 全读 64 次），所以只在展开那一刻
    读一次，而不是跟着定时器跑。
  - 宿主侧不新增路由，而是在**已有的** `twin/state` 上加两个可选通道（`io=1` 与
    `reg=<集合>&from=&count=`，`count` 上限 16）：那条路由已经解决了 ip 解析、读信任围栏，以及"加分通道
    失败只写自己的 `{error}`、不带走位姿通道"这三件事。
  - 它**只走 RTDE 侧的读法**（`get_digital_out_bits` / `get_digital_input_bits` / `get_analog_in`）：
    `get_digital_in` 的 `which="tool"` 会发一段可能打断正在运行程序的 URScript，只读面板不能造成这种
    副作用。仿真下该块还会写明"输入没有信号源（恒 0）"，不让那些 0 冒充信号。

## [0.1.8] - 2026-10-14

### 新增

- **面板现在显示当前模式（P0，安全相关）。** 左上角那枚角标过去**只在仿真运行时**才出现，于是"没有
  角标"读起来就像"什么都不会动"—— 而 `motionMode: 'real'` 下指令确实会打到真机。现在是**三态指示**：
  驱动虚拟机器人时紫色 `仿真`；只要配置了真机模式就常显红色 **`真机模式 · <允许的 IP>`**（**断连时
  也显示**，且白名单为空时明确写出"全部拒绝"）；什么都不在驱动时是中性 `未连接`。
  `GET /nonead-ursim/twin/sim` 相应增加 `motion_mode` 与 `real_robots` 两个字段供客户端渲染。
- **遥测行：估算标注 + 两项从未画出来的读数（P1）。** `joint_currents` 与 `tcp_speed` 一直在 `detail`
  里传到客户端，却没人渲染；现在各有一行（TCP 速度取线速度模长）。并且只要宿主标了
  `telemetry_estimated`，这几行就带 **`（估算）`** 后缀 —— 界面不能把估算值画成与测量值同形，这正是
  工具回复里已经做到的诚实性。
- **仿真的能力边界在面板里可读（P2）。** 仿真控件下面多了一行可展开的说明，列出每个桶各有多少项
  （运动 / 读回 / I/O 与寄存器 / 遥测 / 不支持），完整清单在悬停提示里；数据本来就在 `twin/sim`
  响应里。

## [0.1.7] - 2026-10-14

### 变更

- **术语统一为「仿真面板」**（中英一致）：`twin panel` / `digital twin` → `simulation panel` /
  `simulation`，中文「孪生」→「仿真」，覆盖文档、工具描述与界面文案。**内部标识符有意不动** ——
  `lib/twin-*.js`、`/twin/*` 路由、`ursim-twin` DOM 命名空间是线路与 DOM 契约，改名收益为零、却要动
  客户端产物；`docs/audit-2026-10-13-four-experts.md` 也保持原文，改专家写下的记录等于篡改证据。
- **侧边栏卡片图标换成机械臂**：旧的画的是"一栋带旋钮的房子"，现在画底座横板 → 立柱 → 斜向上大臂
  → 腕部下垂的两指夹爪，两个关节点用圆圈标出；沿用原来的 26 px 槽位与强调色。

### 新增

- **`check-tool-params.py` 两侧都改成真解析（路线图 D2）。** schema 侧过去是从 `lib/tool-defs.js` 里
  **当文本**抠的（要求两个字段相邻两行的正则、手工数括号找参数块、以及一条"解析到 86 个工具了吗"
  的守卫来兜住"解析可能什么都没找到"这件事）。现在读 `docs/tool-schemas.golden.json`（注册面快照）
  —— 本版起它带上每个工具的 **`op`**，这正是让 schema 与 `HANDLERS` 对上的桥。Python 侧仍是 `ast`
  解析，且认得代码里实际存在的形态：转发给 helper（`_axis_move(p, …)`）、`_sim_require(p, "k", …)`、
  `_vec` 与 `_float_list` 的键位置差异、`str(p.get("k", "")).lower()` 的枚举分派链，以及
  "缺省即拒绝"与"存在才拒绝"两种守卫的区别。
- 断言从两类变成三类：**声明 ↔ 读取**（原有）、**必填 ↔ 是否真的强制**（标了 required 却静默取默认值、
  以及硬读却没标 required）、**类型 ↔ 取值方式**（`boolean`↔`bool`、`integer`↔`int`/`_bounded_int`、
  `number`↔`float`/`_bounded_float`、`array`↔向量 helper）。**范围有意不比对**：快照里的区间是散文
  （"端口号：std 0-7、config 8-15"），没有可比的结构。静态分析证不了的（必填的第二个方向、条件必填）
  一律作为 **note** 列出，而不是悄悄吸收。

### 修复

- **两个工具把 int 寄存器声明成了 `number`**（`ursim_send_script`、`ursim_draw_circle`），而句柄用
  `_bounded_int` 校验 —— schema 承诺了一个带小数的寄存器号，worker 会拒绝。由新的类型断言发现。
- **`ursim_set_tool_output_mode.mode` 不再默认成 `1`（power）。** schema 把 `mode` 标为必填，句柄却
  静默默认到"把工具数字输出针复用为附加电源"的那一档 —— 这是本插件里唯一可能损坏法兰上所接器件的
  设置。缺 `mode` 现在明确报 `BADARG`。

## [0.1.6] - 2026-10-14

### 新增

- **仿真的遥测（路线图 B1）。** 五个此前一律回报 `SIM_UNSUPPORTED` 的 op 现在返回**估算值**：
  `get_runtime_telemetry`（关节电流/电压/速度、TCP 速度与受力、工具加速度计、动量、整机电压/电流、
  关节温度），以及单值读口 `get_robot_current`、`get_robot_voltage`、`get_joint_temperatures`、
  `get_tcp_force`。
  - 估算方法＝**有限差分 + 量级模型**：关节速度/加速度来自相邻两次采样，力矩/电流/电压由它们推出，
    温度以约 60 s 的时间常数向「环境 + 负载温升」收敛，TCP 受力取名义负载的惯性力加重力反力。
  - **每一条返回值都带 `estimated: true` 与 `note`。** 这里没有控制器也没有动力学，遥测读数只可能是
    估算 —— 把它当测量值呈现，才是这个功能唯一真正危险的做法。
  - 同一组六个字段（`robot_voltage`、`robot_current`、`joint_temperatures`、`joint_currents`、
    `tcp_force`、`tcp_speed`）现在也进了 `ursim_get_status`，并带 `telemetry_estimated: true`。这一条
    是必要的：**仿真面板的 detail 通道读的是 `status`，不是 `get_runtime_telemetry`**（见
    `lib/twin-routes.js` 的 `body.detail`）—— 不加这一步，那一行在仿真里仍然是空的。
- 新增测试 `test/sim-telemetry.test.mjs`：运动在后台线程里跑，主线程采样遥测并断言速度、电流、TCP
  速度都非零（这就是"面板遥测行有值"这条用户可见结论），同时断言诚实性标记与 `status` 里的字段。

### 变更

- `ursim_sim_status` 的能力清单把遥测从 `not_simulated` 移到新的 `telemetry` 键，并在 note 里写明这些
  值是估算。
- 两份 README 不再把 RTDE 遥测列为"仿真做不到"的事。

## [0.1.5] - 2026-10-14

### 新增

- **仿真的 I/O 与寄存器（路线图 B3）。** 九个此前一律回报 `SIM_UNSUPPORTED` 的 op 现在有了仿真语义，
  于是"置位 → 读回 → 断言"这类教学/演示脚本终于写得出来：`set_digital_out` / `get_digital_out_bits`
  （std 0-7、config 8-15 沿用 UR 的全局编号、tool 0-1）、`get_digital_in` / `get_digital_input_bits`、
  `set_analog_out` / `get_analog_in`，以及 `get_int_register` / `get_double_register` / `get_bit_register`。
  - 状态在**内存**里、挂在虚拟机器人**实例**上：`sim_stop` + `sim_start`（或子进程被替换后宿主的自愈
    重建）都会回到初始态 —— 与「控制器重启」同义，且不需要任何额外清理代码。
  - **输入没有生产者**（没有任何工具能设置输入）、**寄存器没有写入口**（本插件只提供读寄存器的工具），
    因此两者恒为初值 —— 且每一条这样的返回值都用 `note` 写明原因，而不是悄悄回一个 0。
  - 参数校验不放松：端口越界照样被拒；而**必填参数缺失**现在明确报 `BADARG`（真机句柄那里抛的是
    `KeyError`，表现出来是一句看不出原因的失败）。

### 变更

- `ursim_sim_status` 的能力清单把 I/O 与寄存器从 `not_simulated` 移到新的 `io` 键，并在 note 里写明
  内存态语义。
- **两份 README 的能力描述重新与代码一致**：顶部横幅与「它不能做什么」清单不再声称 I/O 与寄存器不受
  支持；URSim 那一段改为说明"要怎么才能驱动它"（开启真机通道），而不是"本版做不到"。

## [0.1.4] - 2026-10-14

### 新增

- **真机通道回来了 —— 默认关闭，且必须配白名单（路线图 A）。** 两个新配置键：`motionMode`
  （`'sim'` | `'real'`）与 `realRobotIps`（逗号分隔的白名单）。默认的 `sim` 模式下行为**毫无变化**：
  worker 仍然在派发前拒绝除保留回环地址以外的任何地址。`real` 模式下，白名单外的目标在**宿主侧**
  就被拒绝、根本到不了 worker；白名单留空等于拒绝一切（fail-closed）；开启 `real` 却没写白名单时会
  明确 warning。
  - **`real` 模式下不存在任何审批豁免**：每一条受门禁的指令都要人确认，包括指向仿真的那些。这一条
    结构性关掉了审计的 H-2 —— 从前「豁免」是宿主侧、模型自己能用 `ursim_sim_start` 置位的状态；现在
    它来自人写下的配置值。
  - 保留回环地址在**两种模式**下都表示那台虚拟机器人，绝不交给真机实现 —— 否则「把真控制器端口转发
    到环回」这条审计点名的路径就被重新打开了。
  - 它依赖的前置修复（H-3 读类分闸、M-1 审批载荷绑定）已在 0.1.3 发布。
- **CI**（`.github/workflows/ci.yml`）：Ubuntu **与** Windows 双平台跑全量测试，并显式重建客户端产物
  后用 `git diff --exit-code` 校验。`verify:host` 只报告不阻断 —— 它比对的是**已安装宿主**的版本，
  而宿主包不由本仓库发布。
- **`scripts/check-doc-links.mjs`**（已接进 `check:docs`）：本仓库 Markdown 里的每一条相对链接都必须
  能解析。这一条断言就能自动拦住审计里的 D2 与 D8 那类死链；三条刻意缺失的目标已连同理由登记。

## [0.1.3] - 2026-10-13

以下全部来自对 0.1.2 代码库的四位专家审计（原文收录在
[`docs/audit-2026-10-13-four-experts.md`](./docs/audit-2026-10-13-four-experts.md)）以及审计给出的后续建议。
**纯仿真的契约没有任何变化**：`ip` 仍然只意味着那个保留回环地址，也仍然没有真机通道。

### 修复

- **仿真的读请求可能把停止指令饿死（H-3）。** 仿真读与命令共用一个单线程 worker，在飞上限 8，准入规则是
  「总数 ≥ 上限即 BUSY」。每一路 SSE 订阅都有自己的帧泵，于是 **8 路订阅就能把 8 个槽位全部占满** ——
  `stopj` / `stopl` / `end_force_mode` 随后**在宿主侧就被拒**，根本到不了 worker：而这恰恰是机器人正在运动、
  最需要它停下来的时刻。现在读类走自己的闸门（`class: 'twin-read'`，上限 3），为命令类**保留至少 5 个槽位**；
  `/twin/stream` 另外限制最多 4 路并发订阅，超额明确回 `503`，而不是让所有订阅互相饿死。
- **`send_script` 让人类批准一份自己看不到的脚本（M-1）。** 审批提示把载荷截断在 240 字符，第 241 个字符
  之后的一切都是"没看就签"。现在给出行数 / 字节数 / 开头三行，并在审批理由里带上**载荷指纹**（sha256 前 16 位），
  审批通过后重新计算比对：若载荷在人类决策期间被改动，指令一律取消、绝不下发。绑定刻意做在**整个载荷**上而不是
  脚本文本上 —— `sanitizeArgs()` 是浅拷贝，嵌套数组（`force_mode` 的 `task_frame`、`selection_vector`、
  `wrench`）与调用方共享引用，在审批窗口里**确实可以被改掉**。
- **`list_programs` 内置了硬编码 SSH 凭据。** 默认口令 `root/easybot` 已移除（口令必须显式提供，缺失即明确报错），
  `paramiko.AutoAddPolicy()` 改为 `RejectPolicy()` —— 旧策略**无差别接受任何主机密钥**，等于让这条要在控制器上
  执行命令的通道对中间人透明。
- **模型加载器可能把同一个网格拉两次。** 同一 await 窗口里的两次调用会各自 `GLTFLoader.loadAsync` 并各自装配
  一组，只有后写的那份进缓存，先做的那份则在从未被释放的情况下被丢弃。现在有 in-flight 表（第二个调用方等同一份
  promise），引用计数统一由调用方持有，缓存也有上限（`MAX_CACHED_MODELS`），且只逐出没有活引用的条目。
- **`disposeObject3D` 会释放材质的每一个属性。** 任何带 `dispose` 的字段都会被释放，包括 `envMap` —— 它一旦被
  设置就指向**场景共享**的 PMREM 环境贴图：释放它会让**全场 PBR 材质同时变黑**，而换型号正是走这条路径。现在改为
  一份"模型自有贴图槽位"白名单，`envMap` 有意排除在外。
- **`/twin/asset` 每个请求都要读一遍并重算整个 GLB 的 SHA-1** —— 连 `304` 路径也不例外，而浏览器每次打开面板都会
  重验一次。现在用 `size + mtimeMs` 作失效判据（网格会被就地重生成，只按名字缓存不够），命中即从内存返回。
- **静止帧每秒重算了 60 次姿态。** 只有新采样（10 Hz）与紧随其后的那一小段插值窗口携带信息；其余帧的结果与上一帧
  **逐位相同**（`interpolateAt` 在窗口外会钳到当前采样）。这些帧现在直接复用上一次的 FK 结果，不再重跑插值、
  正运动学、矩阵写入与轨迹重绘。窗口**刚结束**的那一帧仍照常计算，所以画面上的姿态会**精确收敛**到控制器最近报出的
  那一笔。
- **门禁可能死在遗留的临时文件上。** `check-new-ops.py` 用裸 `os.remove` 清理草稿日志，于是被上一轮进程占用的
  残留文件（Windows `WinError 32`）会让整条门禁崩掉。现在清理失败可以容忍 —— 草稿文件不该有能力让门禁失败。

### 变更

- **工具声明表搬到 `lib/tool-defs.js`**（`lib/index.js` 从 1977 行降到 957 行）：963 行声明表与 6 个参数 DSL
  助手移出，`index.js` 只负责注册与运行时策略。声明面变成工厂 `buildTools(config)`，因为每个工具的 `timeoutMs`
  取自配置，而数组以前是靠外层闭包读到它的。旧的读取位置有 10 处（4 个门禁、2 个脚本、4 个测试）已同步更新；
  这次搬运的"无行为变化"由下面两个黄金文件证明 —— 它们在搬运前后**逐字节不变**。
- **每个 op 现在都必须声明自己的分类。** `docs/tool-matrix.json` 逐条写明：该 op 是否受人工审批门禁、
  仿真会怎么处理它（`simulated` / `passthrough` / `unsupported`）；`docs/tool-matrix.md` 是可读矩阵。
  `scripts/tool-matrix.mjs`（已接进 `check:docs`）会在出现未声明的 op、声明与 `APPROVAL_OPS` 或 worker 的
  `SIM_OPS` / `SIM_PASSTHROUGH_OPS` 不一致、或残留陈旧条目时失败。此前这两个决定都是**沉默的默认值** ——
  H-1（七个带物理副作用的 op 落在审批门禁之外）正是这样长期没被发现的。
- 文档：两份 README 不再声称"除 `connect` 外所有工具都接受 `ip` 且需要先连接"（只有 `ursim_ping` 不接受 `ip`；
  仿真目标也不需要先 `connect`）；两份 CHANGELOG 的首段不再指向已被删除的归档文件。

### 新增

- **`docs/tool-schemas.golden.json` + 黄金快照测试。** 既有门禁只比对参数**名字**与 Python 实读是否一致、
  以及工具是否出现在 README 表格里 —— **都不覆盖类型、默认值、`required` 与描述文案**，所以搬 1300 行声明时
  把 `type: 'number'` 变成 `'string'` 不会有任何门禁报错。快照记录每个工具的名称、描述、超时与参数 schema
  （规范化后），失败时给出**字段级 diff**。已用变异证明：该类型改动让 `check-tool-params.py` 保持绿色，
  而快照指名全部 6 个受影响工具。
- 有意的契约变更用 `URSIM_WRITE_GOLDEN=1 node --test test/tool-schema-dsl.test.mjs` 重新生成快照。

## [0.1.2] - 2026-10-13

对 0.1.1 代码库做了四位专家的全面审计（安全、架构、实现质量、文档；原文收录在
[`docs/audit-2026-10-13-four-experts.md`](./docs/audit-2026-10-13-four-experts.md)），找出九处值得
立刻修的缺陷。本版就是这第一批。**纯仿真的契约没有任何变化。**

### 修复

- **worker 每次调用都往 `stdin` 挂一个 `error` 监听器且从不摘除。** 第 11 次调用即触发 Node 的
  `MaxListenersExceededWarning`，而且每次调用都往流上永久留一个闭包。现在**每个子进程只挂一次**；
  管道断了会失败该孩子在飞的**全部**请求，而不是只有最后写入的那一个。回归：连续 20 次调用后
  监听器数恒为 1。
- **被 kill 的 worker 丢失了 stderr。** `_killFor()` 在 `_failAll()` 已经清掉 per-child stderr 尾部
  **之后**才拼错误消息，于是最需要原因的那条（"进程已被终止"）通常没有原因。现在先取尾部。
- **`respawnCount` 在 spawn 成功前自增**，一次失败重启就会让宿主以为"子进程被换过"：它会重建仿真，
  并让每个挂着的面板重新下载并重建 1.5–3.5 MB 的 GLB。计数器现在记在 `spawn` 事件上。
- **带首尾空白的 IP 被当成真机。** 宿主侧的仿真判定是对保留回环地址的严格相等，而 Python 侧会
  trim，于是 `" 127.0.0.1"` 会弹人工审批 —— 在 `approval=never` 的会话里表现为"命令被拒"，
  极易被误诊成 worker 故障。工具参数现在在进审批门之前归一化。
- **七个带物理副作用的 op 此前无需审批即可下发**：`set_tcp`（改写此后**每一次运动**的参考系）、
  `set_tool_output_mode` / `set_tool_voltage` / `tool_communication`（工具法兰针脚语义；打开 TCI 会
  禁用工具端模拟输入）、`set_digital_out` / `set_analog_out`（会致动夹爪、传送带、焊机）与
  `set_conveyor_tick`。仿真目标本就不走这道门，所以该改动只作用于**真机部署** —— 那正是需要它生效
  的地方。`check-approval-gate.py` 与审批门测试现在断言这些家族成组移动。
- **仿真的"关节超限"提示从未生效。** `writeHud()` 传的是 `fkResult?.jointLimits`，而 `fkChain()`
  从来没有这个字段，于是 `overLimitJoints()` 拿到 `undefined` 直接返回：功能 100% 死掉，测试却是绿的。
  限位现在取自运动学表，并有一条把它推过 J2 上限的回归测试。
- **面板收起时停仿真的写请求会被浏览器 abort。** 那条请求恰恰是在页面卸载过程中发出的，现在带上
  `keepalive: true`；否则面板关掉之后虚拟机器人还在宿主里继续跑。

### 变更

- `scripts/check-tool-params.py` 现在解析到少于 86 个工具就失败 —— 以前正则失效会打印 `0 / 0` 然后通过。
- `test/sim-only.test.mjs` 把 `SIM_PASSTHROUGH_OPS` 断言为**闭集**（此前只断言"包含"）：这个 frozenset
  是"哪些 op 能落到真机实现"的唯一开关。

## [0.1.1] - 2026-10-13

### 修复

- **姿态数据一断，仿真不再画出一台"没摆姿态"的机械臂。** 装配完成但还没写入姿态的模型，7 个连杆网格
  会各自留在自己的连杆坐标系里叠在基座原点 —— 两根长管并排躺着、法兰盘落在基座旁边；而面板过去
  恰好会在姿态通道短暂断流时把它显示出来（仿真被重建、worker 被重挂载时，仿真状态路由会返回
  `q: []`，于是 `if (kin && joints)` 整块跳过姿态写入，新装入的模型就永久停在装配态）。
  现在 `loadModel()` 会在换型号时**立刻**用**最近一次已知关节角**给新模型摆姿态；而一次姿态都还没
  收到过的模型会**先藏起来**，直到第一帧姿态到达 —— 装配态从此不会出现在画面上。姿态写入、TCP 坐标
  gizmo 与受力箭头现在共用一个入口（`applyPoseToScene`），"这个模型已经有姿态"因此成为面板可以依赖
  的状态。`test/twin-panel.test.mjs` 新增两条回归测试分别兜住这两半（换型号那一帧没有 `q`；首次加载
  时尚无任何 `q`）。

## [0.1.0] - 2026-10-12

**`dsh-nonead-ursim`** 作为独立插件的首个版本。

### 新增

- **86 个原生 DSH 工具（`ursim_*`）**，覆盖 Universal Robots 协作机械臂，经 `@deepseek-ai/dsh-tools`
  注册：连接（`ursim_connect` / `ursim_disconnect`）、状态 / 位姿 / 目标值 / 设备信息、程序、寄存器、
  健康检查、数字与模拟 I/O、工具配置（TCP、负载、重力、力/力矩归零、工具电压与通信）、
  控制模式 / 上下电 / 安全（freedrive、示教模式、释放刹车、解除保护性停止、关机）、**力控**、
  **速度控制**（`speedj`/`speedl` 及配套停止与 `wait_steady`）、**RTDE 实时遥测**（关节电流/电压/角速度、
  TCP 速度与受力、温度、母线电压电流、速度倍率、工具遥测）、传送带 tick 与传送带跟踪、
  运动（`movej`/`movel`/`movep`/`movec`/`servoj`/OptiMove/基座轴与工具轴移动）、
  运动规划（`motion_version`、`get_freedrive_status`）、绘图，以及原始脚本下发 / 错误复位。
- **fail-closed 的运动审批门禁**：所有会驱动机器人运动、执行程序、让机械臂脱离程序控制或
  失去刚性支撑的指令，都会在真正下发到机器人前**暂停等待人工确认**。默认值写在**代码**里
  （`config.requireApprovalForMotion ?? true`），因此跳过 schema 解析的调用方也关不掉它。
  `test/approval-gate.test.mjs` 驱动真实工具注册表逐条验证，包括"多传一个 `op` 参数无法把调用改派"。
- **常驻 Python worker**（`python/ur_worker.py`，vendored `URBasic`），走行分隔 JSON 的 stdio 协议：
  每个 IP 只 `connect` 一次即可持续发指令，RTDE / Dashboard / RealTime 链路跨调用保活。
- **只读 3D 数字仿真**（three.js），入口是**右栏「开始」面板**中的一张卡片：关节位姿、TCP 坐标系
  与近期轨迹、工程图层开关，以及仪表盘侧数值读数。它**严格只读**，绝不向机器人下发指令。
  遥测由 worker 以 20 Hz **主动推送**，仿真优先读该缓存，因此机器人运动时画面不会卡住；
  仿真读取使用**专用预算且 `killOnTimeout:false`**，可视化读取永远不会掐掉机器人会话。
- **运动学级离线仿真**，落在保留的回环地址 `127.0.0.1`：`ursim_sim_start` / `ursim_sim_stop` /
  `ursim_sim_status` 驱动一台虚拟机器人，其正解与客户端的 `fk.js` **逐元素一致**；逆解为带多种初值的
  阻尼最小二乘，解不出就报"不可达"，绝不返回近似位姿。没有仿真语义的指令一律回报
  `SIM_UNSUPPORTED`，而不是给一个看起来合理的结果。
- **5 条 host 路由**（均限制为回环调用方），前缀 `/nonead-ursim/twin/…`：`stream`（SSE，客户端默认）、
  `state`、`asset`、`models`、`sim` —— 其中 `sim` 是本插件**唯一**的写路由，其副作用被限制为回环地址上的
  一台运动学虚拟机器人。
- **发布门禁**：`npm run check`（static / ops / docs / manifest）与 `npm test`，含 `test/test-manifest.json`
  登记的 Python 依赖用例对账。
- **仿真面板跟随桌面端的配色主题**（浅色 / 深色 / 跟随系统）：面板 CSS 改为建立在宿主的 `--dsw-alias-*`
  设计 token 上（宿主 token 缺失时退回与主题成对的本地值），因此跟随 DSH 的外观设置、也跟随任何覆盖这些
  别名的第三方主题，且不需要 JS 参与。WebGL 侧的基座网格颜色烘在几何体顶点色里、CSS 够不到，由新增的
  `src/client/theme.js` 解析并监听同一个信号（`body[data-ds-dark-theme]`），`scene.js` 的 `applyTheme()`
  **就地**重刷（不重建几何体、不新建 `GridHelper`）。
- **面板打开时自己进入离线仿真**（`UR12e` / 竖直收拢 / 倍率 100%），真机连着也一样；**收起面板即停仿真**
  并把数据源切回"按宿主解析"。已经开着的仿真（AI 用 `ursim_sim_start` 开的、或另一个窗口开的）**沿用、绝不重建**
  —— 重建会把那台虚拟机器人推回起始姿态。仿真开关行**不再随连接态隐藏**：自动进入失败（没装 Python、
  worker 起不来……）时，那一行是唯一能看到原因、也是唯一能重试的入口。不想要这套默认行为的宿主可用
  `autoSim: false` 挂载面板。
- **修复：可达范围包络在所有型号上都是一个 1 m 的球。** `linkLengthsFromKinematics()` 当初是按"7 个行主序
  4×4 矩阵"写的（单测也一直只喂这个形状），而 `assets/kinematics.json` 里实际是 **6 个
  `{x, y, z, roll, pitch, yaw}` 相对变换** —— 于是生产路径上它返回 `null`，
  `reachRadiusFromKinematics()` 也返回 `null`，`reachSphere.scale.setScalar()` 那行**从没执行过**：
  包络一直停在**单位半径**，14 个型号当然一样大（"不管加载什么型号，可达范围好像都一样大"）。
  现在它吃真实形状（每段长度 = 平移分量模长），得到文档里那组上界 —— UR3 ≈0.80 m … UR20 ≈2.17 m。
  同一个 `null` 也让回退臂在所有型号上都用 UR3 量级的长度，一并修掉。
- **「可达范围」图层改成绝对取景，机型大小终于可比。** 按型号自适应取景（为了 UR3 不至于小到看不见、
  UR20 不至于出画）同时把可达范围的差异"归一化"掉了 —— 每个型号都撑满画面，正是上面那条反馈的成因。
  现在打开**可达范围**图层会改用固定参考取景（`fitTo(..., { minRadius })` = 全部内置型号里最大的那台
  UR20 的上界），所有型号共用**同一把尺子**、基座网格也变成固定刻度；该开关上直接写着当前型号的上界
  （`可达范围 1.32 m`），换型号时跟着更新。
- **修复**：右栏入口卡片引用的 `--dsw-alias-bg-elevated` / `--dsw-alias-border-secondary` 是 DSH 设计系统里
  **不存在**的两个 token 名（全仓 0 处定义），因此其 `var()` 永远落在兜底值上，卡片在**深色主题下一直是白底**。
  现改用同级卡片在用的 `--dsw-alias-bg-layer-1` / `--dsw-alias-border-l3`。

### 变更

- **换型号会清空原有机器人，新载入的机器人从「竖直收拢」开始**。在面板里换型号现在会：① 保证上一台机器人
  从 3D 场景里消失 —— `loadModel()` 给自己的根节点打名，`removeStrayRobots()` 在新型号入画前扫掉同名残骸，
  两台机械臂不可能同时留在画面里；② 把起始姿态重置为**竖直收拢**，并同步姿态下拉，界面与仿真说法一致。
  `upright` 现在是三处"能造出一台机器人"的共同默认：工具默认（`ursim_sim_start` 不传 `preset`）、面板自动进入、
  换型号。`test/sim-only.test.mjs` 另外钉住"竖直收拢"落在全部 14 个内置型号的限位内（静默退回全零位就等于
  "换个型号姿势就变了"），`test/model-contract.test.mjs` 继续在多个姿态下检查每个型号装配出来的连杆真的相接。
- **`movel` 变成一整段平滑运动，而不是几十次启停**。Cartesian 直线仍然每 1 cm 细分、逐点逆解（这是它成为直线
  而不是弧线的原因），但**时间**不再按段各自计：整条折线共用一条速度剖面 —— 总时长由**整段行程**决定，各段时长
  按关节位移比例分配，`_sample()` 先做一次全局 smoothstep 再对 6 个关节角插值。此前每个 1 cm 途经点都要减速到
  零再重新加速：0.5 m 的运动变成 ~50 次微型启停（肉眼就是一顿一顿，仿真相邻两帧的关节速度也近乎随机）。在 20 Hz
  仿真节拍下实测一条 0.5 m `movel`：近似静止帧从 ~52 降到 **3**，巡航速度波动 <1.5%，相邻帧速度突跳不超过
  0.02 rad/s per 50 ms，总时长从 ~9 s 降到 3.7 s。`test/sim-motion-smooth.test.mjs` 把结构与这些数字都钉住。
  - 顺带修掉：走完一条上百段的折线原来靠逐段浮点相减，末点会差一点点（画圆闭合差 2.6e-5 而不是 4e-7）。
    `_sample()` 现在一旦走完全程就原样返回终点。
- **本插件改为纯仿真：不存在任何真机通道。** 所有工具都作用于保留回环地址上的虚拟机器人；真机 IP 会在
  worker 里、**派发之前**就被判为**非法输入**（`SIM_BADARG`）—— 这正是让 RTDE / Dashboard / SSH / 远程控制
  探测那几条路**不可达**（而不是"有但不用"）的关键。调用不再需要"先连机器人"这一步：`route_op()` 会按需
  开一台 `UR12e` 仿真（竖直收拢、倍率 100%）再派发，所以直接发运动指令就能动。`ursim_connect` 变成"确保仿真
  在跑"，`ursim_disconnect` 变成"停掉它"（幂等）；`ip` 参数在所有工具上都可选，且只接受 `127.0.0.1`。仿真路由
  忽略 `?ip=`、客户端恒解析保留地址，所以**取数也不可能落到真机**。仿真没有语义的指令（力控、RTDE 遥测、
  安全状态位、程序、原始脚本、I/O、寄存器、传送带、上下电/刹车/自由驱动）保留工具名，一律回报
  `SIM_UNSUPPORTED`，绝不落到真机。
  - 测试：删掉已失去前提的 `test/remote-control.test.mjs`（它测的 CB3 远程控制提示随真机通道一起移除），
    新增 **`test/sim-only.test.mjs`**，把新契约的两半都钉住 —— 结构上"只有 `SIM_PASSTHROUGH_OPS` 能落到
    `HANDLERS`"，行为上"真机地址被拒 / 自动就绪 / `SIM_UNSUPPORTED` / connect·disconnect 的仿真语义"。
  - **仍待做（删死代码，不影响行为）**：已不可达的真机实现（`python/URBasic/**`、dashboard/SSH/RTDE 辅助函数、
    `ur_worker.py` 里约 40 个真机 `op_*` 函数体）仍在树里。它们碰不到真机，但还没删。
- **包名改为 `dsh-nonead-ursim`**，所有必须与包名一致的身份随之同步：客户端 bundle 的
  `__ModuleLoader__` id（由 `scripts/build-client.mjs` 在构建期断言等于 `package.json.name`）、
  `cordis.patch.yml` 的插入行（`id: nonead-ursim`、`name: 'dsh-nonead-ursim'`），以及 `lib/index.js`
  导出的插件名。
- **侧边栏 / 右栏入口标题改为 `NoneadURSim`**，中英文一致；文案唯一真源仍是
  `src/client/strings.js` 的 `dockLabel`。
- **版本线重新从 `0.1.0` 开始。** 独立发布之前的更新日志（原先的 `0.1.0 → 0.8.0` 开发线）已归档为
  `CHANGELOG-archive.md` / `CHANGELOG-archive.zh.md`，不再随包发布。
- **整套工具/路由/界面命名空间迁到 `ursim_*` 与 `/nonead-ursim/…`，好让本插件能与它分离出来的那个
  插件同时安装。** DSH 的工具注册表与 web server 都在加载期拒绝重名（`tool "X" is already
  registered`、`webserver: duplicate exact route`），共用命名空间就意味着两者只能加载一个。已改：
  - 全部 **86 个工具**：`ur_*` → **`ursim_*`**；
  - 仿真路由前缀 `/dsh-nonead-ur` → **`/nonead-ursim`**（`/nonead-ursim/twin/{state,asset,models,stream,sim}`）；
  - 客户端的 DOM/调试命名空间 `ur-twin` → **`ursim-twin`**（样式元素 id 与标记属性、右栏入口的
    `data-*` 属性、面板 CSS 类名、three.js 对象名与截图文件名）—— 另一个插件用的正是同一个
    `dsh-ur-twin-styles` id，共用 id 会让其中一个复用另一个的 `<style>` 元素而样式全丢；
  - 调试全局 `__UR_TWIN__` / `__UR_TWIN_IP__` / `__DSH_UR_TWIN_MUTATION_HUB__` → `__URSIM_TWIN__` /
    `__URSIM_TWIN_IP__` / `__DSH_URSIM_TWIN_MUTATION_HUB__`；
  - worker 的诊断开关 `DSH_UR_TWIN_PUSH` → `DSH_URSIM_TWIN_PUSH`（并让它豁免 `lib/worker.js` 的
    `DSH_*` 环境清洗 —— 那道清洗此前让这个写在文档里的开关根本到不了 Python）。
- **刻意保持不变**，以便 Python 半继续讲同一套协议：worker 内部的 `op` 名、其 stdio 协议，以及
  vendored `URBasic` 的 API（它自带 `ur_shutdown` / `ur_power_on` / `ur_force_mode` 等同名标识符，
  必须原样保留）。
