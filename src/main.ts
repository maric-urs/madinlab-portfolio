import './style.css'
import { initI18n, getIntroSlogan, t } from './i18n'
import { FORMSUBMIT_ENDPOINT, SITE_CONTACT_EMAIL } from './form-config'
import { SITE_PHONE_DISPLAY } from './legal-config'
import {
  formatSirenDisplay,
  formatSiretDisplay,
  LEGAL_HOST,
  LEGAL_PUBLISHER_ADDRESS,
  LEGAL_SIREN,
  LEGAL_SIRET,
} from './legal-config'
import { applySeoHead } from './seo'
import { initTextAnimations } from './text-animate'

function applyLegalStatic() {
  document.querySelectorAll<HTMLElement>('[data-legal="publisher-address"]').forEach((el) => {
    el.textContent = LEGAL_PUBLISHER_ADDRESS
  })
  document.querySelectorAll<HTMLElement>('[data-legal="host-name"]').forEach((el) => {
    el.textContent = LEGAL_HOST.name
  })
  document.querySelectorAll<HTMLElement>('[data-legal="host-address"]').forEach((el) => {
    el.textContent = LEGAL_HOST.address
  })
  document.querySelectorAll<HTMLAnchorElement>('[data-legal="host-url"]').forEach((el) => {
    el.href = LEGAL_HOST.website
    el.textContent = LEGAL_HOST.websiteLabel
  })
  document.querySelectorAll<HTMLElement>('[data-legal="siren"]').forEach((el) => {
    el.textContent = formatSirenDisplay(LEGAL_SIREN)
  })
  document.querySelectorAll<HTMLElement>('[data-legal="siret"]').forEach((el) => {
    if (LEGAL_SIRET) {
      el.textContent = formatSiretDisplay(LEGAL_SIRET)
      el.classList.remove('legal-facts__empty')
      el.removeAttribute('aria-label')
    } else {
      el.closest('.legal-facts__row--siret')?.setAttribute('hidden', '')
    }
  })
}

initI18n()
applyLegalStatic()
applySeoHead()
window.addEventListener('madinlab:lang', () => {
  applySeoHead()
  applyLegalStatic()
})

if (!window.location.hash) {
  history.scrollRestoration = 'manual'
  window.scrollTo(0, 0)
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

const INTRO_SEEN_KEY = 'madinlab-intro-seen'

document.querySelectorAll<HTMLAnchorElement>('[data-skip-intro]').forEach((link) => {
  link.addEventListener('click', () => {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1')
  })
})

function initIntroTypewriter() {
  const intro = document.querySelector<HTMLElement>('.intro')
  if (!intro) return

  if (sessionStorage.getItem(INTRO_SEEN_KEY) === '1' || window.location.hash) {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1')
    intro.remove()
    resumeBackgroundVideos()
    return
  }

  const typedEl = intro.querySelector<HTMLElement>('.intro__typed')
  const caret = intro.querySelector<HTMLElement>('.intro__caret')
  const fullText = getIntroSlogan()

  const dismissIntro = () => {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1')
    intro.remove()
    resumeBackgroundVideos()
  }

  const playExit = () => {
    intro.classList.add('intro--exit')
    intro.addEventListener(
      'animationend',
      (event) => {
        if (event.animationName === 'curtain') dismissIntro()
      },
      { once: true },
    )
    window.setTimeout(dismissIntro, 1200)
  }

  if (!typedEl) {
    playExit()
    return
  }

  if (reducedMotion) {
    typedEl.textContent = fullText
    caret?.classList.add('is-done')
    playExit()
    return
  }

  let index = 0
  const typeNext = () => {
    if (index >= fullText.length) {
      caret?.classList.add('is-done')
      window.setTimeout(playExit, 550)
      return
    }
    typedEl.textContent += fullText[index]
    index += 1
    window.setTimeout(typeNext, 52)
  }

  typeNext()
}

const backgroundVideoResume = new Set<() => void>()
let backgroundVideosArmed = false

function resumeBackgroundVideos() {
  backgroundVideosArmed = true
  backgroundVideoResume.forEach((attemptPlay) => attemptPlay())
}

function initAutoplayVideo(video: HTMLVideoElement) {
  video.muted = true
  video.defaultMuted = true
  video.playsInline = true
  video.setAttribute('muted', '')
  video.setAttribute('playsinline', '')
  video.setAttribute('webkit-playsinline', '')
  video.setAttribute('x5-playsinline', '')
  video.preload = 'none'

  let inView = false
  let sourceAttached = false

  const attemptPlay = () => {
    if (!backgroundVideosArmed || !inView || video.error) return
    video.muted = true
    if (!sourceAttached) {
      sourceAttached = true
      video.load()
    }
    const playPromise = video.play()
    if (playPromise !== undefined) {
      playPromise.catch(() => {})
    }
  }

  backgroundVideoResume.add(attemptPlay)

  video.addEventListener('loadedmetadata', attemptPlay)
  video.addEventListener('canplay', attemptPlay)

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && inView && video.paused) attemptPlay()
  })
  window.addEventListener('pageshow', () => {
    if (inView && video.paused) attemptPlay()
  })

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        inView = entry.isIntersecting
        if (entry.isIntersecting) {
          attemptPlay()
        } else {
          video.pause()
        }
      })
    },
    { threshold: 0.08, rootMargin: '80px 0px' },
  )
  observer.observe(video)
}

