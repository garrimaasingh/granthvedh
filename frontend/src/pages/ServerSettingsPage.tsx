import { useState } from 'react'

import { AdminPageHeader } from '../components/admin/AdminPageHeader'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../components/admin/FeedbackBanner'
import { FormField } from '../components/admin/fields/FormField'
import { TextInput } from '../components/admin/fields/inputs'
import { Button } from '../components/ui/Button'
import {
  getApiBaseUrl,
  isInsecureApiUrl,
  normalizeApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
  testApiServer,
} from '../services/api'

export function ServerSettingsPage() {
  const [url, setUrl] = useState(getApiBaseUrl())
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleTest() {
    setBusy(true)
    setFeedback(null)
    try {
      await testApiServer(url)
      setFeedback({
        tone: 'success',
        message: 'Server reachable. You can save this address.',
      })
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  function handleSave() {
    setApiBaseUrl(url)
    window.location.reload()
  }

  function handleReset() {
    resetApiBaseUrl()
    window.location.reload()
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <AdminPageHeader
        title="Server settings"
        description="Choose which Granthवेध API this app talks to. Use the LAN address during development and an HTTPS address in production."
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      {isInsecureApiUrl(url) && (
        <p className="rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          This address uses plain HTTP. That is fine for local development, but it is not
          secure - use HTTPS for any real deployment.
        </p>
      )}

      <section className="space-y-4 rounded-sm border border-paper-200 bg-white/60 p-5">
        <FormField
          label="API base URL"
          htmlFor="api-base-url"
          hint="For example http://192.168.0.106:8000/api/v1 or https://api.example.edu/api/v1."
        >
          <TextInput
            id="api-base-url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="http://127.0.0.1:8000/api/v1"
            autoCapitalize="off"
            spellCheck={false}
          />
        </FormField>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleTest} disabled={busy}>
            {busy ? 'Testing…' : 'Test connection'}
          </Button>
          <Button onClick={handleSave} disabled={busy || !normalizeApiBaseUrl(url)}>
            Save and reload
          </Button>
          <Button variant="ghost" onClick={handleReset} disabled={busy}>
            Reset to default
          </Button>
        </div>
      </section>
    </div>
  )
}
