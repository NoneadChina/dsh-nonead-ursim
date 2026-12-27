// test/host-peer-matrix.test.mjs
//
// 回归测试：宿主版本的支持窗口必须**可执行地**钉在清单里 —— package.json 与 lock 根条目一致、
// engines.dsh 与 peer 一致、每个受支持宿主族真的落在声明范围内，且窗口外的族明确判负。
//
// 背景（真实事故，同一形态出现过两次）：DSH 的预发布版本只被**三元组相同**的预发布区间放行。
// `^0.2.1-alpha.5` 覆盖不到 `0.2.2-alpha.3`，因为比较子里没有 `(0,2,2)` 这个三元组 ——
// 于是宿主一升级，`verify:host` 的 peer 断言全红，而工具注册（89/89）、路由（6 条）、
// 客户端 bundle 契约其实全是绿的。用户看到的是"插件不适配当前版本"，实际只是声明没跟上。
//
// 0.3.28 起 dsh / dsh-tools 改用**单一窗口范围** `>=0.2.2 <0.5.0`（用户指定：0.2.2 及以上、
// 含 0.3.x 与 0.4.x、小于 0.5.0）。semver 的裸范围不放行预发布，所以求值一律带
// `includePrerelease: true` —— 与宿主对 engines.dsh 的求值参数一致（见 check-host-compat.mjs 1b），
// 窗口内的预发布宿主（0.2.3-alpha.4、0.3.0-rc.3/4、0.4.0-alpha.1、0.4.0-rc.1）因此全部放行；
// 窗口下界以下的旧族（0.1.x、0.2.0-rc.2、0.2.1-*、0.2.2-alpha/rc）明确判负。
// cordis / schemastery 没有这种窗口语义，仍是**逐族比较子**：每来一个新族补一条同三元组 `^`
// （0.4.3 起含正式版新三元组 —— rc.1 宿主的 4.3.0 / 3.21.0 即显式钉住）。
//
// 本测试把两套语义都钉死：
//   1. lock 根条目的 peerDependencies / engines 必须与 package.json 完全一致（只改一处会漏）；
//   2. dsh / dsh-tools 的范围必须逐字等于 WINDOW_RANGE，窗口内版本 satisfies、窗口外不 satisfies
//      （带 includePrerelease）；engines.dsh 必须与 dsh peer 范围逐字一致；
//   3. cordis / schemastery 的每个受支持预发布族必须有同三元组 `^` 比较子；
//   4. 仓库里有 semver 时，逐个版本做真实 `satisfies`，把上面的推理再验一遍。
//
// 新增宿主版本时：dsh 族只需确认落在窗口内（跨出 0.5.0 才改范围）；cordis / schemastery 跳到新
// 族时（预发布族是三元组规则的硬要求；正式版新三元组也显式补，如 0.4.3 的 ^4.3.0 / ^3.21.0），
// 给 package.json **和** package-lock.json 的范围各补一条比较子，再把版本加进
// SUPPORTED_HOST_VERSIONS，然后跑 `npm run verify:host` 对真宿主复核。
//
// 运行：node --test test/host-peer-matrix.test.mjs

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'

const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))

/** dsh / dsh-tools / engines.dsh 的支持窗口（0.3.28 起，用户指定：>=0.2.2 且 <0.5.0）。 */
const WINDOW_RANGE = '>=0.2.2 <0.5.0'
/** 用窗口范围的包：求值必须带 includePrerelease（窗口内的预发布宿主放行）。 */
const WINDOW_PACKAGES = ['@deepseek-ai/dsh', '@deepseek-ai/dsh-tools']

/**
 * 有实测证据的宿主版本族 —— 每一条都对应一次真实的 `verify:host` 或一次安装形态核对。
 * 不要把猜测的版本写进来：这里的意义是"我们确实支持过它"。
 *
 * dsh / dsh-tools 只列**窗口内**的族（0.3.28 起窗口 = `>=0.2.2 <0.5.0`）；窗口外的旧族
 * 移到 OUT_OF_WINDOW 逐条判负 —— "不再支持"也要是一条可执行的断言，不能只是悄悄删掉。
 */
