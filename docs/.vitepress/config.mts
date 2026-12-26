import { defineConfig, type HeadConfig } from 'vitepress'
import { buildAgentMarkdown } from './agent-md.mjs'

// Served under the app's own origin: a Workers Route sends unibooks.app/about*
// to this Worker (wrangler.jsonc). `base` prefixes every asset and link, and
// outDir puts the files under about/ so the Worker finds them at the same path.
const SITE_ORIGIN = 'https://unibooks.app/about'
const APP_ORIGIN = 'https://unibooks.app'

// The app's full mark (client/public/icons/logo-mark*.svg in CycleUni/UniBooks),
// beside the title in the nav and as the home hero's image.
const LOGO = { light: '/mark.svg', dark: '/mark-dark.svg', alt: '' }

// This site is the help centre for unibooks.app, not the product. Its titles
// say so, its home pages stay out of the index (see their frontmatter) and
// every page names the app's Organization as publisher, so a search for the
// brand lands on the app rather than here.
function pageUrl(relativePath: string): string {
  const path = relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
  return `${SITE_ORIGIN}/${path}`
}

// For AI agents: this page in Markdown, and the index of them all (buildEnd below writes both).
function agentLinks(relativePath: string): HeadConfig[] {
  if (relativePath === '404.md') return []
  const index = relativePath.startsWith('en/') ? '/about/en/llms.txt' : '/about/llms.txt'
  return [
    ['link', { rel: 'alternate', type: 'text/markdown', href: `${SITE_ORIGIN}/${relativePath}` }],
    ['link', { rel: 'describedby', type: 'text/plain', href: index }]
  ]
}

// The pages beside the guides sit at the top of each language, so each one
// needs its own sidebar key.
const aboutPages = ['us', 'team', 'faq', 'terms', 'privacy']
function sidebarFor<T>(items: T, prefix: string): Record<string, T> {
  return Object.fromEntries(aboutPages.map((page) => [`${prefix}/${page}`, items]))
}

const guideSidebar = [
  {
    text: '使用指南',
    items: [
      { text: '新手上路', link: '/guide/getting-started' },
      { text: '搜尋書籍', link: '/guide/search' },
      { text: '刊登賣書', link: '/guide/listing' },
      { text: '交易流程', link: '/guide/transactions' },
      { text: '到貨通知', link: '/guide/waitlist' }
    ]
  }
]

const guideSidebarEn = [
  {
    text: 'User Guide',
    items: [
      { text: 'Getting Started', link: '/en/guide/getting-started' },
      { text: 'Finding a Book', link: '/en/guide/search' },
      { text: 'Selling a Book', link: '/en/guide/listing' },
      { text: 'Trading', link: '/en/guide/transactions' },
      { text: 'Book Requests', link: '/en/guide/waitlist' }
    ]
  }
]

const aboutSidebar = [
  {
    text: '關於',
    items: [
      { text: '關於我們', link: '/us' },
      { text: '團隊成員', link: '/team' },
      { text: '常見問題', link: '/faq' },
      { text: '服務條款', link: '/terms' },
      { text: '隱私權聲明', link: '/privacy' }
    ]
  }
]

const aboutSidebarEn = [
  {
    text: 'About',
    items: [
      { text: 'About Us', link: '/en/us' },
      { text: 'The Team', link: '/en/team' },
      { text: 'FAQ', link: '/en/faq' },
      { text: 'Terms of Service', link: '/en/terms' },
      { text: 'Privacy Policy', link: '/en/privacy' }
    ]
  }
]

// ?theme=light|dark is the app's own appearance: stored where VitePress keeps
// the reader's choice (its dark-mode check reads it in a build) and applied at
// once, since the dev server adds head scripts only after the theme has read
// the old value.
const EMBED_SCRIPT = `try {
  const query = new URLSearchParams(location.search)
  if (query.has('embed')) sessionStorage.setItem('ub-embed', '1')
  if (sessionStorage.getItem('ub-embed')) {
    document.documentElement.classList.add('embed')
    // A link to another page is a real navigation, not the router's in-page
    // swap, so the app sees it and opens it in a page (or browser) of its own.
    // In the web app's iframe it is posted to the app instead, which does the
    // same. Anchors within this page still scroll here. The router also listens on
    // window in capture and may run first (the dev server adds this script
    // late) and push the new path, so compare with the path this page loaded at.
    const here = location.pathname
    window.addEventListener('click', (e) => {
      const a = e.target instanceof Element && e.target.closest('a[href]')
      if (!a || e.button !== 0) return
      const to = new URL(a.href, location.href)
      if (to.origin === location.origin && to.pathname === here) return
      e.preventDefault()
      e.stopImmediatePropagation()
      // The router got there first and swapped this page: swap it back.
      if (location.pathname !== here) history.back()
      if (window.parent !== window) window.parent.postMessage({ type: 'uc-link', href: to.href }, '*')
      else location.href = to.href
    }, true)
    // The web app cannot read a framed page's title ("Page | Site"): send it.
    if (window.parent !== window) {
      window.addEventListener('load', () => {
        window.parent.postMessage({ type: 'uc-title', title: document.title.split(' | ')[0].trim() }, '*')
      })
    }
  }
  const theme = query.get('theme')
  if (theme === 'light' || theme === 'dark') {
    localStorage.setItem('vitepress-theme-appearance', theme)
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }
} catch {}`

