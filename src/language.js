export function selectLanguage(document, location) {
  // An explicit invitation language wins for this visit without overwriting preferences.
  const code = new URLSearchParams(location.search).get('lang')?.toLowerCase()
  let lang = code === 'zh' || code === 'zh-cn' ? 'zh-CN' : code
  if (!['zh-CN', 'en', 'ja'].includes(lang)) {
    try {
      lang = localStorage.getItem('ace-language')
    } catch {}
    if (!['zh-CN', 'en', 'ja'].includes(lang)) lang = 'zh-CN'
  }
  document.documentElement.lang = lang
  if (lang !== 'zh-CN') document.title = lang === 'en' ? 'ACE RUSH · AI rally' : 'ACE RUSH · AI 対戦'
}
