/**
 * scripts/check-ops.mjs — `npm run check:ops` 的实现。
 *
 * 直接把五个 `scripts/check-*.py` 交给插件解析出来的解释器跑：解释器只探一次
 * （`resolvePythonBin` 自身有缓存），每个 checker 的 stdout/stderr 原样透传，
 * 任一失败就以非零退出。
 *
 * 之前这里是一串 `python scripts/check-*.py && …`：在 `python` 只是 Store 别名的
 * 机器上整条链在第一步就 9009 退出，看起来像「门禁挂了」，实际是环境问题。
 */
import { spawnSync } from 'node:child_process'
import { join } from 'node:path'
import { AUTO_PYTHON, resolvePythonBin } from '../lib/python-bin.js'

const CHECKS = [
  'check-worker-ops.py',
  'check-new-ops.py',
  'check-approval-gate.py',
  'check-tool-params.py',
  'check-rtde-recipe.py',
]

const configured = process.env.UR_PYTHON ?? process.env.PYTHON ?? AUTO_PYTHON
let invocation
try {
  invocation = resolvePythonBin({ configured, env: process.env })
} catch (e) {
  console.error(`找不到可用的 Python 解释器：${e.message}`)
  console.error('      指定解释器：UR_PYTHON=C:\\Python312\\python.exe npm run check:ops')
  process.exit(2)
}

let failed = 0
for (const name of CHECKS) {
  const child = spawnSync(invocation.bin, [...invocation.args, join('scripts', name)], {
    stdio: 'inherit',
    env: { ...process.env, PYTHONUTF8: '1' },
  })
  if (child.error !== undefined && child.error !== null) {
    console.error(`启动 ${invocation.bin} 失败：${child.error.message}`)
    process.exit(2)
  }
  if (child.status !== 0) {
    failed += 1
    console.error(`FAIL  python ${name} — exit ${child.status ?? '?'}`)
  }
}
if (failed > 0) {
  console.error(`${failed} 个门禁脚本失败`)
  process.exit(1)
}
console.log(`PASS  ${CHECKS.length} 个门禁脚本全部通过（${invocation.bin}）`)