// The sidebar's groups, as the index for AI agents lists them.
const indexGroups = (groups: { text: string; items: { link: string }[] }[]) =>
  groups.map(({ text, items }) => ({ title: text, pages: items.map(({ link }) => link.replace(/^\/(en\/)?/, '')) }))

export default defineConfig({
  title: 'UniBooks 說明中心',
  titleTemplate: ':title | UniBooks 說明中心',
  description: 'UniBooks 使用指南、常見問題、服務條款與隱私權聲明',
  cleanUrls: true,
  base: '/about/',
  outDir: '.vitepress/dist/about',

  // Served by the app, so the two sites share one set of icons.
  head: [
    ['script', {}, EMBED_SCRIPT],
    ['link', { rel: 'icon', href: `${APP_ORIGIN}/favicon.ico`, sizes: '48x48' }],
    ['link', { rel: 'icon', type: 'image/png', sizes: '48x48', href: `${APP_ORIGIN}/icons/favicon-48x48.png` }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${APP_ORIGIN}/icons/favicon.svg` }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: `${APP_ORIGIN}/apple-touch-icon.png` }],
    // Same fonts as the app (client/src/index.html): the large CJK families
    // only above 901px, so phones keep their system fonts.
    ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&family=Noto+Serif+TC:wght@700&display=swap', media: '(min-width: 901px)' }],
    ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&text=UniBooks&display=swap' }]
  ],

  sitemap: {
    hostname: `${SITE_ORIGIN}/`,
    // The home pages are noindex; listing them would contradict that.
    transformItems: (items) => items.filter((item) => item.url !== '' && item.url !== 'en/')
  },

  transformHead({ pageData, title, description }) {
    const url = pageUrl(pageData.relativePath)
    const ldJson = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: title,
      description,
      url,
      isPartOf: { '@type': 'WebSite', name: 'UniBooks 說明中心', url: `${SITE_ORIGIN}/` },
      publisher: { '@type': 'Organization', '@id': `${APP_ORIGIN}/#organization`, name: 'UniBooks', url: `${APP_ORIGIN}/` },
      about: { '@id': `${APP_ORIGIN}/#organization` }
    }
    return [
      ['link', { rel: 'canonical', href: url }],
      ...agentLinks(pageData.relativePath),
      ['script', { type: 'application/ld+json' }, JSON.stringify(ldJson).replace(/</g, '\\u003c')]
    ]
  },

  // After the pages are written: a .md beside every .html and an llms.txt per language, for AI agents (agent-md.mjs). A page
  // that is in no sidebar group is listed under 其他 / More. A page that cannot be turned into Markdown fails the build.
  buildEnd({ outDir }) {
    buildAgentMarkdown({
      dir: outDir,
      site: `${SITE_ORIGIN}/`,
      languages: [
        {
          prefix: '',
          lang: 'zh-Hant-TW',
          title: 'UniBooks 說明中心',
          summary: 'UniBooks 使用指南、常見問題、服務條款與隱私權聲明',
          notes: [`這份目錄給 AI 工具讀。每一頁都有 Markdown 版，文字與網頁相同；網址去掉結尾的 \`.md\` 就是網頁。English: [llms.txt](${SITE_ORIGIN}/en/llms.txt)`],
          home: '首頁',
          more: '其他',
          groups: indexGroups([...guideSidebar, ...aboutSidebar]),
          descriptions: { terms: 'UniBooks 服務條款全文' },
          links: [{
            title: '相關網站',
            items: [
              { text: 'UniBooks', href: 'https://unibooks.app/', note: '平台本身' },
              { text: 'CycleUni 官網', href: 'https://cycleuni.com/llms.txt', note: 'CycleUni 與所有產品的介紹' },
              { text: 'UniCou 說明中心', href: 'https://unicou.app/about/llms.txt', note: '課堂即時互動平台' }
            ]
          }]
        },
        {
          prefix: 'en/',
          lang: 'en',
          title: 'UniBooks Help Center',
          summary: 'UniBooks user guide, FAQ, terms of service and privacy policy',
          notes: [`This index is for AI tools. Every page has a Markdown version with the same words; leave off the \`.md\` at the end of the address for the web page. 繁體中文: [llms.txt](${SITE_ORIGIN}/llms.txt)`],
          home: 'Home',
          more: 'More',
          groups: indexGroups([...guideSidebarEn, ...aboutSidebarEn]),
          descriptions: { terms: 'The full UniBooks terms of service' },
          links: [{
            title: 'Related sites',
            items: [
              { text: 'UniBooks', href: 'https://unibooks.app/', note: 'the platform itself' },
              { text: 'CycleUni', href: 'https://cycleuni.com/en/llms.txt', note: 'about CycleUni and all its products' },
              { text: 'UniCou help centre', href: 'https://unicou.app/about/en/llms.txt', note: 'live class interaction platform' }
            ]
          }]
        }
      ]
    })
  },

  locales: {
    root: {
      label: '中文 (繁體)',
      lang: 'zh-TW',
      title: 'UniBooks 說明中心',
      titleTemplate: ':title | UniBooks 說明中心',
      description: 'UniBooks 使用指南、常見問題、服務條款與隱私權聲明',
      themeConfig: {
        logo: LOGO,
        nav: [
          { text: '首頁', link: '/' },
          {
            text: '使用指南',
            items: [
              { text: '新手上路', link: '/guide/getting-started' },
              { text: '搜尋書籍', link: '/guide/search' },
              { text: '刊登賣書', link: '/guide/listing' },
              { text: '交易流程', link: '/guide/transactions' },
              { text: '到貨通知', link: '/guide/waitlist' }
            ]
          },
          {
            text: '關於',
            items: [
              { text: '關於我們', link: '/us' },
              { text: '團隊成員', link: '/team' },
              { text: '常見問題', link: '/faq' },
              { text: '服務條款', link: '/terms' },
              { text: '隱私權聲明', link: '/privacy' }
            ]
          },
          { text: '前往 UniBooks', link: `${APP_ORIGIN}/`, target: '_self' }
        ],

        sidebar: {
          '/guide/': guideSidebar,
          ...sidebarFor(aboutSidebar, '')
        },

        search: {
          provider: 'local',
          options: {
            translations: {
              button: {
                buttonText: '搜尋文件',
                buttonAriaLabel: '搜尋文件'
              },
              modal: {
                displayDetails: '顯示詳細列表',
                resetButtonTitle: '清除搜尋',
                backButtonTitle: '關閉搜尋',
                noResultsText: '無相關結果',
                footer: {
                  selectText: '選擇',
                  navigateText: '切換',
                  closeText: '關閉'
                }
              }
            }
          }
        },

        socialLinks: [
          { icon: 'github', link: 'https://github.com/CycleUni' }
        ],

        footer: {
          message: '© 2026 CycleUni. All rights reserved.<br><a href="/about/privacy">隱私權聲明</a> · <a href="/about/terms">服務條款</a>',
        },

        returnToTopLabel: '回到頂部',
        sidebarMenuLabel: '目錄',
        darkModeSwitchLabel: '外觀',
        lightModeSwitchTitle: '切換至亮色模式',
        darkModeSwitchTitle: '切換至暗色模式'
      }
    },
    en: {
      label: 'English',
      lang: 'en-US',
      link: '/en/',
      title: 'UniBooks Help Center',
      titleTemplate: ':title | UniBooks Help Center',
      description: 'UniBooks user guide, FAQ, terms of service and privacy policy',
      themeConfig: {
        logo: LOGO,
        nav: [
          { text: 'Home', link: '/en/' },
          {
            text: 'User Guide',
            items: [
              { text: 'Getting Started', link: '/en/guide/getting-started' },
              { text: 'Finding a Book', link: '/en/guide/search' },
              { text: 'Selling a Book', link: '/en/guide/listing' },
              { text: 'Trading', link: '/en/guide/transactions' },
              { text: 'Book Requests', link: '/en/guide/waitlist' }
            ]
          },
          {
            text: 'About',
            items: [
              { text: 'About Us', link: '/en/us' },
              { text: 'The Team', link: '/en/team' },
              { text: 'FAQ', link: '/en/faq' },
              { text: 'Terms of Service', link: '/en/terms' },
              { text: 'Privacy', link: '/en/privacy' }
            ]
          },
          { text: 'Open UniBooks', link: `${APP_ORIGIN}/`, target: '_self' }
        ],

        sidebar: {
          '/en/guide/': guideSidebarEn,
          ...sidebarFor(aboutSidebarEn, '/en')
        },

        socialLinks: [
          { icon: 'github', link: 'https://github.com/CycleUni' }
        ],

        footer: {
          message: '© 2026 CycleUni. All rights reserved.<br><a href="/about/en/privacy">Privacy Policy</a> · <a href="/about/en/terms">Terms of Service</a>',
        }
      }
    }
  }
})