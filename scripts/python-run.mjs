/**
 * scripts/python-run.mjs — 用插件自己解析出来的解释器跑一个 Python 脚本。
 *
 * 为什么需要它：`python` 在 Windows 上常常只是 Microsoft Store 的执行别名桩
 * （`%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe`），它只打印 “Python was not found…”
 * 并以 9009 退出。仓库里直接写 `python scripts/check-*.py` 的 npm 脚本会因此整批失败 ——
 * 那是环境问题，不是插件缺陷，但报出来的样子和缺陷一模一样。
 *
 * 这里复用 `lib/python-bin.js`（与运行时同一条解析链路，含 DSH 内置运行时回落），
 * 语义与插件一致：`UR_PYTHON` / `PYTHON` 给什么就钉死什么，不给就自动探测。
 *
 * 用法：node scripts/python-run.mjs <脚本> [参数…]
 */
import { spawnSync } from 'node:child_process'
import { AUTO_PYTHON, resolvePythonBin } from '../lib/python-bin.js'

const [script, ...args] = process.argv.slice(2)
if (script === undefined || script === '') {
  console.error('用法：node scripts/python-run.mjs <脚本> [参数…]')
  process.exit(2)
}

const configured = process.env.UR_PYTHON ?? process.env.PYTHON ?? AUTO_PYTHON
let invocation
try {
  invocation = resolvePythonBin({ configured, env: process.env })
} catch (e) {
  console.error(`找不到可用的 Python 解释器：${e.message}`)
  console.error('      指定解释器：UR_PYTHON=C:\\Python312\\python.exe npm run …')
  process.exit(2)
}

const child = spawnSync(invocation.bin, [...invocation.args, script, ...args], {
  stdio: 'inherit',
  env: { ...process.env, PYTHONUTF8: '1' },
})
if (child.error !== undefined && child.error !== null) {
  console.error(`启动 ${invocation.bin} 失败：${child.error.message}`)
  process.exit(2)
}
process.exit(child.status ?? 2)
