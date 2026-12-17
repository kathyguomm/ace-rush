import zh from '../../locales/zh.json' with { type: 'json' }
import en from '../../locales/en.json' with { type: 'json' }
import ja from '../../locales/ja.json' with { type: 'json' }
const dictionaries = [zh, en, ja]
const languages = ['zh-CN', 'en', 'ja']
const language = { locale: 0 }
const dictionary = () => dictionaries[language.locale]
const tr = (key, ...args) => dictionary()[key].replace(/\{(\d+)\}/g, (_, i) => args[i])
export { tr, languages, language, dictionary }