function wireHeroMediaReveal(video: HTMLVideoElement) {
  const shell = video.closest<HTMLElement>('.hero__aurora')
  if (!shell) return

  const reveal = () => {
    shell.classList.add('is-media-visible')
  }

  video.addEventListener('playing', reveal, { once: true })
  if (!video.paused && video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
    reveal()
  }
}

function wireBackgroundVideos() {
  if (reducedMotion) return
  document.querySelectorAll<HTMLVideoElement>('.hero__video, .contact__video').forEach((video) => {
    initAutoplayVideo(video)
    if (video.classList.contains('hero__video')) {
      wireHeroMediaReveal(video)
    }
  })
  const unlock = () => resumeBackgroundVideos()
  document.addEventListener('touchstart', unlock, { once: true, passive: true })
  document.addEventListener('pointerdown', unlock, { once: true, passive: true })
}

wireBackgroundVideos()
initIntroTypewriter()

const offres = document.querySelector('#offres')
const offresBits = offres?.querySelectorAll('.rate, .band__lead, .band__client-edit, .band__trust')

if (offresBits?.length) {
  if (reducedMotion) {
    offresBits.forEach((el) => el.classList.add('is-in'))
  } else {
    const reveal = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-in')
          reveal.unobserve(entry.target)
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' },
    )
    offresBits.forEach((el) => reveal.observe(el))
  }
}

const TOTAL_STEPS = 5

const wizardFailMessage = () =>
  t('wizard.fail', { email: SITE_CONTACT_EMAIL, phone: SITE_PHONE_DISPLAY })

type FormulaKey = 'starter' | 'dynamique' | 'ecommerce' | 'surmesure' | 'unsure'

const FORMULA_BY_PROJECT: Record<string, FormulaKey[] | 'all'> = {
  'Site vitrine': ['starter', 'unsure'],
  'Site avec réservation / RDV': ['dynamique', 'unsure'],
  'Boutique en ligne (e-commerce)': ['ecommerce', 'unsure'],
  'Application mobile / logiciel métier': ['surmesure', 'unsure'],
  'Refonte de site existant': 'all',
}

const FORMULA_HINT_KEYS: Record<string, string> = {
  'Site vitrine': 'hint.vitrine',
  'Site avec réservation / RDV': 'hint.rdv',
  'Boutique en ligne (e-commerce)': 'hint.shop',
  'Application mobile / logiciel métier': 'hint.app',
  'Refonte de site existant': 'hint.refonte',
}

const getFormulaHint = (project: string) => {
  const key = FORMULA_HINT_KEYS[project]
  return key ? t(key) : ''
}

