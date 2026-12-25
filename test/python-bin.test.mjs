/**
 * test/python-bin.test.mjs — 解释器解析（0.3.25）。
 *
 * 背景：缺省配置是 `python`，而 Windows 上 `python`/`python3` 往往是 Microsoft Store 的
 * 执行别名桩 —— 桩进程打印「Python was not found…」并以 **9009** 退出，仿真开关因此报
 * `UR worker exited (code=9009)`。本用例用**假的 spawn** 固化这条分诊逻辑，不需要真的
 * 启动任何 Python：
 *   - 桩（9009）必须被判为不可用，且原因里带上退出码；
 *   - "能启动但没有 numpy"要给出 pip 提示，而不是把它当成"Python 不存在"；
 *   - 缺省值表示自动探测：环境变量 > PATH > `py -3` > DSH 内置运行时的顺序；
 *   - 用户显式写死的路径探测失败时**必须报错**，不得静默换成别的解释器。
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';

import {
  AUTO_PYTHON,
  MIN_PYTHON,
  clearPythonBinCache,
  dshHomeOf,
  probePython,
  resolvePythonBin,
} from '../lib/python-bin.js';

/** 一个可编排的假 spawn：按 `bin` 决定结果，并记录调用。 */
function fakeSpawn(table) {
  const calls = [];
  const spawn = (bin, args) => {
    calls.push({ bin, args });
    const entry = table[bin];
    if (entry === undefined) return { status: 1, stdout: '', stderr: `${bin}: not found` };
    if (typeof entry === 'function') {
      // 同一路径有两种探测（ready / version / executable）时按代码片段分派。
      const code = args[args.length - 1];
      return entry(code, args);
    }
    return entry;
  };
  return { spawn, calls };
}

const OK = (version) => ({ status: 0, stdout: `${version}\n`, stderr: '' });
const STORE_STUB = {
  status: 9009,
  stdout: '',
  stderr:
    'Python was not found; run without arguments to install from the Microsoft Store, ' +
    'or disable this shortcut from Settings > Apps > Advanced app settings > App execution aliases.\n',
};

test('探测：Store 执行别名桩（9009）被判为不可用，原因带上退出码', () => {
  const result = probePython('python', {
    env: {},
    deps: { spawn: () => STORE_STUB },
  });
  assert.equal(result.ok, false);
  assert.match(result.reason, /9009/);
  assert.match(result.reason, /Python was not found/);
});

test('探测：能启动但缺 numpy ⇒ 给出 pip 提示（不是"Python 不存在"）', () => {
  const result = probePython('C:\\py311\\python.exe', {
    env: {},
    deps: {
      spawn: (_bin, args) => {
        const code = args[args.length - 1];
        if (code.includes('numpy')) {
          return { status: 1, stdout: '', stderr: 'ModuleNotFoundError: No module named numpy\n' };
        }
        return OK('3.11');
      },
    },
  });
  assert.equal(result.ok, false);
  assert.match(result.reason, /numpy/);
  assert.match(result.reason, /requirements\.txt/);
});

test('探测：版本低于下限要拒绝并把版本写进原因', () => {
  const result = probePython('old', {
    env: {},
    deps: { spawn: () => OK('3.7') },
  });
  assert.equal(result.ok, false);
  assert.match(result.reason, /3\.7/);
  assert.match(result.reason, new RegExp(MIN_PYTHON.join('\\.')));
});

test('探测：可用解释器返回版本号', () => {
  const result = probePython('good', { env: {}, deps: { spawn: () => OK('3.12') } });
  assert.deepEqual(result, { ok: true, version: '3.12', reason: '' });
});

test('解析：环境变量优先于 PATH 与内置运行时', () => {
  clearPythonBinCache();
  const custom = 'C:\\custom\\python.exe';
  const { spawn, calls } = fakeSpawn({
    [custom]: OK('3.12'),
    'python3': OK('3.11'),
    python: OK('3.11'),
  });
  const resolved = resolvePythonBin({
    configured: AUTO_PYTHON,
    env: { DSH_URSIM_PYTHON: custom, DSH_HOME: 'C:\\fake-home' },
    platform: 'linux',
    deps: { spawn, exists: () => false, readdir: () => [] },
  });
  assert.equal(resolved.bin, custom);
  assert.equal(resolved.source, 'env:DSH_URSIM_PYTHON');
  assert.equal(resolved.version, '3.12');
  // 第一个候选就命中，后续候选不该被探测。
  assert.equal(calls.length, 1);
});

