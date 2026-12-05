import PreviewFrame from '@/components/shell/preview-frame'
import IssuesView from '@/components/views/issues-view'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <PreviewFrame>
      <div className="absolute inset-0">
        <IssuesView projectId={id} />
      </div>
    </PreviewFrame>
  )
}