function initDevisWizard() {
  const root = document.querySelector('#devis-wizard')
  const form = document.querySelector<HTMLFormElement>('#devis-form')
  if (!root || !form) return

  const steps = Array.from(form.querySelectorAll<HTMLElement>('.wizard-step'))
  const labelEl = root.querySelector<HTMLElement>('[data-wizard-step-label]')
  const progressEl = root.querySelector<HTMLElement>('[data-wizard-progress]')
  const progressBar = root.querySelector<HTMLElement>('.devis-wizard__progress')
  const btnPrev = form.querySelector<HTMLButtonElement>('[data-wizard-prev]')
  const btnNext = form.querySelector<HTMLButtonElement>('[data-wizard-next]')
  const btnSubmit = form.querySelector<HTMLButtonElement>('[data-wizard-submit]')
  const errorEl = form.querySelector<HTMLElement>('[data-wizard-error]')

  let step = 1
  let successPanel: HTMLElement | null = null

  const fillSuccessPanel = (panel: HTMLElement) => {
    panel.innerHTML = `
      <div class="devis-form__done-ring" aria-hidden="true"><span>✓</span></div>
      <h3 class="devis-form__done-title">${t('wizard.success.title')}</h3>
      <p class="devis-form__done-lead">${t('wizard.success.lead')}</p>
      <p class="devis-form__done-meta">${t('wizard.success.meta')}</p>
    `
  }

  const showSuccessPanel = () => {
    root.classList.add('devis-wizard--done')
    form.querySelector('.devis-form__nav')?.remove()
    form.querySelector('.devis-form__error')?.remove()
    form.querySelector('[data-wizard-success]')?.remove()
    steps.forEach((el) => {
      el.remove()
    })
    root.querySelector('.devis-wizard__head')?.remove()

    successPanel = document.createElement('div')
    successPanel.className = 'devis-form__done'
    successPanel.setAttribute('role', 'status')
    successPanel.setAttribute('aria-live', 'polite')
    fillSuccessPanel(successPanel)
    form.append(successPanel)
    root.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => {
      successPanel?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 120)
  }

  const formulaCards = Array.from(
    form.querySelectorAll<HTMLLabelElement>('.choice-card[data-formula-key]'),
  )
  const formulaHint = form.querySelector<HTMLElement>('[data-formula-hint]')

  const getProjectType = () => {
    const checked = form.querySelector<HTMLInputElement>('input[name="project_type"]:checked')
    return checked?.value ?? ''
  }

  const allowedFormulaKeys = (): Set<FormulaKey> | 'all' => {
    const project = getProjectType()
    const rule = FORMULA_BY_PROJECT[project]
    if (!rule) return 'all'
    if (rule === 'all') return 'all'
    return new Set(rule)
  }

  const syncFormulaOptions = () => {
    const allowed = allowedFormulaKeys()
    const project = getProjectType()

    formulaCards.forEach((card) => {
      const key = card.dataset.formulaKey as FormulaKey | undefined
      const input = card.querySelector<HTMLInputElement>('input[name="formula"]')
      if (!key || !input) return

      const ok = allowed === 'all' || allowed.has(key)
      input.disabled = !ok
      card.classList.toggle('choice-card--disabled', !ok)
      if (!ok && input.checked) {
        input.checked = false
      }
    })

    if (formulaHint) {
      const text = getFormulaHint(project)
      if (text && project) {
        formulaHint.textContent = text
        formulaHint.hidden = false
      } else {
        formulaHint.hidden = true
      }
    }

    updateSubmitState()
  }

  const isFormulaCompatible = (): boolean => {
    const checked = form.querySelector<HTMLInputElement>('input[name="formula"]:checked')
    if (!checked || checked.disabled) return false
    const card = checked.closest<HTMLLabelElement>('[data-formula-key]')
    const key = card?.dataset.formulaKey as FormulaKey | undefined
    if (!key) return false
    const allowed = allowedFormulaKeys()
    if (allowed === 'all') return true
    return allowed.has(key)
  }

  const consentRow = form.querySelector<HTMLElement>('.devis-form__consent')

  const showError = (msg: string) => {
    if (!errorEl) return
    errorEl.textContent = msg
    errorEl.hidden = !msg
    if (msg) {
      errorEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    }
  }

  const setConsentHighlight = (on: boolean) => {
    consentRow?.classList.toggle('devis-form__consent--missing', on)
  }

  const setStep = (next: number, scrollToWizard = false) => {
    step = next
    steps.forEach((el) => {
      const n = Number(el.dataset.step)
      const active = n === step
      el.classList.toggle('is-active', active)
      el.hidden = !active
    })
    labelEl!.textContent = t('wizard.step', { n: step, total: TOTAL_STEPS })
    progressEl!.style.width = `${(step / TOTAL_STEPS) * 100}%`
    progressBar?.setAttribute('aria-valuenow', String(step))
    btnPrev!.hidden = step <= 1
    btnNext!.hidden = step >= TOTAL_STEPS
    btnSubmit!.hidden = step !== TOTAL_STEPS
    showError('')
    if (step === 2) syncFormulaOptions()
    updateSubmitState()
    if (scrollToWizard) {
      root.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const stepFields = (n: number): HTMLElement => steps[n - 1]!

  const isStepValid = (n: number): boolean => {
    const panel = stepFields(n)
    const radioNames = new Set<string>()
    panel.querySelectorAll<HTMLInputElement>('input[type="radio"][required]').forEach((el) => {
      radioNames.add(el.name)
    })
    for (const name of radioNames) {
      const checked = form.querySelector<HTMLInputElement>(
        `input[type="radio"][name="${name}"]:checked`,
      )
      if (!checked) return false
    }
    const fields = panel.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      'input:not([type="radio"]):required, select[required], textarea[required]',
    )
    for (const el of Array.from(fields)) {
      if (!el.checkValidity()) return false
    }
    if (n === 2 && !isFormulaCompatible()) return false
    if (n === TOTAL_STEPS) {
      const consent = form.querySelector<HTMLInputElement>('input[name="consent_privacy"]:checked')
      if (!consent) return false
    }
    return true
  }

  const validateStep = (n: number): boolean => {
    if (isStepValid(n)) {
      showError('')
      setConsentHighlight(false)
      return true
    }
    const panel = stepFields(n)
    const missingRadio = Array.from(
      panel.querySelectorAll<HTMLInputElement>('input[type="radio"][required]'),
    ).some(
      (el) => !form.querySelector<HTMLInputElement>(`input[type="radio"][name="${el.name}"]:checked`),
    )
    if (missingRadio) {
      showError(t('wizard.err.option'))
      return false
    }
    if (n === 2 && !isFormulaCompatible()) {
      showError(t('wizard.err.formula'))
      return false
    }
    if (n === TOTAL_STEPS) {
      const consent = form.querySelector<HTMLInputElement>('input[name="consent_privacy"]:checked')
      if (!consent) {
        setConsentHighlight(true)
        showError(t('wizard.err.consent'))
        consentRow?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return false
      }
    }
    const fields = panel.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
      'input:not([type="radio"]):required, select[required], textarea[required]',
    )
    for (const el of Array.from(fields)) {
      if (!el.checkValidity()) {
        el.reportValidity()
        showError(t('wizard.err.required'))
        return false
      }
    }
    showError(t('wizard.err.step'))
    return false
  }

  const validateAllSteps = (): number => {
    for (let i = 1; i <= TOTAL_STEPS; i++) {
      if (!isStepValid(i)) return i
    }
    return 0
  }

  const updateSubmitState = () => {
    if (!btnSubmit) return
    if (step !== TOTAL_STEPS) {
      btnSubmit.disabled = true
      return
    }
    /* Toujours cliquable à l’étape 5 : la validation affiche les messages (case RGPD, champs, etc.). */
    btnSubmit.disabled = false
  }

  btnNext?.addEventListener('click', () => {
    if (!validateStep(step)) return
    if (step < TOTAL_STEPS) setStep(step + 1, true)
  })

  btnPrev?.addEventListener('click', () => {
    if (step > 1) setStep(step - 1, true)
  })

  const assetLabels: Record<string, string> = {
    asset_domain: 'Nom de domaine et hébergement',
    asset_brand: 'Logo et charte graphique',
    asset_content: 'Textes et photos prêts',
    asset_content_help: 'Aide rédaction / visuels',
    asset_logo: 'Besoin logo / identité visuelle',
  }

  const collectAssets = () => {
    const picked: string[] = []
    for (const [name, label] of Object.entries(assetLabels)) {
      const input = form.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)
      if (input) picked.push(label)
    }
    return picked.length ? picked.join(', ') : 'Non renseigné'
  }

  const buildRecap = (data: Record<string, string>) => {
    return [
      'Détails de la demande Madinlab :',
      '',
      `Type de projet : ${data.project_type}`,
      `Formule choisie : ${data.formula}`,
      `Éléments disponibles : ${data.assets_summary}`,
      `Délais souhaités : ${data.deadline}`,
      `Localisation : ${data.location}`,
      '',
      'Informations du contact :',
      `Nom : ${data.name}`,
      `Société : ${data.company || 'Non renseigné'}`,
      `Email : ${data.email}`,
      `Téléphone : ${data.phone}`,
      '',
      `Message : ${data.message || 'Non renseigné'}`,
    ].join('\n')
  }

  form.addEventListener('change', (e) => {
    const target = e.target
    if (target instanceof HTMLInputElement && target.name === 'project_type') {
      syncFormulaOptions()
    }
    if (target instanceof HTMLInputElement && target.name === 'consent_privacy') {
      setConsentHighlight(false)
      if (target.checked) showError('')
    }
    updateSubmitState()
  })
  form.addEventListener('input', () => updateSubmitState())

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const badStep = validateAllSteps()
    if (badStep !== 0) {
      setStep(badStep, true)
      validateStep(badStep)
      return
    }
    if (!validateStep(TOTAL_STEPS)) return

    const fd = new FormData(form)
    if (fd.get('_honey')) return
    if (!fd.get('consent_privacy')) {
      setConsentHighlight(true)
      showError(t('wizard.err.consent'))
      consentRow?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      updateSubmitState()
      return
    }

    const name = String(fd.get('name') ?? '').trim()
    const company = String(fd.get('company') ?? '').trim()
    const project_type = String(fd.get('project_type') ?? '')
    const formula = String(fd.get('formula') ?? '')
    const deadline = String(fd.get('deadline') ?? '')
    const location = String(fd.get('location') ?? '')

    if (!project_type || !formula || !deadline || !location) {
      showError(t('wizard.err.all'))
      updateSubmitState()
      return
    }
    const email = String(fd.get('email') ?? '').trim()
    const phone = String(fd.get('phone') ?? '').trim()
    const message = String(fd.get('message') ?? '').trim()
    const assets_summary = collectAssets()

    const payload = {
      _subject: `Nouvelle demande de devis Web - ${name}${company ? ` - ${company}` : ''}`,
      _template: 'table',
      _captcha: 'false',
      project_type,
      formula,
      assets_summary,
      deadline,
      location,
      name,
      company: company || 'Non renseigné',
      email,
      phone,
      message: message || 'Non renseigné',
      recap_detaille: buildRecap({
        project_type,
        formula,
        assets_summary,
        deadline,
        location,
        name,
        company,
        email,
        phone,
        message,
      }),
    }

    btnSubmit!.disabled = true
    btnSubmit!.setAttribute('aria-busy', 'true')
    btnSubmit!.textContent = t('wizard.btn.sending')
    showError('')

    try {
      const res = await fetch(
        `https://formsubmit.co/ajax/${encodeURIComponent(FORMSUBMIT_ENDPOINT)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        },
      )
      const data = (await res.json().catch(() => null)) as {
        success?: string | boolean
        message?: string
      } | null
      const ok =
        res.ok &&
        (!data || !('success' in data) || String(data.success).toLowerCase() === 'true')
      if (!ok) {
        console.warn('FormSubmit:', data?.message ?? res.status)
        throw new Error('network')
      }
      showSuccessPanel()
    } catch {
      showError(wizardFailMessage())
      btnSubmit!.disabled = false
      btnSubmit!.removeAttribute('aria-busy')
      btnSubmit!.textContent = t('wizard.btn.submit')
    }
  })

  window.addEventListener('madinlab:lang', () => {
    if (successPanel) {
      fillSuccessPanel(successPanel)
      return
    }
    setStep(step, false)
    syncFormulaOptions()
  })

  syncFormulaOptions()
  setStep(1, false)
}

initDevisWizard()
initTextAnimations()
