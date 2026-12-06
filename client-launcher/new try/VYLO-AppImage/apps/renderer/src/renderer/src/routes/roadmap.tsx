import { createFileRoute, Link } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { ArrowRight, Info, Library, Link2, PackageOpen, PackageSearch } from '@/components/ui/Icon'
import { roadmapFeatures, roadmapStages } from '@/data/vlyo-roadmap'
import './roadmap.css'

export const Route = createFileRoute('/roadmap')({
  validateSearch: (search: Record<string, unknown>) => ({
    feature: typeof search.feature === 'string' ? search.feature : undefined,
  }),
  component: RoadmapPage,
})

function RoadmapPage() {
  const { feature: requestedFeature } = Route.useSearch()
  const feature = roadmapFeatures.find((item) => item.id === requestedFeature)
  const [selectedVersion, setSelectedVersion] = useState(feature?.version ?? 'V1')
  const activeStage = roadmapStages.find((stage) => stage.version === selectedVersion) ?? roadmapStages[0]
  const showFeatureFocus = feature && selectedVersion === feature.version

  useEffect(() => {
    if (feature) setSelectedVersion(feature.version)
  }, [feature])

  return (
    <div className="vlyo-roadmap">
      <header className="vlyo-roadmap-heading">
        <div>
          <div className="vlyo-roadmap-breadcrumb"><span>VLYO PLATFORM</span><i>/</i> ROADMAP</div>
          <h1>Built in chapters.</h1>
          <p>One connected ecosystem, designed to grow with care—from the first launch to a global community.</p>
        </div>
        <div className="vlyo-roadmap-heading-mark"><Library size={16} /><span>THE LONG VIEW</span></div>
      </header>

      {showFeatureFocus && feature && (
        <section className="vlyo-roadmap-feature-focus">
          <div className="vlyo-roadmap-feature-icon">
            {feature.id === 'mods' ? <PackageSearch size={18} /> : <PackageOpen size={18} />}
          </div>
          <div className="vlyo-roadmap-feature-copy">
            <div><span className="vlyo-roadmap-status-pill">ROADMAP · {feature.version}</span><span className="vlyo-roadmap-feature-label">PRODUCT PREVIEW</span></div>
            <h2>{feature.name}</h2>
            <p>{feature.description}</p>
          </div>
          <span className="vlyo-roadmap-feature-demo">NOT CONNECTED</span>
        </section>
      )}

      <section className="vlyo-roadmap-intro">
        <span className="vlyo-roadmap-intro-icon"><Info size={16} /></span>
        <div>
          <span>OUR PRODUCT PRINCIPLE</span>
          <p>Build and validate one stage at a time. Planned services are not presented as released or operational.</p>
        </div>
        <span className="vlyo-roadmap-principles">PLAY <i>·</i> CONNECT <i>·</i> CREATE</span>
      </section>

      <section className="vlyo-roadmap-journey">
        <div className="vlyo-roadmap-journey-heading">
          <div><span>THE VLYO JOURNEY</span><h2>Five stages. One ecosystem.</h2></div>
          <small>Plans evolve as each stage is tested.</small>
        </div>
        <div aria-label="Roadmap versions" className="vlyo-roadmap-track">
          {roadmapStages.map((stage, index) => (
            <div className="vlyo-roadmap-track-item" key={stage.version}>
              <button
                aria-pressed={selectedVersion === stage.version}
                className={`vlyo-roadmap-node${selectedVersion === stage.version ? ' is-active' : ''}${index === 0 ? ' is-current' : ''}`}
                onClick={() => setSelectedVersion(stage.version)}
                type="button"
              >
                <span>{stage.version}</span>
                <strong>{stage.title}</strong>
                <small>{stage.identity}</small>
              </button>
            </div>
          ))}
        </div>

        <div className="vlyo-roadmap-detail">
          <div className="vlyo-roadmap-detail-heading">
            <span className="vlyo-roadmap-version">{activeStage.version}</span>
            <div>
              <span className="vlyo-roadmap-eyebrow">{activeStage.identity.toUpperCase()}</span>
              <h3>{activeStage.title}</h3>
              <p>{activeStage.summary}</p>
            </div>
            <span className={`vlyo-roadmap-stage-state${activeStage.version === 'V1' ? ' is-current' : ''}`}>
              <i /> {activeStage.version === 'V1' ? 'CURRENT DESIGN PHASE' : 'PLANNED STAGE'}
            </span>
          </div>
          <div className="vlyo-roadmap-feature-list">
            {activeStage.features.map((item, index) => (
              <div className="vlyo-roadmap-feature-row" key={item}>
                <span className={activeStage.version === 'V1' ? 'is-current' : ''}>
                  {activeStage.version === 'V1' ? '✓' : `0${index + 1}`}
                </span>
                <span>{item}</span>
                {activeStage.version !== 'V1' && <small>PLANNED</small>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="vlyo-roadmap-connection">
        <div><span><Link2 size={14} /></span> ONE VLYO ACCOUNT</div>
        <div className="vlyo-roadmap-connection-rail">
          <span>MINECRAFT CLIENT</span><i /><span>SOCIAL</span><i /><span>SHOP</span><i /><span>REELS</span><i /><span>ESPORTS</span>
        </div>
        <Link to="/">Back to home <ArrowRight size={14} /></Link>
      </section>

      <p className="vlyo-roadmap-footnote">VLYO is an independent third-party project, not affiliated with or endorsed by Mojang Studios or Microsoft.</p>
      <div className="vlyo-roadmap-more">
        <span>Want to see what’s available in this build?</span>
        <Link to="/library">Open Minecraft installations <ArrowRight size={14} /></Link>
      </div>
    </div>
  )
}
