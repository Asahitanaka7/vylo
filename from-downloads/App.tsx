import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useGetResearchStory, useHealthCheck } from '@workspace/api-client-react';
import { CSVLink } from 'react-csv';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  FileText,
  Moon,
  MessageCircle,
  Printer,
  Smartphone,
  RefreshCw,
  Sun,
} from 'lucide-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter, useLocation } from 'wouter';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 5 * 60 * 1000, refetchOnWindowFocus: false },
  },
});

const chapters = [
  { id: 'issue', no: '01', label: 'The issue' },
  { id: 'schools', no: '02', label: 'Why schools' },
  { id: 'teachers', no: '03', label: 'Why teachers' },
  { id: 'study', no: '04', label: 'The study' },
  { id: 'findings', no: '05', label: 'What emerged' },
  { id: 'next', no: '06', label: 'What next' },
];

const contact = {
  name: 'Om Prakash Meena',
  phoneDisplay: '+91 83840 09304',
  phoneLink: '+918384009304',
  whatsappMessage: 'Hello Om Prakash Meena, I found your research documentary and would like to connect.',
};

function IconButton({
  label,
  children,
  onClick,
  disabled = false,
}: {
  label: string;
  children: ReactNode;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      data-testid={`button-${label.toLowerCase().replaceAll(' ', '-')}`}
      className="inline-flex h-10 items-center gap-2 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card)/.74)] px-3 text-xs font-semibold tracking-wide text-[hsl(var(--foreground))] transition-transform hover:-translate-y-0.5 hover:border-[hsl(var(--accent))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent))] disabled:cursor-not-allowed disabled:opacity-50 print:hidden"
    >
      {children}
      <span className="sr-only">{label}</span>
    </button>
  );
}

function SourceBadge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(var(--border))] bg-[hsl(var(--card)/.66)] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[.14em] text-[hsl(var(--muted-foreground))]">
      <span className="h-1.5 w-1.5 rounded-full bg-[hsl(var(--accent))]" />
      {children}
    </span>
  );
}

function SectionIntro({
  no,
  eyebrow,
  title,
  children,
  id,
}: {
  no: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <div id={id} className="scroll-mt-28 border-t border-[hsl(var(--border))] pt-10 md:pt-16">
      <div className="grid gap-7 md:grid-cols-[140px_1fr] md:gap-10">
        <div className="flex items-start justify-between md:block">
          <span className="font-mono text-sm text-[hsl(var(--accent-foreground)/.65)]">CHAPTER {no}</span>
          <span className="hidden font-mono text-[10px] uppercase tracking-[.18em] text-[hsl(var(--muted-foreground))] md:mt-3 md:block">
            {eyebrow}
          </span>
        </div>
        <div>
          <span className="mb-3 block font-mono text-[10px] uppercase tracking-[.2em] text-[hsl(var(--accent))] md:hidden">
            {eyebrow}
          </span>
          <h2 className="max-w-3xl font-serif text-4xl leading-[.98] tracking-tight text-[hsl(var(--foreground))] sm:text-5xl md:text-6xl">
            {title}
          </h2>
          <div className="mt-6 max-w-2xl text-[15px] leading-7 text-[hsl(var(--muted-foreground))]">{children}</div>
        </div>
      </div>
    </div>
  );
}

function StatBlock({ value, label, detail, index }: { value: string; label: string; detail: string; index: number }) {
  return (
    <div
      className={`border-t border-[hsl(var(--border))] py-5 ${index === 0 ? 'md:border-l-0' : 'md:border-l md:pl-6'}`}
      data-testid={`stat-${index}`}
    >
      <div className="font-serif text-5xl leading-none text-[hsl(var(--accent))]">{value}</div>
      <div className="mt-3 text-sm font-semibold text-[hsl(var(--foreground))]">{label}</div>
      <div className="mt-1 text-xs leading-5 text-[hsl(var(--muted-foreground))]">{detail}</div>
    </div>
  );
}

function StorySkeleton() {
  return (
    <main className="mx-auto max-w-6xl px-5 pb-24 pt-16 md:px-10">
      <div className="animate-pulse space-y-6">
        <div className="h-4 w-40 rounded bg-[hsl(var(--muted))]" />
        <div className="h-24 max-w-3xl rounded bg-[hsl(var(--muted))]" />
        <div className="h-5 max-w-xl rounded bg-[hsl(var(--muted))]" />
        <div className="grid gap-4 pt-10 md:grid-cols-3">
          {[0, 1, 2].map((item) => <div key={item} className="h-36 rounded-2xl bg-[hsl(var(--muted))]" />)}
        </div>
      </div>
    </main>
  );
}

