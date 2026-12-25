import { LegalList, LegalPage, LegalSection } from '@/components/LegalPage'
import { LICENCES } from '@/lib/licences'

export const metadata = {
  title: 'Licences',
  description: 'The open-source software in Ironza, with its copyright notices and licences.',
}

export default function LicencesPage() {
  return (
    <LegalPage title="Licences" back="/terms">
      <p>This is the open-source software that Ironza sends to your device, with its copyright notices and licences.</p>
      {LICENCES.map(({ name, covers, text }) => (
        <LegalSection key={name} title={name}>
          <LegalList>
            {covers.map(({ software, copyright }) => (
              <li key={software[0]} className="break-words">
                <strong>{software.join(', ')}</strong>
                <span className="block whitespace-pre-line text-xs text-muted">{copyright}</span>
              </li>
            ))}
          </LegalList>
          <details>
            <summary className="cursor-pointer text-xs font-bold text-muted hover:text-white">Show the licence</summary>
            <div className="mt-2 space-y-2 text-xs break-words">
              {text.split('\n\n').map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </details>
        </LegalSection>
      ))}
    </LegalPage>
  )
}
