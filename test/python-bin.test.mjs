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
