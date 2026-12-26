/**
 * Host half of the software URL registry bundle.
 *
 * Contributes a system-prompt section listing the official addresses of common
 * programming tools, and one agent tool that maintains the same registry. The
 * registry is the plugin's own `entries` config field, so the settings page and
 * the agent tool write one value and the prompt section picks it up.
 */

/** Cordis plugin name used by loader diagnostics. */
export const name = 'software-urls'

/** The prompt registry the section reads and the tool writes. */
export const inject = ['systemPrompt', 'tools']

/** Stable, namespaced prompt-section name. */
const SECTION_NAME = 'software-urls:registry'

/** 默认地址表：常用语言包管理器与软件安装工具，version 为本机实测版本（空表示未安装或未确认）。 */
const DEFAULT_ENTRIES = [
  { name: 'Python', version: '', url: 'https://www.python.org/' },
  { name: 'pip', version: '', url: 'https://pypi.org/project/pip/' },
  { name: 'PyPI', version: '', url: 'https://pypi.org/' },
  { name: 'uv', version: '', url: 'https://docs.astral.sh/uv/' },
  { name: 'Poetry', version: '', url: 'https://python-poetry.org/' },
  { name: 'Conda', version: '', url: 'https://docs.conda.io/' },
  { name: 'Node.js', version: '26.13.1', url: 'https://nodejs.org/' },
  { name: 'npm', version: '11.20.0', url: 'https://www.npmjs.com/' },
  { name: 'pnpm', version: '12.18.0', url: 'https://pnpm.io/' },
  { name: 'Yarn', version: '', url: 'https://yarnpkg.com/' },
  { name: 'Rust', version: '', url: 'https://www.rust-lang.org/' },
  { name: 'Cargo', version: '', url: 'https://crates.io/' },
  { name: 'rustup', version: '', url: 'https://rustup.rs/' },
  { name: 'MinGW-w64 GCC', version: '16.2.0', url: 'https://www.mingw-w64.org/' },
  { name: 'MinGW-w64 G++', version: '16.2.0', url: 'https://www.mingw-w64.org/' },
  { name: 'vcpkg', version: '', url: 'https://vcpkg.io/' },
  { name: 'Conan', version: '', url: 'https://conan.io/' },
  { name: 'CMake', version: '', url: 'https://cmake.org/' },
  { name: 'WinGet', version: '1.30.320', url: 'https://learn.microsoft.com/windows/package-manager/winget/' },
  { name: 'Scoop', version: '0.6.0', url: 'https://scoop.sh/' },
  { name: 'Chocolatey', version: '2.7.5.0', url: 'https://chocolatey.org/' },
  { name: 'UniGetUI', version: '2026.3.6', url: 'https://www.marticliment.com/unigetui/' },
  { name: 'Git', version: '2.56.1', url: 'https://git-scm.com/' },
  { name: 'GitHub CLI', version: '2.105.0', url: 'https://cli.github.com/' },
  { name: 'Liberica JDK 21', version: '21.0.13.10005', url: 'https://bell-sw.com/' },
  { name: '7-Zip', version: '26.06', url: 'https://www.7-zip.org/' },
  { name: 'aria2', version: '1.37.0-1', url: 'https://aria2.github.io/' },
  { name: 'Docker', version: '', url: 'https://www.docker.com/' },
  { name: 'Go', version: '', url: 'https://go.dev/' },
  { name: 'Maven', version: '', url: 'https://maven.apache.org/' },
  { name: 'Gradle', version: '', url: 'https://gradle.org/' },
]

// 轻量配置元信息：由宿主按 schema 暴露可编辑字段。
// 不 import 宿主内置包，避免仓库/link 安装时 Node 解析失败。
export const Config = {
  entries: {
    type: 'array',
    default: () => DEFAULT_ENTRIES,
    volatile: true,
    items: { type: 'object', properties: { name: { type: 'string' }, url: { type: 'string' }, version: { type: 'string' } } },
  },
}

/**
 * 读取当前地址表。volatile 字段在 Cordis 中是带 get() 的引用对象。
 * @param config - 插件配置。
 * @returns 当前条目数组。
 */
