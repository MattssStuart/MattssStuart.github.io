type ChapterOpenerProps = {
  label: string
  title: string
  titleRef: (element: HTMLElement | null) => void
}

function ChapterOpener({ label, title, titleRef }: ChapterOpenerProps) {
  return (
    <header className="chapter-opener">
      <div className="chapter-label">{label}</div>
      <h1 ref={titleRef} className="chapter-title flip">
        {title}
      </h1>
    </header>
  )
}

export default ChapterOpener