function Documentary() {
  const storyQuery = useGetResearchStory();
  const healthQuery = useHealthCheck();
  const [isDark, setIsDark] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [activeChapter, setActiveChapter] = useState('issue');
  const [openFinding, setOpenFinding] = useState<number | null>(null);
  const [openRecommendation, setOpenRecommendation] = useState<number | null>(null);
  const story = storyQuery.data;
  const loading = storyQuery.isLoading || storyQuery.isFetching;

  useEffect(() => {
    const saved = localStorage.getItem('mh-schools-theme');
    const dark = saved === 'dark';
    setIsDark(dark);
    document.documentElement.classList.toggle('dark', dark);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const current = chapters.reduce((nearest, chapter) => {
        const element = document.getElementById(chapter.id);
        if (!element) return nearest;
        return element.getBoundingClientRect().top <= 150 ? chapter.id : nearest;
      }, 'issue');
      setActiveChapter(current);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('mh-schools-theme', next ? 'dark' : 'light');
  };

  const refresh = async () => {
    setIsRefreshing(true);
    await storyQuery.refetch();
    window.setTimeout(() => setIsRefreshing(false), 500);
  };

  const statsCsv = useMemo(
    () => story?.stats?.map((stat) => ({ value: stat.value, label: stat.label, detail: stat.detail })) ?? [],
    [story?.stats],
  );

  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

  if (loading && !story) return <StorySkeleton />;

  if (storyQuery.isError) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[hsl(var(--accent)/.2)] text-[hsl(var(--accent))]">
          <FileText />
        </div>
        <h1 className="font-serif text-4xl">The story is temporarily out of reach.</h1>
        <p className="mt-3 text-sm leading-6 text-[hsl(var(--muted-foreground))]">
          We could not retrieve the source-grounded research narrative. Try again when the archive is available.
        </p>
        <button type="button" onClick={refresh} className="mt-7 rounded-full bg-[hsl(var(--primary))] px-5 py-3 text-sm font-semibold text-[hsl(var(--primary-foreground))]" data-testid="button-retry-loading">
          Try again
        </button>
      </main>
    );
  }

  if (!story) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-center justify-center px-6 text-center">
        <BookOpen className="mb-5 text-[hsl(var(--accent))]" size={40} />
        <h1 className="font-serif text-4xl">No documentary data yet.</h1>
        <p className="mt-3 text-sm text-[hsl(var(--muted-foreground))]">The research story will appear here when the source is published.</p>
      </main>
    );
  }

  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-[hsl(var(--background))] text-[hsl(var(--foreground))]">
      <header className="sticky top-0 z-30 border-b border-[hsl(var(--border)/.8)] bg-[hsl(var(--background)/.9)] backdrop-blur-xl print:static">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-4 md:px-10">
          <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent))]" data-testid="button-back-to-top">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[hsl(var(--accent))] font-mono text-xs font-medium text-[hsl(var(--accent-foreground))]">M</span>
            <span className="hidden text-xs font-semibold tracking-[.18em] sm:block">MUKTIBODH / FIELD NOTE</span>
          </button>
          <div className="flex items-center gap-2">
            <IconButton label="Refresh story" onClick={refresh} disabled={isRefreshing}>
              <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            </IconButton>
            <IconButton label="Print or save as PDF" onClick={() => window.print()}>
              <Printer size={15} />
            </IconButton>
            <IconButton label="Toggle dark mode" onClick={toggleTheme}>
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </IconButton>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-6xl gap-6 overflow-x-auto px-5 pb-3 md:flex md:px-10 print:hidden" aria-label="Documentary chapters">
          {chapters.map((chapter) => (
            <button
              type="button"
              key={chapter.id}
              onClick={() => scrollTo(chapter.id)}
              className={`whitespace-nowrap font-mono text-[10px] uppercase tracking-[.14em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent))] ${activeChapter === chapter.id ? 'text-[hsl(var(--accent))]' : 'text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--foreground))]'}`}
              data-testid={`nav-${chapter.id}`}
            >
              {chapter.no} / {chapter.label}
            </button>
          ))}
        </nav>
      </header>

      <main>
        <section className="relative mx-auto max-w-6xl px-5 pb-20 pt-16 md:px-10 md:pb-32 md:pt-28">
          <div className="pointer-events-none absolute -right-16 top-16 h-72 w-72 rounded-full bg-[hsl(var(--accent)/.12)] blur-3xl" />
          <div className="relative grid gap-12 md:grid-cols-[1.25fr_.75fr] md:items-end">
            <div>
              <div className="mb-7 flex flex-wrap gap-2">
                <SourceBadge>Source-grounded documentary</SourceBadge>
                <SourceBadge>Jan—June 2026</SourceBadge>
              </div>
              <h1 className="max-w-4xl font-serif text-6xl leading-[.88] tracking-[-.04em] sm:text-7xl md:text-[8.8rem]">
                Mental<br /><em>Health</em><br /><span className="text-[hsl(var(--accent))]">in Schools</span>
              </h1>
              <p className="mt-8 max-w-xl text-lg leading-8 text-[hsl(var(--muted-foreground))]">{story.subtitle ?? 'A source-grounded account of mental health in schools.'}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 text-xs text-[hsl(var(--muted-foreground))]">
                <span className="font-semibold text-[hsl(var(--foreground))]">{story.authors?.join(' · ') ?? 'The research team'}</span>
                <span className="h-1 w-1 rounded-full bg-[hsl(var(--accent))]" />
                <span>{story.publication ?? 'Research archive'}</span>
              </div>
            </div>
            <div className="relative border-l border-[hsl(var(--accent))] pl-6 md:mb-2">
              <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[hsl(var(--accent))]">A measured account</span>
              <p className="mt-4 font-serif text-2xl leading-tight text-[hsl(var(--foreground))]">A school is more than a place to learn. It is one of the places where a young person is seen.</p>
              <button type="button" onClick={() => scrollTo('issue')} className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-[hsl(var(--foreground))] hover:text-[hsl(var(--accent))]" data-testid="button-begin-reading">
                Begin reading <ArrowDown size={15} />
              </button>
            </div>
          </div>
        </section>

        <section className="bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]" aria-label="Research scope">
          <div className="mx-auto max-w-6xl px-5 py-10 md:px-10 md:py-14">
            <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[10px] uppercase tracking-[.2em] text-[hsl(var(--accent))]">The shape of this evidence</span>
              <span className="font-mono text-[10px] uppercase tracking-[.16em] text-[hsl(var(--primary-foreground)/.6)]">A bounded case study · not a national estimate</span>
            </div>
            <div className="grid gap-0 md:grid-cols-3">
              {story.stats?.map((stat, index) => <StatBlock key={`${stat.label}-${index}`} {...stat} index={index} />) ?? null}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-5 md:px-10">
          <SectionIntro id="issue" no="01" eyebrow="Context" title="The issue is visible. The causes are not always simple.">
            <p>{story.title ?? 'This research story'} begins with a question that resists a quick answer: what happens when the pressures around learning become pressures on a learner?</p>
            <p className="mt-4">The research situates mental health within everyday school life—stress, relationships, expectations, support, and the conditions that shape whether a student can ask for help.</p>
          </SectionIntro>

          <section className="py-14 md:py-20">
            <div className="grid gap-8 md:grid-cols-[.7fr_1.3fr]">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[hsl(var(--accent))]">Why this matters</span>
                <h3 className="mt-4 font-serif text-3xl leading-tight">Wellbeing is not a side note to education.</h3>
              </div>
              <div className="grid gap-px overflow-hidden rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--border))] sm:grid-cols-3">
                {story.consequences?.map((consequence, index) => (
                  <div key={consequence} className="bg-[hsl(var(--card))] p-5" data-testid={`consequence-${index}`}>
                    <span className="font-mono text-xs text-[hsl(var(--accent))]">0{index + 1}</span>
                    <p className="mt-8 text-sm leading-6">{consequence}</p>
                  </div>
                )) ?? null}
              </div>
            </div>
          </section>

          <SectionIntro id="schools" no="02" eyebrow="The setting" title="Why schools? Because support has to live somewhere.">
            <p>Schools are recurring, shared environments. That makes them important sites for noticing distress, building belonging, and connecting students with appropriate support—without assuming that schools can solve every problem alone.</p>
          </SectionIntro>

          <section className="py-14 md:py-20">
            <div className="relative grid gap-3 md:grid-cols-2">
              {story.researchQuestions?.map((question) => (
                <article key={question.number} className="group rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.64)] p-6 transition-transform hover:-translate-y-1" data-testid={`question-${question.number}`}>
                  <div className="flex items-start justify-between">
                    <span className="font-mono text-xs text-[hsl(var(--accent))]">Q{String(question.number).padStart(2, '0')}</span>
                    <ArrowRight size={17} className="text-[hsl(var(--muted-foreground))] transition-transform group-hover:translate-x-1" />
                  </div>
                  <h3 className="mt-10 font-serif text-3xl">{question.title}</h3>
                  <p className="mt-3 text-sm leading-6 text-[hsl(var(--muted-foreground))]">{question.question}</p>
                </article>
              )) ?? null}
            </div>
          </section>

          <SectionIntro id="teachers" no="03" eyebrow="The human bridge" title="Teachers notice what systems can miss.">
            <p>Teachers are not framed here as clinicians. They are present adults whose relationships and observations can make a difference in whether concern is recognised and whether a student is guided towards help.</p>
          </SectionIntro>

          <section className="py-14 md:py-20">
            <div className="grid gap-4 md:grid-cols-3">
              {story.frameworkDomains?.map((domain, index) => (
                <article key={domain.title} className={`rounded-2xl p-6 ${index === 0 ? 'bg-[hsl(var(--accent))] text-[hsl(var(--accent-foreground))]' : 'border border-[hsl(var(--border))] bg-[hsl(var(--card))]'}`} data-testid={`framework-${index}`}>
                  <span className="font-mono text-xs opacity-70">PATHWAY 0{index + 1}</span>
                  <h3 className="mt-12 font-serif text-3xl">{domain.title}</h3>
                  <p className="mt-4 text-sm leading-6 opacity-80">{domain.description}</p>
                </article>
              )) ?? null}
            </div>
            <p className="mt-6 max-w-2xl text-xs leading-5 text-[hsl(var(--muted-foreground))]"><span className="font-semibold text-[hsl(var(--foreground))]">Conceptual pathway:</span> these domains describe how support may move through a school context. They are not measured causal effects.</p>
          </section>

          <SectionIntro id="study" no="04" eyebrow="Method" title="What did the researchers do?">
            <p>The study stays close to its setting. Its value is not in claiming to represent every school, but in making a particular context legible through a bounded mixed-methods case study.</p>
          </SectionIntro>

          <section className="py-14 md:py-20">
            <div className="relative ml-2 border-l border-[hsl(var(--accent))] md:ml-20">
              {story.methodSteps?.map((step, index) => (
                <div key={step.number} className="relative pb-10 pl-8 last:pb-0 md:pl-12" data-testid={`method-step-${index}`}>
                  <span className="absolute -left-[9px] top-0 flex h-[17px] w-[17px] items-center justify-center rounded-full border-4 border-[hsl(var(--background))] bg-[hsl(var(--accent))]" />
                  <span className="font-mono text-xs text-[hsl(var(--accent))]">STEP {String(step.number).padStart(2, '0')}</span>
                  <h3 className="mt-2 font-serif text-3xl">{step.title}</h3>
                  <p className="mt-2 max-w-xl text-sm leading-6 text-[hsl(var(--muted-foreground))]">{step.detail}</p>
                </div>
              )) ?? null}
            </div>
            <div className="mt-12 flex flex-wrap items-center gap-2">
              <SourceBadge>3 schools</SourceBadge>
              <SourceBadge>1 district</SourceBadge>
              <SourceBadge>11 teachers</SourceBadge>
            </div>
          </section>

          <SectionIntro id="findings" no="05" eyebrow="Findings" title="What emerged was qualitative, situated, and consequential.">
            <p>Rather than turning lived experience into invented precision, the findings are presented as themes. Open each one to see the evidence cards and the implication the researchers attach to it.</p>
          </SectionIntro>

          <section className="py-14 md:py-20">
            <div className="space-y-3">
              {story.findings?.map((finding, index) => {
                const isOpen = openFinding === index;
                return (
                  <article key={finding.number} className={`overflow-hidden rounded-2xl border transition-colors ${isOpen ? 'border-[hsl(var(--accent))] bg-[hsl(var(--card))]' : 'border-[hsl(var(--border))] bg-[hsl(var(--card)/.46)]'}`} data-testid={`finding-${index}`}>
                    <button type="button" onClick={() => setOpenFinding(isOpen ? null : index)} className="flex w-full items-start gap-5 p-5 text-left md:p-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[hsl(var(--accent))]" aria-expanded={isOpen} data-testid={`button-expand-finding-${index}`}>
                      <span className="font-mono text-xs text-[hsl(var(--accent))]">0{finding.number}</span>
                      <span className="flex-1">
                        <span className="block font-serif text-3xl">{finding.title}</span>
                        <span className="mt-2 block text-sm text-[hsl(var(--muted-foreground))]">{finding.headline}</span>
                      </span>
                      <ChevronDown size={20} className={`mt-1 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-[hsl(var(--accent))]' : 'text-[hsl(var(--muted-foreground))]'}`} />
                    </button>
                    {isOpen && (
                      <div className="grid gap-7 border-t border-[hsl(var(--border))] px-5 pb-7 pt-6 md:grid-cols-[1fr_.7fr] md:px-7">
                        <div>
                          <p className="text-sm leading-7">{finding.summary}</p>
                          <div className="mt-6 grid gap-2">
                            {finding.evidence?.map((evidence, evidenceIndex) => (
                              <div key={evidence} className="flex gap-3 rounded-xl bg-[hsl(var(--background))] p-4 text-sm leading-6 text-[hsl(var(--muted-foreground))]" data-testid={`evidence-${index}-${evidenceIndex}`}>
                                <Check size={16} className="mt-1 shrink-0 text-[hsl(var(--accent))]" />
                                <span>{evidence}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="border-l border-[hsl(var(--accent))] pl-5">
                          <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[hsl(var(--accent))]">Potential implication</span>
                          <p className="mt-3 font-serif text-2xl leading-tight">{finding.implication}</p>
                          <p className="mt-4 text-xs leading-5 text-[hsl(var(--muted-foreground))]">This is an implication, not a causal claim or nationwide finding.</p>
                        </div>
                      </div>
                            ) ?? null}
                  </article>
                );
              }) ?? null}
            </div>
          </section>

          <section id="next" className="scroll-mt-28 border-y border-[hsl(var(--border))] py-14 md:py-20">
            <div className="grid gap-10 md:grid-cols-[.65fr_1.35fr]">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[hsl(var(--accent))]">CHAPTER 06 / Potential next steps</span>
                <h2 className="mt-5 font-serif text-5xl leading-[.94]">What could happen next?</h2>
                <p className="mt-5 text-sm leading-6 text-[hsl(var(--muted-foreground))]">The recommendations point towards practical attention—not a single programme or universal prescription.</p>
              </div>
              <div className="space-y-2">
                {story.recommendations?.map((recommendation, index) => {
                  const isOpen = openRecommendation === index;
                  return (
                    <article key={recommendation.number} className="border-b border-[hsl(var(--border))]" data-testid={`recommendation-${index}`}>
                      <button type="button" onClick={() => setOpenRecommendation(isOpen ? null : index)} className="flex w-full items-center gap-4 py-5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--accent))]" aria-expanded={isOpen} data-testid={`button-expand-recommendation-${index}`}>
                        <span className="font-mono text-xs text-[hsl(var(--accent))]">0{recommendation.number}</span>
                        <span className="flex-1 font-serif text-2xl">{recommendation.title}</span>
                        <ChevronDown size={18} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                      </button>
                      {isOpen && (
                        <div className="pb-6 pl-9">
                          <p className="text-sm leading-6 text-[hsl(var(--muted-foreground))]">{recommendation.detail}</p>
                          <ul className="mt-4 space-y-2">
                            {recommendation.actions?.map((action) => <li key={action} className="flex gap-2 text-sm leading-6"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(var(--accent))]" />{action}</li>) ?? null}
                          </ul>
                        </div>
                      )}
                    </article>
                  );
                }) ?? null}
              </div>
            </div>
          </section>

          <section className="py-14 md:py-20">
            <div className="grid gap-10 md:grid-cols-[1fr_1.5fr]">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[hsl(var(--accent))]">Reading the evidence</span>
                <h2 className="mt-4 font-serif text-4xl">A responsible ending leaves room for the next question.</h2>
              </div>
              <div className="space-y-5 text-sm leading-7 text-[hsl(var(--muted-foreground))]">
                <p><strong className="text-[hsl(var(--foreground))]">What this is:</strong> a source-grounded account of a mixed-methods case study in Haryana, with themes and implications drawn from the research returned by the archive.</p>
                <p><strong className="text-[hsl(var(--foreground))]">What this is not:</strong> a prevalence survey, a causal evaluation, a clinical guide, or a claim about every school, teacher, or student.</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <CSVLink data={statsCsv} filename="mental-health-in-schools-research-scope.csv" className="inline-flex items-center gap-2 rounded-full bg-[hsl(var(--primary))] px-4 py-2.5 text-xs font-semibold text-[hsl(var(--primary-foreground))] transition-transform hover:-translate-y-0.5 print:hidden" aria-label="Export research scope as CSV" data-testid="link-export-csv">
                    <Download size={15} /> Export scope data
                  </CSVLink>
                  <button type="button" onClick={() => scrollTo('study')} className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border))] px-4 py-2.5 text-xs font-semibold hover:border-[hsl(var(--accent))] print:hidden" data-testid="button-return-to-method">
                    Return to method <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </div>
          </section>

          <footer className="border-t border-[hsl(var(--border))] py-10">
            <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <div className="flex items-center gap-2">
                  <BookOpen size={18} className="text-[hsl(var(--accent))]" />
                  <span className="font-semibold">Muktibodh Journal of Education</span>
                </div>
                <p className="mt-3 max-w-xl text-xs leading-5 text-[hsl(var(--muted-foreground))]">{story.publication ?? 'Research archive'}. Research documentary by {story.authors?.join(' and ') ?? 'the research team'}.</p>
                <div className="mt-4 flex items-center gap-2 text-[10px] uppercase tracking-[.14em] text-[hsl(var(--muted-foreground))]">
                  <span className={`h-1.5 w-1.5 rounded-full ${healthQuery.isSuccess ? 'bg-[hsl(var(--accent))]' : 'bg-[hsl(var(--destructive))]'}`} />
                  {healthQuery.isSuccess ? 'Archive connected' : 'Archive status unavailable'}
                </div>
              </div>
               <div className="text-left text-xs text-[hsl(var(--muted-foreground))] md:text-right">
                 <p>Designed for careful reading.</p>
                 <p className="mt-1">No invented numbers. No borrowed voices.</p>
                 <a href="#issue" className="mt-4 inline-flex items-center gap-1 font-semibold text-[hsl(var(--foreground))] hover:text-[hsl(var(--accent))]" data-testid="link-read-again">Read again <ExternalLink size={12} /></a>
              </div>
            </div>
             <div className="mt-10 flex flex-col gap-5 rounded-2xl border border-[hsl(var(--border))] bg-[hsl(var(--card)/.7)] p-5 md:flex-row md:items-center md:justify-between md:p-6">
               <div>
                 <span className="font-mono text-[10px] uppercase tracking-[.18em] text-[hsl(var(--accent))]">Get in touch</span>
                 <p className="mt-2 font-serif text-2xl text-[hsl(var(--foreground))]">{contact.name}</p>
                 <a href={`tel:${contact.phoneLink}`} className="mt-1 inline-block text-sm text-[hsl(var(--muted-foreground))] hover:text-[hsl(var(--accent))]" data-testid="link-contact-phone">{contact.phoneDisplay}</a>
               </div>
               <div className="flex flex-wrap gap-2">
                 <a
                   href={`https://wa.me/${contact.phoneLink.replace('+', '')}?text=${encodeURIComponent(contact.whatsappMessage)}`}
                   target="_blank"
                   rel="noreferrer"
                   className="inline-flex items-center gap-2 rounded-full bg-[hsl(var(--accent))] px-4 py-2.5 text-xs font-semibold text-[hsl(var(--accent-foreground))] transition-transform hover:-translate-y-0.5"
                   data-testid="link-contact-whatsapp"
                 >
                   <MessageCircle size={15} /> WhatsApp
                 </a>
                 <a
                   href={`sms:${contact.phoneLink}`}
                   className="inline-flex items-center gap-2 rounded-full border border-[hsl(var(--border))] px-4 py-2.5 text-xs font-semibold text-[hsl(var(--foreground))] hover:border-[hsl(var(--accent))] hover:text-[hsl(var(--accent))]"
                   data-testid="link-contact-sms"
                 >
                   <Smartphone size={15} /> SMS
                 </a>
               </div>
             </div>
          </footer>
        </div>
      </main>
    </div>
  );
}

function Router() {
  return (
    <ErrorBoundary>
      <Switch>
        <Route path="/" component={Documentary} />
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;