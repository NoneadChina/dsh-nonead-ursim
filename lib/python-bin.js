/**
 * lib/python-bin.js — 找出**真的能用**的 Python 解释器。
 *
 * ## 为什么需要它（一次真实的用户故障）
 * 插件的 `pythonBin` 缺省是 `'python'`，而 Windows 上的 `python` 经常不是解释器：
 * 它与 `python3` 都是 Microsoft Store 的**执行别名桩**
 * （`%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe`）。桩进程被 spawn 起来后打印
 * 「Python was not found; run without arguments to install from the Microsoft Store…」
 * 并以 **9009** 退出 —— 宿主看到的是 `UR worker exited (code=9009, signal=?)`，仿真开关
 * 直接失败，而这句话里没有一个字提到"你机器上的 `python` 只是个商店快捷方式"。
 *
 * 还有一种更隐蔽的坏法：`py` 启动器的安装记录还在（`py -0p` 列出 3.12），但注册表指向的
 * `python.exe` 已经被卸载/移走 ⇒ `py -3` 报 `Unable to create process using '…'`。
 *
 * 所以本模块**不信任任何名字**，只信任"能被启动并且 import 得了 numpy"这一条实测证据，
 * 按优先级依次探测候选，并把每个候选的真实失败原因记录下来（最后一条错误信息里会列出）。
 *
 * 探测顺序（先命中者胜）：
 *   1. 环境变量 `DSH_URSIM_PYTHON` / `UR_PYTHON` / `PYTHON` —— 显式指定永远优先；
 *   2. `python3`、`python` —— 用户自己装的正统解释器（带着他 pip 装好的依赖，含 paramiko）；
 *   3. `py -3`（仅 Windows）—— 先让启动器报出 `sys.executable`，再当普通路径用；
 *   4. DSH 桌面端内置运行时（两代布局都认）：
 *      a. 旧布局 `<DSH_HOME>/dsh-runtimes/<runtime>/dependencies/python/python.exe`；
 *      b. DSH Desktop 4.x 的 `<resources>/runtime/<arch>/<runtime>/dependencies/python/python.exe`
 *         （<resources> 从 DSH_INSTALL_DIR、DSH_DESKTOP_NODE_EXECUTABLE / DSH_NODE_EXECUTABLE、
 *         process.execPath 与 process.resourcesPath 推导；非 Windows 为 `bin/python3`）。
 *      —— 只要 DSH 桌面端能跑，机器上至少有一个带 numpy 的解释器可用（内置运行时不含
 *      paramiko，所以它排在用户解释器之后：SSH 程序类工具需要 paramiko）。
 *
 * `pythonBin` 的语义因此是：**写 `'python'`（缺省）= 自动探测**；写任何其它值 = 用户指定，
 * 该路径探测失败时**直接报错**而不是悄悄换成别的解释器（否则"我明明填了绝对路径"会变成
 * 一个永远查不出来的静默替换）。
 */

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';

/** `pythonBin` 的缺省值：表示"自动探测"，不是"必须叫 python"。 */
export const AUTO_PYTHON = 'python';

/** worker 用到的最低版本（`ur_worker.py` 与 vendored URBasic 都是 3.8+ 语法）。 */
export const MIN_PYTHON = [3, 8];

/** 判定"这个解释器能不能跑 worker"的最小依赖集：`ur_worker.py` 顶层就 `import numpy`。 */
const READY_CODE = 'import sys, numpy; print("%d.%d" % sys.version_info[:2])';
const VERSION_CODE = 'import sys; print("%d.%d" % sys.version_info[:2])';
const EXECUTABLE_CODE = 'import sys; print(sys.executable)';

const PROBE_TIMEOUT_MS = 8000;
const EXECUTABLE_TIMEOUT_MS = 5000;

/** 允许注入依赖，测试里就不必真的启动进程。 */
function spawnOf(deps) {
  return deps.spawn ?? spawnSync;
}