const SUPPORTED_HOST_VERSIONS = {
  // 0.2.2：窗口下界（用户指定 >=0.2.2；0.2.2-alpha/rc 是它的预发布、数值上更低，落在窗口外）。
  // 0.2.3-alpha.2：Nonead DSH Desktop 2.3.4 实测（cordis 4.2.0-alpha.1 / schemastery 3.20.0-alpha.1）。
  //        三元组 (0,2,3) 在窗口内；alpha.3 / alpha.4 是同三元组的预发布递增，同样在窗口内。
  // 0.2.3-alpha.3：Nonead DSH Desktop 2.3.6 实测（cordis 4.2.0-alpha.2 / schemastery 3.20.0-alpha.2）。
  // 0.2.3-alpha.4：Nonead DSH Desktop 2.3.x 后期实测（cordis 4.2.0-alpha.3 / schemastery 3.20.0-alpha.3）。
  // 0.3.0-rc.3：Nonead DSH Desktop 3.0.4 实测（dsh/dsh-tools 0.3.0-rc.3、cordis 4.2.1、
  //        schemastery 3.20.1）—— 材料化契约包宿主 verify:host 全过。
  // 0.3.0-rc.4：远端发版会话实测（0.3.27 发布前对 rc.4 宿主 4/4 + 89/89 + publish dry-run）。
  // 0.3.0 / 0.4.0：正式版窗口边界钉（0.4.0 同时是上界 <0.5.0 的下侧锚点）。
  // 0.4.0-alpha.1：本机已装宿主（Nonead DSH Desktop 4.0.1，由 nonead-dsh-desktop-essentials
  //        b1f569e0 构建）实测 —— dsh/dsh-tools 0.4.0-alpha.1、cordis 4.2.2-alpha.3、
  //        schemastery 3.20.2-alpha.3，verify:host 5/5 + 89/89。
  // 0.4.0-rc.1：npm 现行 0.4.x 候选版（0.4.3 适配）—— 随附 cordis ~4.3.0（实装 4.3.0）、
  //        schemastery ~3.21.0（实装 3.21.0）；对 npm 现装的 rc.1 宿主实测
  //        verify:host 5/5 + 89/89（cordis / schemastery 各补 ^4.3.0 / ^3.21.0 比较子）。
  '@deepseek-ai/dsh': ['0.2.2', '0.2.3-alpha.2', '0.2.3-alpha.3', '0.2.3-alpha.4', '0.3.0-rc.3', '0.3.0-rc.4', '0.3.0', '0.4.0-alpha.1', '0.4.0-rc.1', '0.4.0'],
  '@deepseek-ai/dsh-tools': ['0.2.2', '0.2.3-alpha.2', '0.2.3-alpha.3', '0.2.3-alpha.4', '0.3.0-rc.3', '0.3.0-rc.4', '0.3.0', '0.4.0-alpha.1', '0.4.0-rc.1', '0.4.0'],
  '@deepseek-ai/cordis': ['4.0.2', '4.0.4', '4.0.5-alpha.2', '4.0.6-alpha.2', '4.1.0', '4.2.0-alpha.1', '4.2.0-alpha.2', '4.2.0-alpha.3', '4.2.1', '4.2.2-alpha.3', '4.2.2', '4.3.0'],
  '@deepseek-ai/schemastery': ['3.18.2', '3.18.4', '3.18.5-alpha.2', '3.18.6-alpha.2', '3.19.0', '3.20.0-alpha.1', '3.20.0-alpha.2', '3.20.0-alpha.3', '3.20.1', '3.20.2-alpha.3', '3.20.2', '3.21.0'],
}

/**
 * 窗口外、必须判负的 dsh 族（0.3.28 起移出支持窗口）。保留判负断言，防止范围被悄悄放宽：
 * 0.2.2-alpha.3 / 0.2.2-rc.x 数值上低于下界 0.2.2（预发布排在同三元组正式版之前）。
 * 注意 0.5.0-alpha.1 **在**窗口内 —— `0.5.0-alpha.1 < 0.5.0` 成立，带 includePrerelease 时放行。
 */
const OUT_OF_WINDOW = ['0.1.2-rc.1', '0.1.7-rc.2', '0.2.0-rc.2', '0.2.1-alpha.5', '0.2.1-rc.1', '0.2.2-alpha.3', '0.2.2-rc.1', '0.2.2-rc.2', '0.2.2-rc.3', '0.2.2-rc.4', '0.2.2-rc.5']

/** semver 是宿主侧的传递依赖，缺失时退回纯字符串断言（见测试 2）。 */
let semver
try {
  semver = createRequire(import.meta.url)('semver')
} catch {
  semver = undefined
}

/** 版本 → `major.minor.patch`（丢掉预发布与构建标记）。 */
const tupleOf = (version) => version.split('-')[0].split('+')[0]

/**
 * 范围里是否存在一个 `^` 比较子，且它的三元组与给定版本相同。
 *
 * 这只对**预发布**版本是必要条件：semver 规定预发布版本只能被三元组相同的预发布区间放行 ——
 * `satisfies('0.2.2-alpha.3', '^0.2.1-alpha.5')` 为 false，因为范围里的预发布比较子只有 (0,2,1)，
 * 补上 `^0.2.2-alpha.3` 才成立。普通版本（如 `4.0.4`）不受此限，落在 `^4.0.2` 区间内即可，
 * 所以它们由下面的 `satisfies` 用例负责。cordis / schemastery 仍走这条语义；dsh 族已改窗口范围。
 */
function hasTupleComparator(range, version) {
  const wanted = tupleOf(version)
  return range
    .split('||')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('^'))
    .some((comparator) => tupleOf(comparator.slice(1).trim()) === wanted)
}