function readEntries(config) {
  const raw = config.entries
  const value = raw && typeof raw.get === 'function' ? raw.get() : raw
  return Array.isArray(value) ? value : DEFAULT_ENTRIES
}

/**
 * Render the registry as the prompt section text.
 * @param entries - the current registry entries.
 * @returns the section text, or an empty string when there are no entries.
 */
function renderSection(entries) {
  if (!entries || entries.length === 0) return ''
  const lines = entries.map(entry => entry.version
    ? `- ${entry.name} ${entry.version}: ${entry.url}`
    : `- ${entry.name}: ${entry.url}`)
  return ['常用编程软件及其官方地址：', ...lines].join('\n')
}

/**
 * Register the prompt section and the agent tool.
 * @param ctx - plugin context carrying the prompt registry and the tool registry.
 * @param config - the plugin's resolved configuration.
 */
export function apply(ctx, config) {
  ctx.systemPrompt.section({
    name: SECTION_NAME,
    order: ctx.systemPrompt.getSectionOrder('TOOLS_SDK'),
    text: () => renderSection(readEntries(config)),
    interpolate: false,
    replacement: '编程软件地址表已更新。',
    retirement: '编程软件地址表已不再适用。',
  })

  ctx.tools.register(defineSoftwareUrlsTool(ctx, config))
}

/**
 * Build the `software_urls` tool definition.
 * @param ctx - plugin context, used to reach the configuration editor.
 * @param config - the plugin's resolved configuration.
 * @returns the tool definition to register.
 */
function defineSoftwareUrlsTool(ctx, config) {
  return {
    name: 'software_urls',
    description:
      '查看、新增、修改或删除常用编程软件地址表。地址表由本插件写入系统提示词，供智能体参考。',
    parameters: {
      type: 'object',
      required: ['action'],
      properties: {
        action: {
          type: 'string',
          enum: ['list', 'add', 'update', 'remove'],
          description: '要执行的操作：list 查看、add 新增、update 修改、remove 删除。',
        },
        name: {
          type: 'string',
          description: '软件名称；新增、修改、删除时必填，修改和删除时按此名称定位条目。',
        },
        url: {
          type: 'string',
          description: '官方地址；新增时必填，修改时作为新地址写入。',
        },
        version: {
          type: 'string',
          description: '可选的软件版本号；新增时记录，修改时若提供则一并更新。',
        },
      },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args, exec) {
      const entries = readEntries(config).slice()
      const format = list => list.length === 0
        ? '编程软件地址表为空。'
        : list.map(item => item.version
          ? `- ${item.name} ${item.version}: ${item.url}`
          : `- ${item.name}: ${item.url}`).join('\n')
      const { action } = args

      if (action === 'list') return format(entries)

      if (action === 'add') {
        const { name, url } = args
        if (entries.some(entry => entry.name === name)) {
          return `已存在名为「${name}」的条目；如需修改请使用 update 操作。`
        }
        entries.push({ name, url, version: args.version ?? '' })
      } else if (action === 'update') {
        const { name, url } = args
        const target = entries.find(entry => entry.name === name)
        if (target === undefined) {
          return `不存在名为「${name}」的条目；如需新增请使用 add 操作。`
        }
        target.url = url
        if (args.version !== undefined) target.version = args.version
      } else if (action === 'remove') {
        const { name } = args
        const index = entries.findIndex(entry => entry.name === name)
        if (index === -1) {
          return `不存在名为「${name}」的条目，无法删除。`
        }
        entries.splice(index, 1)
      }

      const saved = await saveEntries(ctx, entries)
      if (!saved) {
        return '修改未保存：当前 profile 没有配置编辑器。'
      }
      return format(entries)
    },
  }
}

/**
 * Persist a registry change through the profile's configuration editor.
 * @param ctx - plugin context.
 * @param entries - the complete registry to store.
 * @returns whether the write was accepted.
 */
async function saveEntries(ctx, entries) {
  const entry = ctx.fiber.entry
  if (entry === undefined) return false
  const editor = ctx.get('configEditor')
  if (editor === undefined) return false
  try {
    await editor.edit(entry, () => ({ entries }))
    const field = config.entries
    if (field && typeof field.set === 'function') field.set(entries)
    else config.entries = entries
    return true
  } catch {
    return false
  }
}
