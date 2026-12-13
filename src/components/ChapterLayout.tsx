import { useLocation, useOutlet } from 'react-router'
import { chapterFor } from '../content/site.ts'
import ChapterFooter from './ChapterFooter.tsx'
import ChapterOpener from './ChapterOpener.tsx'
import { usePageSwap } from './pageSwap.ts'
import RunningHead from './RunningHead.tsx'
import './Chapter.css'

function labelFor(pathname: string) {
  const chapter = chapterFor(pathname)
  return chapter ? `Chapter ${chapter.numeral.replace('.', '')}` : 'Missing page'
}

function ChapterLayout() {
  const path = useLocation().pathname
  const outlet = useOutlet()
  const { arriving, flipRef, swapRef, leavingRef, onClickCapture } = usePageSwap()
  const chapter = chapterFor(path)

  return (
    <div className="chapter" onClickCapture={onClickCapture}>
      <RunningHead current={chapter?.to} flipRef={flipRef} />
      <div ref={swapRef} className={arriving ? 'chapter-swap is-arriving' : 'chapter-swap'}>
        <div ref={leavingRef} className="chapter-leaving" aria-hidden="true" inert />
        <main className="chapter-body">
          <ChapterOpener
            label={labelFor(path)}
            title={chapter ? chapter.title : 'Page not found'}
            titleRef={flipRef(chapter ? `chapter:${chapter.to}` : 'missing')}
          />
          <div key={path} className="chapter-content">
            {outlet}
          </div>
        </main>
      </div>
      <ChapterFooter />
    </div>
  )
}

export default ChapterLayout
