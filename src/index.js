import './index.css'
import { initInternshipsPage } from './javascript/internships.js'
import InternshipDetail from './javascript/internship-detail.js'
import art_portfolio from './images/interships/portfolio.png'
import art_hr from './images/interships/hr.png'
import art_test from './images/interships/test.png'
import art_team from './images/interships/team.png'
import art_offer from './images/interships/offer.png'
import art_logic from './images/interships/logic.png'
import art_product from './images/interships/product.png'
import art_system from './images/interships/system.png'
import art_arguments from './images/interships/arguments.png'

const insightArt = { portfolio: art_portfolio, hr: art_hr, test: art_test, team: art_team, offer: art_offer, logic: art_logic, product: art_product, system: art_system, arguments: art_arguments }

// Метаданные двух стажировок из исходных страниц Growy.
// Для новых стажировок используем поля API, если они появятся,
// а не присваиваем неизвестные навыки автоматически.
function internshipKey(internship) {
  const title = String(internship.title || '')
  if (internship.company_name === 'Авито' && title.includes('Design Bootcamp')) return 'avito'
  if (internship.company_name === 'Яндекс' && title.includes('Поиск')) return 'yandex'
  return null
}

const editorialMetadata = {
  avito: {
    design: 'Продуктовый',
    skills: ['Типографика', 'Композиция и сетки', 'UX-исследования',
      'Проектирование пользовательских сценариев', 'Прототипирование',
      'Дизайн-системы', 'Вёрстка']
  },
  yandex: {
    design: 'Продуктовый',
    skills: ['Figma', 'Типографика', 'Композиция и сетки', 'UX-исследования',
      'Проектирование пользовательских сценариев', 'Прототипирование', 'Дизайн-системы']
  }
}

function getMetadata(internship) {
  const known = editorialMetadata[internshipKey(internship)] || {}
  return {
    design: internship.design || known.design || '',
    skills: Array.isArray(internship.skills) ? internship.skills : (known.skills || []),
    format: internship.format === 'Офис' ? 'В офисе' : (internship.format || '')
  }
}

function getSalary(internship) {
  const text = String(internship.salary || '').trim()
  if (!text || /не указан[ао]?|неизвестно/i.test(text)) {
    return { status: 'not_specified', amount: '' }
  }
  if (/без оплаты|неоплачива|бесплатн/i.test(text)) {
    return { status: 'unpaid', amount: '' }
  }
  // В исходной базе зарплата хранится текстом, например «До 80 000 ₽».
  // Пороги сравниваются с верхней указанной суммой, не с гарантированным доходом.
  const numbers = [...text.matchAll(/\d[\d\s\u00a0\u202f]*/g)]
    .map((match) => Number(match[0].replace(/\s/g, '')))
    .filter((amount) => Number.isFinite(amount) && amount > 0)
  const amount = /₽|руб/i.test(text) && numbers.length ? Math.max(...numbers) : ''
  return { status: amount !== '' || /оплачиваем/i.test(text) ? 'paid' : 'specified', amount }
}

function makeElement(tag, className, text) {
  const element = document.createElement(tag)
  if (className) element.classList.add(className)
  if (text !== undefined) element.textContent = text
  return element
}

function createInternshipCard(internship) {
  const metadata = getMetadata(internship)
  const salary = getSalary(internship)
  const card = makeElement('article', 'internships-card')
  Object.assign(card.dataset, {
    vacancy: '', vacancyId: String(internship.id),
    company: internship.company_name || '', title: internship.title || '',
    design: metadata.design, format: metadata.format,
    city: internship.location || '', skills: metadata.skills.join('|'),
    salaryStatus: salary.status, salaryAmount: String(salary.amount)
  })

  const cardTop = makeElement('div', 'internships-card-top')
  const company = makeElement('div', 'internships-card-company')
  const companyDot = makeElement('span', 'internships-company-dot')
  const companyColors = { 'Авито': '#9e9e9e', 'Яндекс': '#91d77c' }
  companyDot.style.setProperty('--company-dot', companyColors[internship.company_name] || '#9e9e9e')
  company.append(companyDot, makeElement('span', '', internship.company_name || 'Компания не указана'))
  cardTop.appendChild(company)

  const title = makeElement('h3', 'internships-card-title')
  const link = makeElement('a', 'internships-card-link', internship.title || 'Стажировка')
  link.href = './internship.html?' + new URLSearchParams({ id: String(internship.id) })
  title.appendChild(link)

  const meta = makeElement('p', 'internships-card-meta', [
    internship.location, metadata.design && `${metadata.design} дизайн`, metadata.format
  ].filter(Boolean).join(' • '))
  card.append(cardTop, title, meta)
  return card
}