test('package-lock.json 根条目的 peerDependencies 与 package.json 完全一致', () => {
  const lockPeers = lock.packages?.['']?.peerDependencies
  assert.ok(lockPeers, 'package-lock.json 的 packages[""] 里没有 peerDependencies')
  assert.deepEqual(
    lockPeers,
    manifest.peerDependencies,
    '只改了 package.json 或只改了 lock：两者必须逐条一致（CI 用 npm ci，lock 才是生效的那份）',
  )
})

// 每个包一条独立用例：窗口包断言范围逐字一致 + 窗口内外求值；比较子包断言逐族放行条件。
for (const [name, versions] of Object.entries(SUPPORTED_HOST_VERSIONS)) {
  test(`${name} 的支持声明符合窗口/比较子语义`, () => {
    const range = manifest.peerDependencies?.[name]
    assert.ok(range, `package.json 未声明 ${name} 的 peer 范围`)
    if (WINDOW_PACKAGES.includes(name)) {
      assert.equal(range, WINDOW_RANGE, `dsh 族范围必须是单一窗口 ${WINDOW_RANGE}（实际 ${range}）`)
      if (semver === undefined) return
      for (const version of versions) {
        assert.equal(
          semver.satisfies(version, range, { includePrerelease: true }),
          true,
          `${name}@${version} 应落在窗口 ${range} 内（带 includePrerelease）`,
        )
      }
      for (const version of OUT_OF_WINDOW) {
        assert.equal(
          semver.satisfies(version, range, { includePrerelease: true }),
          false,
          `${name}@${version} 应在窗口 ${range} 外（0.3.28 起不再支持）`,
        )
      }
      return
    }
    const prereleases = versions.filter((version) => version.includes('-'))
    for (const version of prereleases) {
      assert.ok(
        hasTupleComparator(range, version),
        `缺少覆盖 ${version} 的比较子（应补 ^${tupleOf(version)}…）：${range}`,
      )
    }
  })
}

test('package-lock.json 根条目的 engines 与 package.json 完全一致', () => {
  assert.deepEqual(
    lock.packages?.['']?.engines,
    manifest.engines,
    'engines 只改一处：CI 用 npm ci，lock 根条目才是安装期生效的那份',
  )
})

// engines.dsh 是新核心（0.2.3-alpha.2 起）判定插件兼容性的**首选**字段：宿主先读它，
// 只有它未声明才回落到逐个 peer。因此它必须与 dsh peer 范围**逐字一致**，并覆盖窗口的
// 每一个受支持宿主版本（含预发布 —— 宿主求值带 includePrerelease），窗口外的明确判负。
test('engines.dsh 与 dsh peer 范围逐字一致，且覆盖全部窗口内宿主', (t) => {
  const range = manifest.engines?.dsh
  assert.equal(typeof range, 'string', 'package.json 必须声明 engines.dsh：新核心先读它、之后才看 peer')
  assert.ok(range.trim() !== '', 'engines.dsh 不能是空串（宿主把空串判为不满足）')
  assert.equal(
    range,
    manifest.peerDependencies['@deepseek-ai/dsh'],
    `engines.dsh 必须与 dsh peer 范围完全一致（实际 engines=${range} peer=${manifest.peerDependencies['@deepseek-ai/dsh']}）`,
  )
  if (semver === undefined) {
    t.diagnostic('仓库里没有 semver，跳过 engines.dsh 的真实求值')
    return
  }
  for (const version of SUPPORTED_HOST_VERSIONS['@deepseek-ai/dsh']) {
    assert.equal(
      semver.satisfies(version, range, { includePrerelease: true }),
      true,
      `engines.dsh 覆盖不到 ${version}：${range}（该宿主上插件会被拒载）`,
    )
  }
  for (const version of OUT_OF_WINDOW) {
    assert.equal(
      semver.satisfies(version, range, { includePrerelease: true }),
      false,
      `engines.dsh 不应覆盖窗口外的 ${version}：${range}`,
    )
  }
})

test('semver 可用时对每个受支持宿主版本做真实 satisfies', (t) => {
  if (semver === undefined) {
    // 不静默通过：明确说明这一层没跑，且上面的窗口/比较子断言已经覆盖了同一条件。
    t.diagnostic('仓库里没有 semver，跳过真实求值（窗口/比较子断言已覆盖同一条件）')
    return
  }
  for (const [name, versions] of Object.entries(SUPPORTED_HOST_VERSIONS)) {
    const range = manifest.peerDependencies[name]
    // 窗口包带 includePrerelease（与 verify:host 及宿主 engines 求值一致）；比较子包裸求值。
    const options = WINDOW_PACKAGES.includes(name) ? { includePrerelease: true } : undefined
    for (const version of versions) {
      assert.equal(
        semver.satisfies(version, range, options),
        true,
        `${name}@${version} 不满足声明的范围：${range}`,
      )
    }
  }
})