test('解析：PATH 上的 python3/python 都不可用时回落到 DSH 内置运行时', () => {
  clearPythonBinCache();
  const home = join('C:', 'fake-home');
  const runtimeDir = join(home, 'dsh-runtimes', 'rt-1');
  const bundled = join(runtimeDir, 'dependencies', 'python', 'bin', 'python3');
  const { spawn } = fakeSpawn({
    'python3': STORE_STUB,
    python: STORE_STUB,
    [bundled]: OK('3.12'),
  });
  const resolved = resolvePythonBin({
    configured: AUTO_PYTHON,
    env: { DSH_HOME: home },
    platform: 'linux',
    deps: {
      spawn,
      exists: (p) => p === bundled,
      readdir: (p) => {
        if (p === join(home, 'dsh-runtimes')) return ['rt-1'];
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      },
    },
  });
  assert.equal(resolved.bin, bundled);
  assert.equal(resolved.source, 'DSH 内置运行时');
});

test('解析：显式配置的路径失败 ⇒ 直接报错，不静默换解释器', () => {
  clearPythonBinCache();
  const bogus = 'C:\\nope\\python.exe';
  const bundled = join('C:', 'fake-home', 'dsh-runtimes', 'rt-1', 'dependencies', 'python', 'bin', 'python3');
  const { spawn } = fakeSpawn({
    [bogus]: { status: 1, stdout: '', stderr: 'ENOENT' },
    [bundled]: OK('3.12'),
    'python3': OK('3.12'),
    python: OK('3.12'),
  });
  assert.throws(
    () =>
      resolvePythonBin({
        configured: bogus,
        env: { DSH_HOME: 'C:\\fake-home' },
        platform: 'linux',
        deps: { spawn, exists: () => true, readdir: () => ['rt-1'] },
      }),
    (error) => {
      assert.equal(error.code, 'PYTHON_NOT_FOUND');
      assert.match(error.message, /不可用/);
      assert.ok(Array.isArray(error.tried) && error.tried.length === 1);
      return true;
    },
  );
});

test('解析：所有候选都不可用 ⇒ PYTHON_NOT_FOUND，并列出每个候选的原因', () => {
  clearPythonBinCache();
  const { spawn } = fakeSpawn({});
  assert.throws(
    () =>
      resolvePythonBin({
        configured: AUTO_PYTHON,
        env: { DSH_HOME: 'C:\\fake-home' },
        platform: 'linux',
        deps: { spawn, exists: () => false, readdir: () => [] },
      }),
    (error) => {
      assert.equal(error.code, 'PYTHON_NOT_FOUND');
      assert.ok(error.tried.length >= 2);
      assert.match(error.message, /python3/);
      assert.match(error.message, /requirements\.txt/);
      return true;
    },
  );
});

test('解析：成功结果按环境缓存，worker 反复重启不会重复探测', () => {
  clearPythonBinCache();
  const { spawn, calls } = fakeSpawn({ python3: OK('3.12') });
  const options = {
    configured: AUTO_PYTHON,
    env: { DSH_HOME: 'C:\\fake-home' },
    platform: 'linux',
    deps: { spawn, exists: () => false, readdir: () => [] },
  };
  resolvePythonBin(options);
  const first = calls.length;
  resolvePythonBin(options);
  assert.equal(calls.length, first, '第二次解析应命中缓存');
  clearPythonBinCache();
});

test('dshHomeOf：DSH_HOME 优先，缺省 ~/.dsh', () => {
  assert.equal(dshHomeOf({ DSH_HOME: 'D:\\data' }), 'D:\\data');
  assert.match(dshHomeOf({}), /[\\/]\.dsh$/);
});

/**
 * 造一份假的 DSH Desktop 4.x 安装布局：
 *   C:\Program Files\Nonead DSH Desktop\resources\runtime\x64\primary-runtime\dependencies\python\python.exe
 * 其中还放了一个不含解释器的 office-skills 运行时，用来验证只收真实存在的解释器。
 */