function run({ bin, args = [], code, env, deps, timeoutMs = PROBE_TIMEOUT_MS }) {
  const spawn = spawnOf(deps);
  return spawn(bin, [...args, '-c', code], {
    encoding: 'utf8',
    timeout: timeoutMs,
    // Python 是控制台子系统程序：宿主是 GUI 进程，不隐藏窗口时每次探测都闪一下黑框。
    windowsHide: true,
    env: { ...env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
  });
}

/** 把 `spawnSync` 的失败整理成一句人能读的原因。 */
function describeFailure(result) {
  if (result?.error) {
    const code = result.error.code ? `${result.error.code}: ` : '';
    return `${code}${result.error.message ?? String(result.error)}`;
  }
  const lines = String(result?.stderr ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const last = lines.length > 0 ? lines[lines.length - 1] : '';
  const status = result?.status;
  return `exit ${status ?? '?'}${last ? `: ${last}` : ''}`;
}

function parseVersion(stdout) {
  const lines = String(stdout ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const match = /^(\d+)\.(\d+)$/.exec(lines.length > 0 ? lines[lines.length - 1] : '');
  return match === null ? null : [Number(match[1]), Number(match[2])];
}

function versionAtLeast(version) {
  if (version === null) return false;
  if (version[0] !== MIN_PYTHON[0]) return version[0] > MIN_PYTHON[0];
  return version[1] >= MIN_PYTHON[1];
}

/**
 * 探测一个解释器：**能不能启动**、**版本够不够**、**numpy 在不在**。
 *
 * @returns {{ok: boolean, version: string|null, reason: string}}
 */
export function probePython(bin, { args = [], env = process.env, deps = {}, timeoutMs } = {}) {
  const ready = run({ bin, args, code: READY_CODE, env, deps, timeoutMs });
  if (ready?.status === 0) {
    const version = parseVersion(ready.stdout);
    if (!versionAtLeast(version)) {
      return {
        ok: false,
        version: null,
        reason: `Python 版本过低（${version === null ? '无法识别' : version.join('.')}，需要 ≥ ${MIN_PYTHON.join('.')}）`,
      };
    }
    return { ok: true, version: version.join('.'), reason: '' };
  }
  // 分诊：是解释器根本起不来，还是起来了但缺 numpy？两者给用户的处置完全不同。
  const basic = run({ bin, args, code: VERSION_CODE, env, deps, timeoutMs });
  if (basic?.status === 0) {
    const version = parseVersion(basic.stdout);
    return {
      ok: false,
      version: null,
      reason:
        `能启动（${version === null ? '版本未知' : version.join('.')}）但 import numpy 失败 —— ` +
        '请对该解释器执行 pip install -r requirements.txt',
    };
  }
  return { ok: false, version: null, reason: describeFailure(ready) };
}

/**
 * 把 `py -3` 这类**启动器**换成它真正要执行的解释器路径。
 *
 * 之所以不直接把 `py` 当 `pythonBin`：宿主 spawn 的是 `spawn(bin, ['-u', script])`，
 * 启动器多出来的 `-3` 参数没有位置放；而且下游（测试 runner、用户自己的命令）只认
 * "一个可执行文件路径"。启动器坏了（注册表指向已删除的安装）时这里也会失败，失败原因
 * 会被原样交给调用方。
 */
function resolveLauncher({ bin, args, env, deps }) {
  const probe = run({ bin, args, code: EXECUTABLE_CODE, env, deps, timeoutMs: EXECUTABLE_TIMEOUT_MS });
  if (probe?.status !== 0) {
    return { ok: false, reason: describeFailure(probe) };
  }
  const lines = String(probe.stdout ?? '')
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  const exe = lines.length > 0 ? lines[lines.length - 1] : '';
  if (exe === '') {
    return { ok: false, reason: '启动器没有报告 sys.executable' };
  }
  return { ok: true, bin: exe };
}

/** DSH 数据目录：`DSH_HOME` > `~/.dsh`（与 lib/sim-state.js 的口径一致）。 */
export function dshHomeOf(env = process.env) {
  const fromEnv = typeof env?.DSH_HOME === 'string' ? env.DSH_HOME.trim() : '';
  return fromEnv !== '' ? fromEnv : join(homedir(), '.dsh');
}

/** 一个 `dependencies/python` 根目录里的解释器可执行文件（Windows 在根下，其它平台在 bin/ 下）。 */
function pythonExeIn(pythonRoot, platform) {
  return platform === 'win32'
    ? join(pythonRoot, 'python.exe')
    : join(pythonRoot, 'bin', 'python3');
}

/** 旧布局：`<DSH_HOME>/dsh-runtimes/<runtime>/dependencies/python/<exe>`（运行时目录名倒序）。 */
function homeRuntimeCandidates({ env, deps, platform }) {
  const readdir = deps.readdir ?? readdirSync;
  const exists = deps.exists ?? existsSync;
  const runtimes = join(dshHomeOf(env), 'dsh-runtimes');
  let names = [];
  try {
    names = readdir(runtimes).sort().reverse();
  } catch {
    return [];
  }
  const out = [];
  for (const name of names) {
    const candidate = pythonExeIn(join(runtimes, name, 'dependencies', 'python'), platform);
    if (exists(candidate)) out.push(candidate);
  }
  return out;
}

/** 文本型环境变量：非字符串、空串、纯空白都视为未设置。 */
function envText(env, key) {
  const value = env?.[key];
  return typeof value === 'string' ? value.trim() : '';
}

/**
 * DSH Desktop 4.x 的 `<resources>` 目录候选（去重）。
 *
 * 宿主把运行时载荷放在 `<resources>/runtime/<arch>/<runtime>/dependencies/python/` 下，
 * 而旧版/CLI 的 `<DSH_HOME>/dsh-runtimes` 在 Desktop 4.x 安装里并不存在。插件跑在宿主
 * 进程内（Desktop exe 以 ELECTRON_RUN_AS_NODE 方式启动），所以 `process.execPath` 的
 * 同级 `resources` 就是当前正在运行的那份安装；`DSH_INSTALL_DIR`（通常是
 * `<resources>/app.asar`）、`DSH_NODE_EXECUTABLE` 等是额外线索，任一可用即可。
 */
function desktopResourcesDirs({ env, deps, platform }) {
  const dirs = [];
  const push = (dir) => {
    if (typeof dir === 'string' && dir.trim() !== '') dirs.push(dir);
  };
  const pushResourcesOf = (appDir) => {
    if (typeof appDir === 'string' && appDir.trim() !== '') push(join(appDir, 'resources'));
  };

  const installDir = envText(env, 'DSH_INSTALL_DIR');
  if (installDir !== '') {
    const base = basename(installDir).toLowerCase();
    if (base === 'app.asar' || base === 'app') {
      // <resources>/app.asar 或 <resources>/app：上一级就是 resources。
      push(dirname(installDir));
    } else {
      // 也可能直接指向 resources 目录或应用根目录。
      push(installDir);
      pushResourcesOf(installDir);
    }
  }
  for (const key of ['DSH_DESKTOP_NODE_EXECUTABLE', 'DSH_NODE_EXECUTABLE']) {
    const exe = envText(env, key);
    if (exe !== '') pushResourcesOf(dirname(exe));
  }
  const execPath = deps?.execPath ?? process.execPath;
  if (typeof execPath === 'string' && execPath.trim() !== '') pushResourcesOf(dirname(execPath));
  const resourcesPath = deps?.resourcesPath ?? process.resourcesPath;
  if (typeof resourcesPath === 'string' && resourcesPath.trim() !== '') push(resourcesPath);

  const seen = new Set();
  const out = [];
  for (const dir of dirs) {
    const key = platform === 'win32' ? dir.toLowerCase() : dir;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(dir);
  }
  return out;
}

/**
 * DSH Desktop 4.x 布局：`<resources>/runtime/<arch>/<runtime>/dependencies/python/<exe>`。
 *
 * 目录不存在/不可读都静默跳过（`resources` 线索可能来自无关的 Node 进程）；
 * 只收真实存在（exists）的解释器。当前宿主架构的目录排最前，其余按名字倒序。
 */
function desktopRuntimeCandidates({ env, deps, platform }) {
  const readdir = deps.readdir ?? readdirSync;
  const exists = deps.exists ?? existsSync;
  const hostArch = deps.arch ?? process.arch;
  const preferredArch = platform === 'win32' && hostArch === 'arm64' ? 'x64' : hostArch;
  const out = [];
  const seenExe = new Set();
  const seenRoot = new Set();

  for (const resources of desktopResourcesDirs({ env, deps, platform })) {
    const runtimeRoot = join(resources, 'runtime');
    const rootKey = platform === 'win32' ? runtimeRoot.toLowerCase() : runtimeRoot;
    if (seenRoot.has(rootKey)) continue;
    seenRoot.add(rootKey);
    let arches = [];
    try {
      arches = [...readdir(runtimeRoot)];
    } catch {
      continue;
    }
    arches.sort((a, b) => {
      if (a === preferredArch && b !== preferredArch) return -1;
      if (b === preferredArch && a !== preferredArch) return 1;
      return a < b ? 1 : a > b ? -1 : 0;
    });
    for (const arch of arches) {
      let runtimes = [];
      try {
        runtimes = [...readdir(join(runtimeRoot, arch))].sort().reverse();
      } catch {
        continue;
      }
      for (const name of runtimes) {
        const candidate = pythonExeIn(
          join(runtimeRoot, arch, name, 'dependencies', 'python'),
          platform,
        );
        const key = platform === 'win32' ? candidate.toLowerCase() : candidate;
        if (seenExe.has(key)) continue;
        seenExe.add(key);
        if (exists(candidate)) out.push(candidate);
      }
    }
  }
  return out;
}

/** 内置运行时里的解释器候选：旧 `~/.dsh/dsh-runtimes` 在前，Desktop 4.x 安装目录在后。 */
function bundledCandidates({ env, deps, platform }) {
  return [
    ...homeRuntimeCandidates({ env, deps, platform }),
    ...desktopRuntimeCandidates({ env, deps, platform }),
  ];
}

/** 成功结果按"配置 + 相关环境变量"缓存：worker 每次重启都重新探测会白花几百毫秒。 */
const cache = new Map();

function cacheKey({ configured, env, platform, deps }) {
  const execPath = deps?.execPath ?? process.execPath ?? '';
  const resourcesPath = deps?.resourcesPath ?? process.resourcesPath ?? '';
  return [
    platform,
    configured,
    env?.DSH_URSIM_PYTHON ?? '',
    env?.UR_PYTHON ?? '',
    env?.PYTHON ?? '',
    env?.DSH_INSTALL_DIR ?? '',
    env?.DSH_DESKTOP_NODE_EXECUTABLE ?? '',
    env?.DSH_NODE_EXECUTABLE ?? '',
    execPath,
    resourcesPath,
    dshHomeOf(env),
  ].join('\u0000');
}

/** 测试用：清掉进程级缓存。 */
export function clearPythonBinCache() {
  cache.clear();
}

/**
 * 解析出可用的解释器。
 *
 * @returns {{bin: string, args: string[], version: string, source: string}}
 * @throws {Error} `code === 'PYTHON_NOT_FOUND'`，`error.tried` 是每个候选的失败原因
 */
export function resolvePythonBin({
  configured = AUTO_PYTHON,
  env = process.env,
  deps = {},
  platform = process.platform,
  log = null,
  timeoutMs,
} = {}) {
  const raw = typeof configured === 'string' ? configured.trim() : '';
  const explicit = raw !== '' && raw !== AUTO_PYTHON;
  const key = cacheKey({ configured: explicit ? raw : AUTO_PYTHON, env, platform, deps });
  const cached = cache.get(key);
  if (cached !== undefined) return { ...cached, args: [...cached.args] };
  const exists = deps.exists ?? existsSync;

  const tried = [];
  const pick = (entry) => {
    const result = probePython(entry.bin, { args: entry.args, env, deps, timeoutMs });
    if (result.ok) {
      const resolved = {
        bin: entry.bin,
        args: entry.args ?? [],
        version: result.version,
        source: entry.source,
      };
      cache.set(key, resolved);
      log?.(`Python 解释器：${entry.bin}（${result.version}，来源：${entry.source}）`);
      return resolved;
    }
    tried.push(`${entry.label ?? entry.bin} —— ${result.reason}`);
    return null;
  };

  if (explicit) {
    // 用户写了绝对路径就等于立了契约：探测失败要立刻报错，不能悄悄换成别的解释器。
    const resolved = pick({ bin: raw, source: 'config:pythonBin', label: `pythonBin=${raw}` });
    if (resolved !== null) return resolved;
    throw pythonNotFound(
      `配置的 pythonBin 不可用（${tried[0]}）。请把它改成能 import numpy 的 Python 3.8+ 解释器绝对路径。`,
      tried,
    );
  }

  const candidates = [];
  for (const envKey of ['DSH_URSIM_PYTHON', 'UR_PYTHON', 'PYTHON']) {
    const value = typeof env?.[envKey] === 'string' ? env[envKey].trim() : '';
    if (value !== '') {
      candidates.push({ bin: value, source: `env:${envKey}`, label: `${envKey}=${value}` });
    }
  }
  candidates.push({ bin: 'python3', source: 'PATH', label: 'python3' });
  candidates.push({ bin: 'python', source: 'PATH', label: 'python' });

  if (platform === 'win32') {
    // `py -3` 是启动器：先问出它真正要跑的路径，再把**那个路径**当候选。
    const launcher = resolveLauncher({ bin: 'py', args: ['-3'], env, deps });
    if (launcher.ok) {
      if (exists(launcher.bin)) {
        candidates.push({ bin: launcher.bin, source: 'py -3', label: 'py -3' });
      }
    } else {
      tried.push(`py -3 —— ${launcher.reason}`);
    }
  }

  for (const path of bundledCandidates({ env, deps, platform })) {
    candidates.push({ bin: path, source: 'DSH 内置运行时', label: 'DSH 内置运行时' });
  }

  for (const candidate of candidates) {
    const resolved = pick(candidate);
    if (resolved !== null) return resolved;
  }

  throw pythonNotFound(
      '找不到可用的 Python 解释器（需要 3.8+ 且能 import numpy）。' +
      '请安装 Python 并执行 pip install -r requirements.txt，或在插件配置里把 pythonBin 指向解释器的绝对路径。' +
      'DSH 桌面端的用户也可以指向内置运行时：<DSH_HOME>/dsh-runtimes/<runtime>/dependencies/python/python.exe，' +
      'DSH Desktop 4.x 的则位于 <安装目录>/resources/runtime/<arch>/<runtime>/dependencies/python/python.exe。',
    tried,
  );
}

function pythonNotFound(message, tried) {
  const error = new Error(`${message} 已尝试：${tried.join('；')}`);
  error.code = 'PYTHON_NOT_FOUND';
  error.tried = tried;
  return error;
}
