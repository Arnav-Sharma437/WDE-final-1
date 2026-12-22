/** /work (Concept 5, black): every project on an endless sheet to drag around. Data: content/c2/work.ts. */
import { useState } from 'react'
import { ProjectViewer } from '../components/c2/WorkGrid'
import { DragGallery } from '../components/c5/DragGallery'
import { PageMeta } from '../components/seo/PageMeta'
import { work, type WorkItem } from '../content/c2/work'
import { site } from '../content/site'

export default function WorkPage() {
  const [viewing, setViewing] = useState<WorkItem | null>(null)
  return (
    <div className="c5-page c5-page--black">
      <PageMeta title="Our Work" description={`Brand identities, packaging, print, social media, websites and campaigns by ${site.name}.`} path="/work" />
      <header className="c5w-head container">
        <h1 className="c5-title">
          We do <em>work</em>
        </h1>
        <p className="c5w-hint c5-label">Drag to explore · {work.length} projects</p>
      </header>
      <DragGallery items={work} onOpen={setViewing} />
      <p className="container c5-fineprint">Images marked “Placeholder image” are free stock photographs from Unsplash, shown until the studio’s own work is added. They are not We Do Effects client work.</p>
      <ProjectViewer item={viewing} onClose={() => setViewing(null)} />
    </div>
  )
}
