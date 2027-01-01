import { mount } from './core/singularity.js'

const root = document.querySelector('#acl-core-search')
const shell = root.closest('.singularity-shell')
const data = window.SINGULARITY_DATA || {}

function url(params) {
  return '/?' + new URLSearchParams(Object.entries(params).filter(([, value]) => value != null && value !== ''))
}

function routes(item) {
  const { vendor, config, value } = item
  if (!vendor || !config) return []
  const context = item.type === 'context'
  const scope = { vendor, config }
  const actions = [
    { id: 'inspect', label: context ? 'Open configuration' : 'Inspect object',
      href: url(context ? { tab: 'config', ...scope } : { tab: 'rules', mode: 'inspect', ...scope, inspect: value }) }
  ]
  if (!context && value) {
    actions.push({ id: 'compare', label: 'Compare', href: url({ tab: 'rules', mode: 'compare', ...scope, old: value }) })
    if (item.capabilities?.packet !== false) {
      actions.push({ id: 'packet', label: 'Check packet', href: url({ tab: 'packet', ...scope, pkt_src: value }) })
    }
  }
  actions.push({ id: 'find', label: 'Search configuration',
    href: url({ tab: 'find', ...scope, ...(!context && value ? { find: value } : {}) }) })
  return actions
}

const provider = {
  hint: 'Search objects, addresses or configurations.',
  async search(query, signal) {
    const params = new URLSearchParams({
      vendor: 'all', version: 'auto', q: query,
      mode: data.defaultMode || 'fuzzy', limit: String(data.searchLimit || 12)
    })
    const response = await fetch('/api/objects?' + params, { signal })
    if (!response.ok) throw new Error('Search failed')
    const payload = await response.json()
    const ranked = window.aclRankSuggestions ? window.aclRankSuggestions(payload.items || []) : payload.items || []
    return ranked.map((item, index) => ({
      ...item, id: JSON.stringify([item.vendor, item.config, item.type, item.value, index]),
      label: item.label || item.value || item.config,
      context: [item.type, item.context || item.config, item.addresses?.[0]].filter(Boolean).join(' · '),
      actions: [...routes(item), { id: 'copy', label: 'Copy name' }]
    }))
  },
  async run(item, actionId, signal) {
    if (signal.aborted) return ''
    if (actionId === 'copy') {
      await navigator.clipboard.writeText(item.value || item.label)
      return { text: 'Copied to clipboard.' }
    }
    const route = item.actions.find(action => action.id === actionId)
    return { text: 'Open ' + route.label, href: route.href }
  }
}

mount(root, provider, {
  label: 'Search ACL objects',
  renderOutput(value, { document: doc }) {
    if (!value.href) return value.text
    const link = doc.createElement('a')
    link.href = value.href
    link.target = '_blank'
    link.rel = 'noopener'
    link.textContent = value.text
    return link
  }
})

new MutationObserver(() => {
  shell.dataset.stage = root.dataset.stage === 'idle' ? 'idle'
    : root.dataset.stage === 'searching' ? 'searching' : 'selected'
}).observe(root, { attributes: true, attributeFilter: ['data-stage'] })
