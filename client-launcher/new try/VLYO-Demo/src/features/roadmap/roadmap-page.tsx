import { useMemo, useState } from 'react'
import { ArrowUpRight, Check, ChevronRight, Flag, Layers3, Link2, Map } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { roadmapFeatures, roadmapStages } from '../../data/roadmap'

export function RoadmapPage() {
  const [searchParams] = useSearchParams()
  const requestedFeature = searchParams.get('feature')
  const feature = useMemo(
    () => roadmapFeatures.find((item) => item.id === requestedFeature),
    [requestedFeature],
  )
  const [selectedVersion, setSelectedVersion] = useState(feature?.version ?? 'V1')
  const activeStage = roadmapStages.find((stage) => stage.version === selectedVersion) ?? roadmapStages[0]
  const showFeatureFocus = feature && selectedVersion === feature.version

  return (
    <div className="page-content roadmap-page">
      <div className="page-heading-row roadmap-heading">
        <div>
          <div className="breadcrumb"><span>VLYO PLATFORM</span><i>/</i> ROADMAP</div>
          <h1>Built in chapters.</h1>
          <p className="page-subtitle">One connected ecosystem, designed to grow with care—from the first launch to a global community.</p>
        </div>
        <div className="roadmap-heading-mark"><Map size={16} /><span>THE LONG VIEW</span></div>
      </div>

      {showFeatureFocus && feature && (
        <section className="roadmap-feature-focus">
          <div className="feature-focus-icon"><Layers3 size={18} /></div>
          <div className="feature-focus-copy">
            <div><span className="roadmap-status-pill">ROADMAP · {feature.version}</span><span className="feature-focus-label">PRODUCT PREVIEW</span></div>
            <h2>{feature.name}</h2>
            <p>{feature.description}</p>
          </div>
          <span className="feature-focus-demo">NOT CONNECTED</span>
        </section>
      )}

      <section className="roadmap-intro">
        <div className="roadmap-intro-icon"><Flag size={17} /></div>
        <div>
          <span>OUR PRODUCT PRINCIPLE</span>
          <p>Build and validate one stage at a time. Planned services are not presented as released or operational.</p>
        </div>
        <span className="roadmap-principle-tags">PLAY <i>·</i> CONNECT <i>·</i> CREATE</span>
      </section>

      <section className="roadmap-journey">
        <div className="roadmap-journey-header">
          <div>
            <div className="section-eyebrow">THE VLYO JOURNEY</div>
            <h2>Five stages. One ecosystem.</h2>
          </div>
          <span className="roadmap-note">Plans evolve as each stage is tested.</span>
        </div>

        <div aria-label="Roadmap versions" className="roadmap-track">
          {roadmapStages.map((stage, index) => (
            <div className="roadmap-track-item" key={stage.version}>
              <button
                aria-pressed={selectedVersion === stage.version}
                className={`roadmap-node${selectedVersion === stage.version ? ' roadmap-node-active' : ''}${index === 0 ? ' roadmap-node-current' : ''}`}
                onClick={() => setSelectedVersion(stage.version)}
                type="button"
              >
                <span className="roadmap-node-number">{stage.version}</span>
                <strong>{stage.title}</strong>
                <small>{stage.identity}</small>
              </button>
              {index < roadmapStages.length - 1 && <span className={`roadmap-connector${index === 0 ? ' connector-current' : ''}`} />}
            </div>
          ))}
        </div>

        <div className="roadmap-detail-card">
          <div className="roadmap-detail-head">
            <div className="roadmap-detail-version">{activeStage.version}</div>
            <div className="roadmap-detail-title">
              <span className="section-eyebrow">{activeStage.identity.toUpperCase()}</span>
              <h3>{activeStage.title}</h3>
              <p>{activeStage.summary}</p>
            </div>
            <span className={`roadmap-stage-state${activeStage.version === 'V1' ? ' stage-state-active' : ''}`}>
              <span /> {activeStage.version === 'V1' ? 'CURRENT DESIGN PHASE' : 'PLANNED STAGE'}
            </span>
          </div>
          <div className="roadmap-feature-list">
            {activeStage.features.map((item, index) => (
              <div className="roadmap-feature-item" key={item}>
                <span className={`roadmap-feature-check${activeStage.version === 'V1' ? ' check-active' : ''}`}>
                  {activeStage.version === 'V1' ? <Check size={13} /> : `0${index + 1}`}
                </span>
                <span>{item}</span>
                {activeStage.version !== 'V1' && <span className="planned-label">PLANNED</span>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="roadmap-connection">
        <div className="connection-brand"><span className="connection-mark"><Link2 size={15} /></span><span>ONE VLYO ACCOUNT</span></div>
        <div className="connection-rail">
          <span>MINECRAFT CLIENT</span><i /><span>SOCIAL</span><i /><span>SHOP</span><i /><span>REELS</span><i /><span>ESPORTS</span>
        </div>
        <Link to="/" className="connection-home-link">Back to home <ChevronRight size={14} /></Link>
      </section>

      <p className="roadmap-footnote">VLYO is an independent third-party project, not affiliated with or endorsed by Mojang Studios or Microsoft.</p>
      <div className="roadmap-more-link">
        <span>Want to see what’s available in this demo?</span>
        <Link to="/play">Explore the launcher <ArrowUpRight size={14} /></Link>
      </div>
    </div>
  )
}