async function getInternships(url) {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const data = await response.json()
  if (!Array.isArray(data)) throw new Error('API должно вернуть массив стажировок')
  console.log(data)
  return data
}

async function fetchAndShowInternships() {
  const root = document.getElementById('root')
  const { url } = root.dataset
  try {
    const data = await getInternships(url)
    root.replaceChildren()
    data.forEach((internship) => root.appendChild(createInternshipCard(internship)))
    // В оригинальном Rails фильтры запускаются после того, как карточки
    // созданы сервером. В MiniApp ждём, пока их создаст JavaScript.
    initInternshipsPage()
  } catch (error) {
    console.error(error)
    root.textContent = 'Не удалось загрузить стажировки. Проверьте, запущен ли Rails.'
  }
}

function displayDeadline(value) {
  if (!value) return ''
  const parts = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return parts ? `${parts[3]}.${parts[2]}.${parts[1]}` : String(value)
}

async function fetchAndShowInternship() {
  const root = document.getElementById('detail-root')
  const { url } = root.dataset
  const params = new URLSearchParams(window.location.search)
  const status = root.querySelector('[data-detail-status]')
  const back = root.querySelector('.growy-detail-back')
  // Возвращаем именно в каталог с выбранными фильтрами, не на внешний адрес.
  const backQuery = params.get('back') || ''
  if (backQuery.startsWith('?')) back.href = './index.html?' + new URLSearchParams(backQuery).toString()
  try {
    const data = await getInternships(url)
    const internship = data.find((item) => String(item.id) === params.get('id'))
    if (!internship) {
      status.textContent = 'Стажировка не найдена'
      return
    }
    const metadata = getMetadata(internship)
    const key = internshipKey(internship)
    const set = (selector, value) => { root.querySelector(selector).textContent = value || '' }
    set('[data-detail-company]', internship.company_name)
    set('[data-detail-title]', internship.title)
    set('[data-detail-meta]', [internship.location, metadata.design && `${metadata.design} дизайн`, metadata.format].filter(Boolean).join(' • '))
    set('[data-detail-conditions]', [internship.salary, internship.deadline && `Дедлайн: ${displayDeadline(internship.deadline)}`].filter(Boolean).join(' • '))
    set('[data-detail-description]', internship.description)
    root.querySelector('[data-detail-description]').hidden = !internship.description
    root.querySelector('[data-detail-conditions]').hidden = !internship.salary && !internship.deadline
    document.title = `${internship.title || 'Стажировка'} — you at`

    const apply = root.querySelector('[data-apply]')
    try {
      const target = new URL(internship.source_url)
      if (['http:', 'https:'].includes(target.protocol)) {
        apply.href = target.href
        apply.hidden = false
      }
    } catch (_) { /* Нет корректной ссылки — кнопку не показываем. */ }

    if (key) {
      const description = document.getElementById(`${key}-description`)
      const insights = document.getElementById(`${key}-insights`)
      root.querySelector('[data-editorial-description]').appendChild(description.content.cloneNode(true))
      const insightsRoot = root.querySelector('[data-insights]')
      insightsRoot.appendChild(insights.content.cloneNode(true))
      insightsRoot.querySelectorAll('[data-art]').forEach((image) => {
        image.src = insightArt[image.dataset.art]
      })
      root.dataset.internshipDetailCompanyValue = key
      root.querySelector('[data-insights-link]').hidden = false
      new InternshipDetail(root)
    }
    status.hidden = true
    root.querySelector('[data-detail-content]').hidden = false
  } catch (error) {
    console.error(error)
    status.textContent = 'Не удалось загрузить стажировку. Проверьте, запущен ли Rails.'
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const bodyClass = document.body.classList[0]
  if (bodyClass === 'index') fetchAndShowInternships()
  if (bodyClass === 'internship') fetchAndShowInternship()
})