function desktopLayout() {
  const root = join('C:', 'Program Files', 'Nonead DSH Desktop');
  const exe = join(root, 'Nonead DSH Desktop.exe');
  const resources = join(root, 'resources');
  const runtimeRoot = join(resources, 'runtime');
  const archDir = join(runtimeRoot, 'x64');
  const bundled = join(archDir, 'primary-runtime', 'dependencies', 'python', 'python.exe');
  const fake = fakeSpawn({
    python3: STORE_STUB,
    python: STORE_STUB,
    py: { status: 1, stdout: '', stderr: 'Unable to create process using py\n' },
    [bundled]: OK('3.12'),
  });
  const deps = {
    spawn: fake.spawn,
    // 默认不含任何指向这份安装的线索；由各子用例自行添加。
    execPath: join(root, 'unrelated.exe'),
    resourcesPath: '',
    exists: (p) => p === bundled,
    readdir: (p) => {
      if (p === runtimeRoot) return ['x64'];
      if (p === archDir) return ['office-skills', 'primary-runtime'];
      throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    },
  };
  return { root, exe, resources, runtimeRoot, archDir, bundled, deps };
}

test('解析：DSH Desktop 4.x 的内置运行时可通过多种宿主线索定位', async (t) => {
  const home = join('C:', 'fake-home');
  const cases = [
    {
      name: 'process.execPath（Desktop exe 同级 resources）',
      env: () => ({}),
      deps: (l) => ({ execPath: l.exe }),
    },
    {
      name: 'env DSH_INSTALL_DIR=<resources>/app.asar',
      env: (l) => ({ DSH_INSTALL_DIR: join(l.resources, 'app.asar') }),
      deps: () => ({}),
    },
    {
      name: 'env DSH_INSTALL_DIR 直接是 resources 目录',
      env: (l) => ({ DSH_INSTALL_DIR: l.resources }),
      deps: () => ({}),
    },
    {
      name: 'env DSH_NODE_EXECUTABLE',
      env: (l) => ({ DSH_NODE_EXECUTABLE: l.exe }),
      deps: () => ({}),
    },
    {
      name: 'env DSH_DESKTOP_NODE_EXECUTABLE',
      env: (l) => ({ DSH_DESKTOP_NODE_EXECUTABLE: l.exe }),
      deps: () => ({}),
    },
    {
      name: 'deps.resourcesPath（Electron resourcesPath）',
      env: () => ({}),
      deps: (l) => ({ resourcesPath: l.resources }),
    },
  ];

  for (const c of cases) {
    await t.test(c.name, () => {
      clearPythonBinCache();
      const l = desktopLayout();
      const env = { DSH_HOME: home, ...c.env(l) };
      const deps = { ...l.deps, ...c.deps(l) };
      const resolved = resolvePythonBin({ configured: AUTO_PYTHON, env, platform: 'win32', deps });
      assert.equal(resolved.bin, l.bundled);
      assert.equal(resolved.version, '3.12');
      assert.equal(resolved.source, 'DSH 内置运行时');
      clearPythonBinCache();
    });
  }
});

test('解析：非 Windows 的 Desktop 运行时使用 dependencies/python/bin/python3', () => {
  clearPythonBinCache();
  const root = join('C:', 'opt', 'dsh-desktop');
  const resources = join(root, 'resources');
  const runtimeRoot = join(resources, 'runtime');
  const archDir = join(runtimeRoot, 'arm64');
  const bundled = join(archDir, 'primary-runtime', 'dependencies', 'python', 'bin', 'python3');
  const { spawn } = fakeSpawn({
    python3: STORE_STUB,
    python: STORE_STUB,
    [bundled]: OK('3.11'),
  });
  const resolved = resolvePythonBin({
    configured: AUTO_PYTHON,
    env: { DSH_HOME: join('C:', 'fake-home'), DSH_INSTALL_DIR: join(resources, 'app.asar') },
    platform: 'linux',
    deps: {
      spawn,
      execPath: join(root, 'unrelated'),
      resourcesPath: '',
      exists: (p) => p === bundled,
      readdir: (p) => {
        if (p === runtimeRoot) return ['arm64'];
        if (p === archDir) return ['primary-runtime'];
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      },
    },
  });
  assert.equal(resolved.bin, bundled);
  assert.equal(resolved.source, 'DSH 内置运行时');
  assert.equal(resolved.version, '3.11');
  clearPythonBinCache();
});

