import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import AuthLayout from '../components/AuthLayout'
import AuthField from '../components/AuthField'
import Notice from '../components/Notice'
import { authErrorText, resendVerification, verifyEmail } from '../api/auth'
import { useLanguage } from '../i18n/LanguageContext'
import '../components/AuthForm.scss'

/**
 * Email confirmation pages. Three addresses:
 *   /verify-email?token=...   the link opens the app: it sends the token to the backend
 *   /verify-email/success     the backend already checked the link and sends the user here: account active
 *   /verify-email/expired     the backend already checked the link and sends the user here: link expired
 * Steps of the page:
 *   'checking' → waiting for the backend
 *   'done'     → account active: back to the Login page by itself after REDIRECT_SECONDS
 *                (the user can go at once, or stop the countdown and stay)
 *   'failed'   → link not valid or expired: the user can ask for a new one
 *
 * @param {object} props - the component props
 * @param {'success'|'expired'} [props.result] - set by the /success and /expired routes:
 *   the result is already known, the backend is not called
 * @returns {JSX.Element}
 */
// Seconds before going back to the Login page by itself, after the account is activated
const REDIRECT_SECONDS = 10

export default function VerifyEmail({ result }) {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const token = result ? null : params.get('token') // with a known result there is nothing to check
  const expired = result === 'expired'

  /** First step of the page: known result, or check the token, or link without token. */
  function firstStep() {
    if (result === 'success') return 'done'
    if (expired) return 'failed'
    return token ? 'checking' : 'failed'
  }
  /** First message: why the link does not work (null if there is nothing to say yet). */
  function firstError() {
    if (expired) return t('verify.expired')
    if (result || token) return null
    return t('verify.noToken')
  }

  const [step, setStep] = useState(firstStep)
  const [error, setError] = useState(firstError)
  const [email, setEmail] = useState('')
  const [sending, setSending] = useState(false)
  const [resent, setResent] = useState(false)
  const navigate = useNavigate()
  // Seconds left before the Login page; null = countdown stopped by the user
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS)

  // The token works only once: in development React runs the effect twice,
  // so this flag makes sure the backend is called a single time
  const called = useRef(false)

  useEffect(() => {
    if (!token || called.current) return
    called.current = true
    verifyEmail(token)
      .then(() => setStep('done'))
      .catch((err) => {
        if (err.status === 400 || err.status === 404 || err.status === 410) setError(t('verify.invalid'))
        else {
          const { key, values } = authErrorText(err, 'verify.failed')
          setError(t(key, values))
        }
        setStep('failed')
      })
  }, [token, t])

  // Account active: one second at a time, then the Login page (with the "account activated" message)
  useEffect(() => {
    if (step !== 'done' || secondsLeft === null) return
    if (secondsLeft === 0) {
      navigate('/login?reason=verified', { replace: true })
      return
    }
    const timer = setTimeout(() => setSecondsLeft((seconds) => (seconds === null ? null : seconds - 1)), 1000)
    return () => clearTimeout(timer)
  }, [step, secondsLeft, navigate])

  /**
   * Asks the backend for a new activation email.
   * @param {Event} event - the form submission
   * @returns {Promise<void>}
   */
  async function resend(event) {
    event.preventDefault() // the form must not reload the page
    setSending(true)
    setError(null)
    try {
      await resendVerification(email.trim())
      setResent(true)
    } catch (err) {
      const { key, values } = authErrorText(err, 'verify.failed')
      setError(t(key, values))
    } finally {
      setSending(false)
    }
  }

  if (step === 'checking') {
    return (
      <AuthLayout
        variant="login"
        icon="/icons/auth/log-in.svg"
        kicker={t('verify.kicker')}
        title={t('verify.checkingTitle')}
        subtitle={t('verify.checking')}
      />
    )
  }

  if (step === 'done') {
    return (
      <AuthLayout
        variant="login"
        icon="/icons/auth/log-in.svg"
        kicker={t('verify.kicker')}
        title={t('verify.okTitle')}
        subtitle={t('verify.okSubtitle')}
      >
        <div className="auth-form">
          <Link to="/login?reason=verified" className="auth-form__submit">
            {t('verify.toLogin')}
            <img src="/icons/auth/arrow-right.svg" alt="" width="18" height="18" />
          </Link>
          {secondsLeft !== null && (
            <>
              {/* aria-live: the screen reader announces the countdown */}
              <p aria-live="polite" className="auth-form__note">
                {t('verify.redirect', { seconds: secondsLeft })}
              </p>
              <button type="button" onClick={() => setSecondsLeft(null)} className="auth-form__secondary">
                {t('verify.stay')}
              </button>
            </>
          )}
        </div>
      </AuthLayout>
    )
  }

  // Link not valid: the user writes the email and gets a new link
  return (
    <AuthLayout
      variant="login"
      icon="/icons/auth/log-in.svg"
      kicker={t('verify.kicker')}
      title={expired ? t('verify.expiredTitle') : t('verify.invalidTitle')}
      subtitle={t('verify.invalidSubtitle')}
    >
      <form onSubmit={resend} noValidate className="auth-form">
        {error && (
          <p role="alert" className="auth-form__error">
            {error}
          </p>
        )}
        {resent && <Notice kind="success">{t('verify.resent')}</Notice>}
        <AuthField
          id="email"
          type="email"
          label={t('login.email')}
          value={email}
          onTextChange={setEmail}
          placeholder={t('login.emailPlaceholder')}
          autoComplete="email"
        />
        <button type="submit" disabled={!email.trim() || sending} className="auth-form__submit">
          {sending ? t('verify.sending') : t('verify.submit')}
          <img src="/icons/auth/arrow-right.svg" alt="" width="18" height="18" />
        </button>
        <Link to="/login" className="auth-form__secondary">
          {t('forgot.back')}
        </Link>
      </form>
    </AuthLayout>
  )
}
