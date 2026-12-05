import PreviewFrame from '@/components/shell/preview-frame'
import LogView from '@/components/views/log-view'

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <PreviewFrame>
      <div className="absolute inset-0">
        <LogView projectId={id} />
      </div>
    </PreviewFrame>
  )
}