test('解析：旧 <DSH_HOME>/dsh-runtimes 仍排在 Desktop 安装目录运行时之前', () => {
  clearPythonBinCache();
  const home = join('C:', 'fake-home');
  const legacyRoot = join(home, 'dsh-runtimes');
  const legacy = join(legacyRoot, 'rt-1', 'dependencies', 'python', 'python.exe');
  const l = desktopLayout();
  const { spawn } = fakeSpawn({
    python3: STORE_STUB,
    python: STORE_STUB,
    py: { status: 1, stdout: '', stderr: 'Unable to create process using py\n' },
    [legacy]: OK('3.10'),
    [l.bundled]: OK('3.12'),
  });
  const deps = {
    spawn,
    execPath: join(l.root, 'unrelated.exe'),
    resourcesPath: '',
    exists: (p) => p === legacy || p === l.bundled,
    readdir: (p) => {
      if (p === legacyRoot) return ['rt-1'];
      if (p === l.runtimeRoot) return ['x64'];
      if (p === l.archDir) return ['primary-runtime'];
      throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    },
  };
  const resolved = resolvePythonBin({
    configured: AUTO_PYTHON,
    env: { DSH_HOME: home, DSH_INSTALL_DIR: join(l.resources, 'app.asar') },
    platform: 'win32',
    deps,
  });
  assert.equal(resolved.bin, legacy);
  assert.equal(resolved.version, '3.10');
  assert.equal(resolved.source, 'DSH 内置运行时');
  clearPythonBinCache();
});

test('解析：Desktop 资源目录不存在，或目录里没有解释器时不产生候选、不抛别的错', () => {
  clearPythonBinCache();
  const root = join('C:', 'Nowhere');
  const resources = join(root, 'resources');
  const runtimeRoot = join(resources, 'runtime');
  const archDir = join(runtimeRoot, 'x64');
  const { spawn } = fakeSpawn({
    python3: STORE_STUB,
    python: STORE_STUB,
    py: { status: 1, stdout: '', stderr: 'Unable to create process using py\n' },
  });
  assert.throws(
    () =>
      resolvePythonBin({
        configured: AUTO_PYTHON,
        env: { DSH_HOME: join('C:', 'fake-home'), DSH_INSTALL_DIR: join(resources, 'app.asar') },
        platform: 'win32',
        deps: {
          spawn,
          execPath: join(root, 'unrelated.exe'),
          resourcesPath: '',
          exists: () => false, // 目录在，但解释器不存在；验证 exists 过滤
          readdir: (p) => {
            if (p === runtimeRoot) return ['x64'];
            if (p === archDir) return ['primary-runtime'];
            throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
          },
        },
      }),
    (error) => {
      assert.equal(error.code, 'PYTHON_NOT_FOUND');
      assert.ok(
        !error.tried.some((line) => line.startsWith('DSH 内置运行时')),
        '不存在的内置解释器不应进入候选/尝试清单',
      );
      return true;
    },
  );
  clearPythonBinCache();
});

test('解析：缓存区分不同的 Desktop 运行时线索', () => {
  clearPythonBinCache();
  const home = join('C:', 'fake-home');
  const root = join('C:', 'opt', 'dsh-desktop');
  const resources = join(root, 'resources');
  const runtimeRoot = join(resources, 'runtime');
  const archDir = join(runtimeRoot, 'x64');
  const bundled = join(archDir, 'primary-runtime', 'dependencies', 'python', 'python.exe');
  const baseDeps = { execPath: join(root, 'unrelated.exe'), resourcesPath: '' };

  // 第一次：线索指向一个没有内置运行时的位置，PATH 上的 python3 可用。
  const first = fakeSpawn({ python3: OK('3.10') });
  const r1 = resolvePythonBin({
    configured: AUTO_PYTHON,
    env: { DSH_HOME: home, DSH_INSTALL_DIR: join('C:', 'other', 'app.asar') },
    platform: 'win32',
    deps: { ...baseDeps, spawn: first.spawn, exists: () => false, readdir: () => {
      throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
    } },
  });
  assert.equal(r1.bin, 'python3');

  // 第二次：同一配置/DSH_HOME，但 DSH_INSTALL_DIR 改指向带内置运行时的安装 —— 不应复用上次缓存。
  const second = fakeSpawn({ [bundled]: OK('3.12') });
  const r2 = resolvePythonBin({
    configured: AUTO_PYTHON,
    env: { DSH_HOME: home, DSH_INSTALL_DIR: join(resources, 'app.asar') },
    platform: 'win32',
    deps: {
      ...baseDeps,
      spawn: second.spawn,
      exists: (p) => p === bundled,
      readdir: (p) => {
        if (p === runtimeRoot) return ['x64'];
        if (p === archDir) return ['primary-runtime'];
        throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
      },
    },
  });
  assert.equal(r2.bin, bundled);
  assert.equal(r2.version, '3.12');
  assert.equal(r2.source, 'DSH 内置运行时');
  clearPythonBinCache();
});
